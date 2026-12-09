# authorization matrix

Planned controls. Verify at the first part that introduces the affected data or operation.

Implement a centralized authorization architecture.

| Operation              | Guest   | Customer                               | Staff with explicit permission                       | Verification point                         |
| ---------------------- | ------- | -------------------------------------- | ---------------------------------------------------- | ------------------------------------------ |
| Read foundation status | Allowed | Allowed                                | Allowed                                              | Current constant response                  |
| Read customer order    | Deny    | Own order only                         | Assigned scope and orders.read                       | Future API resource check                  |
| Change inventory       | Deny    | Deny                                   | inventory.adjust plus warehouse scope                | Future service transaction and audit event |
| Issue refund           | Deny    | Deny                                   | refunds.approve plus limits and separation of duties | Future payment service                     |
| Export customer data   | Deny    | Own rights request via designated flow | Restricted export permission, purpose and audit      | Future privacy workflow                    |

Use Role-Based Access Control together with resource-level authorization.

Where required, incorporate contextual or attribute-based authorization.

Proposed initial roles:

- Super Administrator.
- Store Manager.
- Product Manager.
- Inventory Manager.
- Order Manager.
- Customer Support.
- Marketing Manager.
- Finance Manager.
- Customer.
- Guest.

Roles must map to granular permissions.

Example permissions:

- products.read
- products.create
- products.update
- products.publish
- products.archive
- inventory.read
- inventory.adjust
- orders.read
- orders.process
- orders.cancel
- shipments.manage
- customers.read
- customers.export
- payments.read
- refunds.request
- refunds.approve
- refunds.execute
- promotions.manage
- cms.manage
- staff.manage
- roles.manage
- audit.read
- settings.manage

Do not grant wildcard administrative permissions by default.

Define a complete role-permission matrix.

Enforce permissions at the backend service and API boundaries where appropriate.

Implement:

- Deny-by-default authorization.
- Resource ownership checks.
- Object-level authorization.
- Function-level authorization.
- Property-level authorization.
- Privilege escalation prevention.
- Cross-account isolation.
- Staff permission revocation.
- Administrative session revocation.
- Sensitive action reauthentication.
- Approval workflows for high-risk financial operations.

A customer must never access another customer's order, address, cart, wishlist, return request or profile merely by changing an identifier.

An employee must never gain unauthorized privileges by modifying request fields.

Users must not be allowed to assign themselves administrative roles.

Administrative accounts must never be created through public registration.

Where business staffing permits, separate refund initiation from refund approval.

Maintain an audited emergency administrator recovery procedure.

Test every role against permitted and prohibited operations.
