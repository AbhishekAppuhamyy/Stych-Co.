# database security

Planned controls. Verify at the first part that introduces the affected data or operation.

When database infrastructure is introduced in Part 02, implement the following.

### Access control

- Never expose PostgreSQL directly to the public internet unnecessarily.
- Restrict database network access.
- Use unique database credentials for each environment.
- Use least-privileged application database roles.
- Separate migration privileges from normal application privileges.
- Avoid using PostgreSQL superuser credentials in the application.
- Restrict administrative access.
- Use secure database connections.
- Verify TLS certificates where appropriate.

### Data integrity

- Foreign key constraints.
- Unique constraints.
- Appropriate check constraints.
- Non-negative inventory constraints.
- Transactional consistency.
- Unique SKU enforcement.
- Unique order identifiers.
- Safe monetary representations.
- Concurrency control.
- Atomic inventory reservations.
- Proper transaction isolation.
- Idempotent financial operations.

### Data protection

- Appropriate encryption at rest through infrastructure.
- TLS in transit.
- Additional field-level protection for particularly sensitive information when justified.
- Restricted access to backups.
- Secure backup storage.
- Documented retention periods.
- Safe deletion or anonymization where required.
- No production personal data in ordinary development fixtures.

### Database operations

- Review migration SQL.
- Detect potentially destructive migrations.
- Test migrations in isolated environments.
- Document rollback or recovery procedures.
- Establish automated backups.
- Test backup restoration.
- Document recovery objectives.
- Restrict query and database log access.

Evaluate PostgreSQL row-level security where it provides a meaningful additional protection boundary.

Do not introduce RLS without a correct connection, transaction and identity propagation design.

Application-level authorization remains mandatory.
