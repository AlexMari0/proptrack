<?php

use App\Events\TicketStatusUpdated;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\Property;
use App\Models\Tenant;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Spatie\Permission\Models\Role;

/*
 * The API tells the web what the current user may do (ADR 0003):
 *
 *   - `abilities` on the authenticated user: class-level policy abilities per resource
 *   - `can` on each record: record-level policy abilities
 *
 * Both come from the policies, so they must agree with what the endpoints allow.
 */

uses(RefreshDatabase::class);

beforeEach(function () {
    foreach (['admin', 'owner', 'agent', 'tenant'] as $role) {
        Role::create(['name' => $role]);
    }

    $make = function (string $role): User {
        $user = User::factory()->create();
        $user->assignRole($role);
        return $user;
    };

    $this->admin  = $make('admin');
    $this->agent  = $make('agent');
    $this->ownerA = $make('owner');
    $this->ownerB = $make('owner');
    $this->tenantUserA = $make('tenant');
    $this->tenantUserB = $make('tenant');

    // One Portfolio per owner, each with one tenant, contract, invoice and ticket.
    foreach (['A', 'B'] as $i => $key) {
        $owner = $this->{"owner{$key}"};
        $tenantUser = $this->{"tenantUser{$key}"};

        $property = Property::create([
            'name' => "Kos {$key}", 'address' => "Jl. {$key} No. 1", 'type' => 'kos', 'status' => 'occupied',
            'latitude' => -6.175, 'longitude' => 106.827, 'monthly_price' => 1500000, 'owner_id' => $owner->id,
        ]);
        $tenant = Tenant::create([
            'user_id' => $tenantUser->id, 'name' => "Tenant {$key}", 'email' => $tenantUser->email,
            'phone' => '081234567890', 'id_card_number' => "317123456789000{$i}",
            'emergency_contact_name' => 'Ibu Sari', 'emergency_contact_phone' => '081298765432',
        ]);
        $contract = Contract::create([
            'tenant_id' => $tenant->id, 'property_id' => $property->id, 'start_date' => now()->subMonth(),
            'end_date' => now()->addYear(), 'monthly_rent' => 1500000, 'deposit_amount' => 3000000,
            'billing_date' => 5, 'status' => 'active',
        ]);
        $invoice = Invoice::create([
            'contract_id' => $contract->id, 'tenant_id' => $tenant->id, 'property_id' => $property->id,
            'invoice_number' => "INV-2026-000{$i}", 'status' => 'unpaid', 'amount' => 1500000,
            'billing_month' => now()->format('Y-m'), 'due_date' => now()->addDays(5),
        ]);
        $ticket = Ticket::create([
            'ticket_number' => "TKT-2026-000{$i}", 'property_id' => $property->id, 'submitted_by_id' => $tenantUser->id,
            'category' => 'maintenance', 'priority' => 'medium', 'status' => 'open',
            'title' => 'AC Bocor', 'description' => 'AC bocor di kamar utama.',
        ]);

        $this->{"property{$key}"} = $property;
        $this->{"tenant{$key}"}   = $tenant;
        $this->{"contract{$key}"} = $contract;
        $this->{"invoice{$key}"}  = $invoice;
        $this->{"ticket{$key}"}   = $ticket;
    }
});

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

test('a Tenant reports whether the user may update or delete it', function () {
    assertCan($this, $this->admin, 'tenants', $this->tenantA, ['update' => true, 'delete' => true]);
    assertCan($this, $this->ownerA, 'tenants', $this->tenantA, ['update' => true, 'delete' => false]);
    assertCan($this, $this->agent, 'tenants', $this->tenantA, ['update' => false, 'delete' => false]);
});

test('a Property reports what the user may do with it and its photos', function () {
    $all = ['update' => true, 'delete' => true, 'uploadPhoto' => true, 'deletePhoto' => true];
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
