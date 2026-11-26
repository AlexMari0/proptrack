<?php

namespace App\Policies;

use App\Models\AuditLog;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\Property;
use App\Models\Tenant;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

/**
 * What a user may do, as the web reads it (ADR 0003). Every answer comes from
 * the policies, so the web never infers access from role names.
 */
final class Abilities
{
    /**
     * Class-level abilities per resource, keyed as the web's resource registry.
     *
     * @var array<string, array{class-string<Model>, list<string>}>
     */
    private const RESOURCES = [
        'tenants'    => [Tenant::class, ['viewAny', 'create']],
        'properties' => [Property::class, ['viewAny', 'create']],
        'contracts'  => [Contract::class, ['viewAny', 'create']],
        'invoices'   => [Invoice::class, ['viewAny']],
        'tickets'    => [Ticket::class, ['viewAny', 'create']],
        'audit_logs' => [AuditLog::class, ['viewAny']],
    ];

    /**
     * @return array<string, array<string, bool>>
     */
    public static function of(User $user): array
    {
        $abilities = [];

        foreach (self::RESOURCES as $resource => [$model, $actions]) {
            foreach ($actions as $action) {
                $abilities[$resource][$action] = $user->can($action, $model);
            }
        }

        return $abilities;
    }
}
