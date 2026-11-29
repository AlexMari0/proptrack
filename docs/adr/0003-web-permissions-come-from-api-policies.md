# The web asks the API what the user may do; it does not infer it from roles

Pages used to decide what to show by checking role names (`roles.some(['owner','admin'])`) in about 40 places, copying the API's policies by hand. Those copies drift, and a role check cannot express record-level rules such as "an Owner may change only their own Portfolio". The API now reports abilities computed from its policies: `/auth/me` returns `abilities`, a per-resource map of class-level abilities (`viewAny`, `create`), and each resource returns `can` for record-level actions (`update`, `delete`, `terminate`, and so on). Both are keyed by policy method name. The web reads these and never checks role names for access.

## Consequences

- A new action needs a policy method on the API and a matching ability in the response before the web can show it.
- Hiding a control is only presentation. The policy still authorizes every request.
- `can` answers who may act, not whether the record's state allows it right now. Where state matters, the web combines both. For example, Pay is shown when `can.pay && is_payable`: paying a Paid Invoice stays a 422 with a reason, not a 403.
- Realtime payloads carry no `can`, because a broadcast reaches users other than the one who acted.
