# Web server state lives in TanStack Vue Query, not per-entity Pinia stores

proptrack-web is moving to spec-driven resource pages (list, create and record specs rendered by shared components). Those pages need what Refine gives the reference design: cached queries, invalidation after a write, and protection against stale responses. We use @tanstack/vue-query for list and record data instead of keeping one Pinia store per entity or writing our own `useList`/`useOne`. Pinia stays for client state that is not a copy of the server, such as auth and notifications.

## Consequences

- Do not add new per-entity Pinia stores for list or record data. The existing ones are removed as each resource is migrated.
- After a successful write, invalidate the resource's queries instead of patching a store by hand.
- Clear the query cache on logout, so one account never sees another's cached data.
