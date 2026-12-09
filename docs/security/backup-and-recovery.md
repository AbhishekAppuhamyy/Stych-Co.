# Backup and recovery

Part 01 contains reproducible artifacts and no customer database. The root lockfile, source and reviewed build configuration are recovery inputs. Rebuild application outputs with the pinned toolchain. Discard generated preview material when rebuilding an isolated environment.

Before Part 02 stores persistent data, assign a backup owner, define retention and measurable recovery point and time objectives, encrypt backups with separately controlled keys and restrict restore permissions. Restore to an isolated database, validate schema and business invariants, record elapsed time and securely dispose of the test copy. Repeat monthly and after migration or key changes. Protect evidence and test authorization before recovery to production.
