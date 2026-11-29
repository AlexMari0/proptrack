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
 * What a user may do, as the web reads it (ADR 0003): the policies' answers,
 * reported by name. Not a policy itself; it only asks them.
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
     * The user's class-level abilities per resource: `abilities` on the user.
     *
     * @return array<string, array<string, bool>>
     */
    public static function of(User $user): array
    {
        $abilities = [];

        foreach (self::RESOURCES as $resource => [$model, $actions]) {
            $abilities[$resource] = self::check($user, $actions, $model);
        }

        return $abilities;
    }

    /**
     * Asks the policy each named ability (a policy method name) about a model
     * class or record.
     *
     * @param  list<string>  $abilities
     * @param  class-string<Model>|Model  $target
     * @return array<string, bool>
     */
    public static function check(User $user, array $abilities, string|Model $target): array
    {
        $answers = [];

        foreach ($abilities as $ability) {
            $answers[$ability] = $user->can($ability, $target);
        }

        return $answers;
    }
}
