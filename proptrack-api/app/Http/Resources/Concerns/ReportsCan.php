<?php

namespace App\Http\Resources\Concerns;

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
    protected function can(Request $request, array $abilities): array|MissingValue
    {
        $user = $request->user();

        if ($user === null) {
            return new MissingValue();
        }

        $can = [];
        foreach ($abilities as $ability) {
            $can[$ability] = $user->can($ability, $this->resource);
        }

        return $can;
    }
}
