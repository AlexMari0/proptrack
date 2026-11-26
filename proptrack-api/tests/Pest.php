<?php

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "uses()" function to bind a different classes or traits.
|
*/

uses(Tests\TestCase::class)->in('Feature');

/*
|--------------------------------------------------------------------------
| Fixtures
|--------------------------------------------------------------------------
*/

/**
 * Two Owners' Portfolios plus one user per role, on the test case:
 *
 *   admin, agent, ownerA, ownerB, tenantUserA, tenantUserB
 *   property{A,B}, tenant{A,B}, contract{A,B}, invoice{A,B}, ticket{A,B}
 *
 * Each Portfolio has one Property let to one Tenant under an active Contract,
 * with one Unpaid Invoice and one open Ticket the Tenant submitted.
 */
function seedTwoPortfolios(object $test): void
{
    foreach (['admin', 'owner', 'agent', 'tenant'] as $role) {
        \Spatie\Permission\Models\Role::create(['name' => $role]);
    }

    $make = function (string $role): \App\Models\User {
        $user = \App\Models\User::factory()->create();
        $user->assignRole($role);

        return $user;
    };

    $test->admin       = $make('admin');
    $test->agent       = $make('agent');
    $test->ownerA      = $make('owner');
    $test->ownerB      = $make('owner');
    $test->tenantUserA = $make('tenant');
    $test->tenantUserB = $make('tenant');

    foreach (['A', 'B'] as $i => $key) {
        $owner = $test->{"owner{$key}"};
        $tenantUser = $test->{"tenantUser{$key}"};

        $property = \App\Models\Property::create([
            'name' => "Kos {$key}", 'address' => "Jl. {$key} No. 1", 'type' => 'kos', 'status' => 'occupied',
            'latitude' => -6.175, 'longitude' => 106.827, 'monthly_price' => 1500000, 'owner_id' => $owner->id,
        ]);
        $tenant = \App\Models\Tenant::create([
            'user_id' => $tenantUser->id, 'name' => "Tenant {$key}", 'email' => $tenantUser->email,
            'phone' => '081234567890', 'id_card_number' => "317123456789000{$i}",
            'emergency_contact_name' => 'Ibu Sari', 'emergency_contact_phone' => '081298765432',
        ]);
        $contract = \App\Models\Contract::create([
            'tenant_id' => $tenant->id, 'property_id' => $property->id, 'start_date' => now()->subMonth(),
            'end_date' => now()->addYear(), 'monthly_rent' => 1500000, 'deposit_amount' => 3000000,
            'billing_date' => 5, 'status' => 'active',
        ]);
        $invoice = \App\Models\Invoice::create([
            'contract_id' => $contract->id, 'tenant_id' => $tenant->id, 'property_id' => $property->id,
            'invoice_number' => "INV-2026-000{$i}", 'status' => 'unpaid', 'amount' => 1500000,
            'billing_month' => now()->format('Y-m'), 'due_date' => now()->addDays(5),
        ]);
        $ticket = \App\Models\Ticket::create([
            'ticket_number' => "TKT-2026-000{$i}", 'property_id' => $property->id, 'submitted_by_id' => $tenantUser->id,
            'category' => 'maintenance', 'priority' => 'medium', 'status' => 'open',
            'title' => 'AC Bocor', 'description' => 'AC bocor di kamar utama.',
        ]);

        $test->{"property{$key}"} = $property;
        $test->{"tenant{$key}"}   = $tenant;
        $test->{"contract{$key}"} = $contract;
        $test->{"invoice{$key}"}  = $invoice;
        $test->{"ticket{$key}"}   = $ticket;
    }
}
