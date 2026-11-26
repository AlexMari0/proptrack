<?php

namespace App\Http\Resources\Concerns;

use App\Policies\Abilities;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\MissingValue;

/**
 * Adds a record's `can`: what the requesting user may do with it, answered by
 * the record's policy (ADR 0003). Absent when there is no requesting user.
 */
trait ReportsCan
{
    /**
     * @param  list<string>  $abilities  policy method names
     * @return array<string, bool>|MissingValue
     */
    protected function recordCan(Request $request, array $abilities): array|MissingValue
    {
        $user = $request->user();

        return $user === null
            ? new MissingValue()
            : Abilities::check($user, $abilities, $this->resource);
    }

    /**
     * The resource as a realtime payload. A broadcast reaches other users, so
     * it is resolved without the acting user and never carries their `can`.
     *
     * @return array<string, mixed>
     */
    public function toBroadcast(): array
    {
        return $this->resolve(new Request());
    }
}
