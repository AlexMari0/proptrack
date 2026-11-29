<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

/*
 * A Tenant or Property that has ever had a Contract cannot be deleted (ADR 0004).
 * Deleting one would cascade through the foreign keys and erase its Contracts,
 * Invoices (Paid ones included) and Tickets, so the delete policy refuses it.
 */

uses(RefreshDatabase::class);

beforeEach(fn () => seedTwoPortfolios($this));

/**
 * Asserts, through the API as Admin, that each record is still there.
 *
 * @param  array<string, string>  $records  path => id
 */
function assertStillThere($test, array $records): void
{
    foreach ($records as $path => $id) {
        $test->actingAs($test->admin)->getJson("/api/v1/{$path}/{$id}")->assertOk();
    }
}

test('a Tenant with a Contract cannot be deleted, whatever its status', function (string $status) {
    $this->contractA->update(['status' => $status]);

    $this->actingAs($this->admin)
        ->deleteJson("/api/v1/tenants/{$this->tenantA->id}")
        ->assertForbidden();

    assertStillThere($this, [
        'tenants'   => $this->tenantA->id,
        'contracts' => $this->contractA->id,
        'invoices'  => $this->invoiceA->id,
    ]);
})->with(['active', 'expired', 'terminated']);

test('a Property with a Contract cannot be deleted, whatever its status', function (string $status) {
    $this->contractA->update(['status' => $status]);

    foreach ([$this->admin, $this->ownerA] as $user) {
        $this->actingAs($user)
            ->deleteJson("/api/v1/properties/{$this->propertyA->id}")
            ->assertForbidden();
    }

    assertStillThere($this, [
        'properties' => $this->propertyA->id,
        'contracts'  => $this->contractA->id,
        'invoices'   => $this->invoiceA->id,
        'tickets'    => $this->ticketA->id,
    ]);
})->with(['active', 'expired', 'terminated']);

test('a Tenant without a Contract can still be deleted, with its Tenant account', function () {
    $account = \App\Models\User::factory()->create();
    $account->assignRole('tenant');
    $tenant = \App\Models\Tenant::create([
        'user_id' => $account->id, 'name' => 'Walk-in', 'email' => $account->email,
        'phone' => '081234567890', 'id_card_number' => '3171234567890099',
        'emergency_contact_name' => 'Ibu Sari', 'emergency_contact_phone' => '081298765432',
    ]);

    $this->actingAs($this->admin)->deleteJson("/api/v1/tenants/{$tenant->id}")->assertOk();

    $this->actingAs($this->admin)->getJson("/api/v1/tenants/{$tenant->id}")->assertNotFound();
    $this->assertDatabaseMissing('users', ['id' => $account->id]);
});

test('a Property without a Contract can still be deleted by its Owner', function () {
    $property = \App\Models\Property::create([
        'name' => 'Kos Baru', 'address' => 'Jl. Baru No. 1', 'type' => 'kos', 'status' => 'available',
        'latitude' => -6.175, 'longitude' => 106.827, 'monthly_price' => 1500000, 'owner_id' => $this->ownerA->id,
    ]);

    $this->actingAs($this->ownerA)->deleteJson("/api/v1/properties/{$property->id}")->assertOk();

    $this->actingAs($this->admin)->getJson("/api/v1/properties/{$property->id}")->assertNotFound();
});

test('can.delete says whether the record has a Contract history', function () {
    $this->actingAs($this->admin)->getJson("/api/v1/tenants/{$this->tenantA->id}")
        ->assertJsonPath('data.can.delete', false);
    $this->actingAs($this->ownerA)->getJson("/api/v1/properties/{$this->propertyA->id}")
        ->assertJsonPath('data.can.delete', false);

    $this->contractA->delete();

    $this->actingAs($this->admin)->getJson("/api/v1/tenants/{$this->tenantA->id}")
        ->assertJsonPath('data.can.delete', true);
    $this->actingAs($this->ownerA)->getJson("/api/v1/properties/{$this->propertyA->id}")
        ->assertJsonPath('data.can.delete', true);
});
