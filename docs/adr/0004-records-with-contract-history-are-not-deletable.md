# Tenants and Properties with a Contract history cannot be deleted

Deleting a Tenant or a Property was a hard delete that cascaded through foreign keys to their Contracts, Invoices (Paid ones included) and Tickets. One click could erase financial history and the documents that carry never-reused Document numbers. A Tenant or Property can now be deleted only if it has never had a Contract. Their policies' `delete` enforces this, and the web reads it from the record's `can.delete`. We chose this over soft delete or archiving because nobody has asked to hide old records yet, and refusing the delete is the smallest change that keeps the history safe.

## Consequences

- Do not "fix" a refused delete by loosening the policy. If records need to go away, add archiving as its own feature.
- The cascading foreign keys stay for now. The policy is what stops the cascade from being reached.
