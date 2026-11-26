<?php

use App\Events\TicketStatusUpdated;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;

/*
 * The API tells the web what the current user may do (ADR 0003):
 *
 *   - `abilities` on the authenticated user: class-level policy abilities per resource
 *   - `can` on each record: record-level policy abilities
 *
 * Both come from the policies, so they must agree with what the endpoints allow.
 */

uses(RefreshDatabase::class);

beforeEach(fn () => seedTwoPortfolios($this));

// ─── abilities on the authenticated user ─────────────────────────────────────

$all = [
    'tenants'    => ['viewAny' => true, 'create' => true],
    'properties' => ['viewAny' => true, 'create' => true],
    'contracts'  => ['viewAny' => true, 'create' => true],
    'invoices'   => ['viewAny' => true],
    'tickets'    => ['viewAny' => true, 'create' => true],
    'audit_logs' => ['viewAny' => true],
];

dataset('abilities per role', [
    'admin' => ['admin', $all],
    'owner' => ['ownerA', $all],
    'agent' => ['agent', [
        'tenants'    => ['viewAny' => true, 'create' => false],
        'properties' => ['viewAny' => true, 'create' => false],
        'contracts'  => ['viewAny' => false, 'create' => false],
        'invoices'   => ['viewAny' => false],
        'tickets'    => ['viewAny' => true, 'create' => true],
        'audit_logs' => ['viewAny' => false],
    ]],
    'tenant' => ['tenantUserA', [
        'tenants'    => ['viewAny' => false, 'create' => false],
        'properties' => ['viewAny' => true, 'create' => false],
        'contracts'  => ['viewAny' => true, 'create' => false],
        'invoices'   => ['viewAny' => true],
        'tickets'    => ['viewAny' => true, 'create' => true],
        'audit_logs' => ['viewAny' => false],
    ]],
]);

test('the authenticated user reports what they may do per resource', function (string $who, array $expected) {
    $this->actingAs($this->{$who})
        ->getJson('/api/v1/auth/me')
        ->assertOk()
        ->assertExactJson([
            'data' => [
                'id'        => $this->{$who}->id,
                'name'      => $this->{$who}->name,
                'email'     => $this->{$who}->email,
                'roles'     => $this->{$who}->roles->pluck('name')->all(),
                'abilities' => $expected,
            ],
            'message' => 'Success',
        ]);
})->with('abilities per role');

test('logging in reports the same abilities as the authenticated user', function () {
    $user = User::factory()->create(['password' => bcrypt('secret-password')]);
    $user->assignRole('agent');

    $login = $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'secret-password'])
        ->assertOk();

    expect($login->json('data.user.abilities'))
        ->toBe($this->actingAs($user)->getJson('/api/v1/auth/me')->json('data.abilities'))
        ->and($login->json('data.user.abilities.contracts.viewAny'))->toBeFalse();
});

// ─── can on each record ──────────────────────────────────────────────────────

/**
 * Asserts the record's `can` on both its list and its detail response.
 *
 * @param  array<string, bool>  $expected
 */
function assertCan($test, User $user, string $path, Model $record, array $expected): void
{
    $list = $test->actingAs($user)->getJson("/api/v1/{$path}")->assertOk();
    $listed = collect($list->json('data'))->firstWhere('id', $record->id);

    expect($listed)->not->toBeNull("{$path} {$record->id} listed")
        ->and($listed['can'])->toBe($expected);

    $test->actingAs($user)->getJson("/api/v1/{$path}/{$record->id}")
        ->assertOk()
        ->assertJsonPath('data.can', $expected);
}

// Every seeded Tenant and Property has a Contract, so none may be deleted
// (ADR 0004). DeleteEligibilityTest covers can.delete without one.

test('a Tenant reports whether the user may update or delete it', function () {
    assertCan($this, $this->admin, 'tenants', $this->tenantA, ['update' => true, 'delete' => false]);
    assertCan($this, $this->ownerA, 'tenants', $this->tenantA, ['update' => true, 'delete' => false]);
    assertCan($this, $this->agent, 'tenants', $this->tenantA, ['update' => false, 'delete' => false]);
});

test('a Property reports what the user may do with it and its photos', function () {
    $all = ['update' => true, 'delete' => false, 'uploadPhoto' => true, 'deletePhoto' => true];
    $none = ['update' => false, 'delete' => false, 'uploadPhoto' => false, 'deletePhoto' => false];

    assertCan($this, $this->admin, 'properties', $this->propertyA, $all);
    assertCan($this, $this->ownerA, 'properties', $this->propertyA, $all);
    assertCan($this, $this->ownerB, 'properties', $this->propertyA, $none);
    assertCan($this, $this->agent, 'properties', $this->propertyA,
        ['update' => false, 'delete' => false, 'uploadPhoto' => true, 'deletePhoto' => true]);
    assertCan($this, $this->tenantUserA, 'properties', $this->propertyA, $none);
});

test('a Contract reports whether the user may update or terminate it', function () {
    assertCan($this, $this->admin, 'contracts', $this->contractA, ['update' => true, 'terminate' => true]);
    assertCan($this, $this->ownerA, 'contracts', $this->contractA, ['update' => true, 'terminate' => true]);
    assertCan($this, $this->tenantUserA, 'contracts', $this->contractA, ['update' => false, 'terminate' => false]);
});

test('an Invoice reports whether the user may send or pay it', function () {
    assertCan($this, $this->admin, 'invoices', $this->invoiceA, ['send' => true, 'pay' => false]);
    assertCan($this, $this->ownerA, 'invoices', $this->invoiceA, ['send' => true, 'pay' => false]);
    assertCan($this, $this->tenantUserA, 'invoices', $this->invoiceA, ['send' => false, 'pay' => true]);
});

test("can.pay says who may pay; is_payable says whether the Invoice can be paid now", function () {
    $this->invoiceA->update(['status' => 'paid', 'paid_at' => now()]);

    $this->actingAs($this->tenantUserA)->getJson("/api/v1/invoices/{$this->invoiceA->id}")
        ->assertOk()
        ->assertJsonPath('data.can.pay', true)
        ->assertJsonPath('data.is_payable', false);
});

test('a Ticket reports whether the user may change its status or comment on it', function () {
    assertCan($this, $this->admin, 'tickets', $this->ticketA, ['updateStatus' => true, 'comment' => true]);
    assertCan($this, $this->agent, 'tickets', $this->ticketA, ['updateStatus' => true, 'comment' => true]);
    assertCan($this, $this->ownerA, 'tickets', $this->ticketA, ['updateStatus' => false, 'comment' => true]);
    assertCan($this, $this->tenantUserA, 'tickets', $this->ticketA, ['updateStatus' => false, 'comment' => true]);
});

// ─── realtime payloads ───────────────────────────────────────────────────────

// A broadcast reaches other users, so it must not carry the acting user's `can`.

test("a Ticket status broadcast does not carry the acting user's can", function () {
    Event::fake([TicketStatusUpdated::class]);

    $this->actingAs($this->agent)
        ->putJson("/api/v1/tickets/{$this->ticketA->id}/status", ['status' => 'in_progress'])
        ->assertOk();

    Event::assertDispatched(TicketStatusUpdated::class,
        fn ($event) => $event->ticket['status'] === 'in_progress' && ! array_key_exists('can', $event->ticket));
});
