/**
 * The typed registry of resources and their class-level actions, mirroring the
 * keys of `abilities` on the authenticated user (ADR 0003). Permission checks
 * name entries from here, so a typo is a type error.
 */

export interface Ability<Resource extends string = string, Action extends string = string> {
  resource: Resource
  action: Action
}

type ResourceEntry<Id extends string, Actions extends string> = { id: Id } & {
  [A in Actions]: Ability<Id, A>
}

function resource<const Id extends string, const Actions extends string>(
  id: Id,
  actions: readonly Actions[],
): ResourceEntry<Id, Actions> {
  const abilities = Object.fromEntries(actions.map((action) => [action, { resource: id, action }]))
  return { id, ...abilities } as ResourceEntry<Id, Actions>
}

export const R = {
  tenants: resource('tenants', ['viewAny', 'create']),
  properties: resource('properties', ['viewAny', 'create']),
  contracts: resource('contracts', ['viewAny', 'create']),
  invoices: resource('invoices', ['viewAny']),
  tickets: resource('tickets', ['viewAny', 'create']),
  auditLogs: resource('audit_logs', ['viewAny']),
}
