# data classification

Engineering requirements for each applicable part. Current evidence and exceptions are recorded in the [Part 01 audit](audits/part-01-security-audit.md).

| Class        | Foundation example                                                  | Handling and lifecycle                                                                                                                         |
| ------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Public       | Foundation pages, public origins and API status                     | May be delivered to anonymous browsers. Review fields before publishing.                                                                       |
| Internal     | Architecture notes and dependency inventory                         | Restrict to team workspaces. Review external sharing and retain by project need.                                                               |
| Confidential | Raw findings and operational evidence                               | Limit to assigned reviewers, encrypt storage and transfer, set case-specific retention and verify deletion.                                    |
| Restricted   | Generated Next preview and action keys, future merchant credentials | Keep in private runtime artifacts or a secret manager. Exclude from browser output and logs. Rebuild or rotate under owner control if exposed. |

Part 01 has no account, order or customer data store. The rate limiter processes client IPs in memory for one-minute windows. Reassess proxies, external logs, retention and lawful processing before deployment.

Classify data as:

- Public.
- Internal.
- Confidential.
- Restricted.

Identify all locations where customer information is:

- Collected.
- Processed.
- Stored.
- Transmitted.
- Cached.
- Logged.
- Exported.
- Backed up.
- Deleted.

Apply data minimization.

Protect:

- Customer names.
- Email addresses.
- Phone numbers.
- Delivery addresses.
- Order history.
- Account credentials.
- Private customer messages.
- Return evidence.
- Staff information.
- Financial records.

Limit customer exports to explicitly authorized staff.

Audit access to sensitive information.

Prevent customer details from appearing in analytics URLs, client logs or public error messages.

Implement appropriate retention and deletion procedures.

Support applicable customer privacy rights.

Review applicable Sri Lankan data protection requirements and other jurisdictions before launch.

Do not claim legal compliance without appropriate verification.
