<?php

namespace App\Policies;

use App\Models\Tenant;
use App\Models\User;

class TenantPolicy
{
    /**
     * Owners, admins, and agents can list all tenants.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasRole('owner') || $user->hasRole('admin') || $user->hasRole('agent');
    }

    /**
     * Owners, admins, and agents can view a single tenant.
     */
    public function view(User $user, Tenant $tenant): bool
    {
        return $user->hasRole('owner') || $user->hasRole('admin') || $user->hasRole('agent');
    }

    /**
     * Owners and admins can create tenants.
     */
    public function create(User $user): bool
    {
        return $user->hasRole('owner') || $user->hasRole('admin');
    }

    /**
     * Owners and admins can update tenants.
     */
    public function update(User $user, Tenant $tenant): bool
    {
        return $user->hasRole('owner') || $user->hasRole('admin');
    }

    /**
     * Only admins can delete tenants, and only one that has never had a
     * Contract: deleting would erase its billing history (ADR 0004).
     */
    public function delete(User $user, Tenant $tenant): bool
    {
        return $user->hasRole('admin') && ! $tenant->contracts()->exists();
    }
}
