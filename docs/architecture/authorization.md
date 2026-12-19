# Authorization & RBAC Architecture (`stych&co`)

> **Stage:** Part 04.1 — Authentication Database & Security Foundations

## 1. Core Principles

- **Deny by default:** Every protected route must explicitly declare authentication and authorization middleware (`requireAuthenticated`, `requireAdminContext`, `requireRole`, `requirePermission`, `requireAllPermissions`, `requireAnyPermission`, `requireVerifiedEmail`, `requireMfa`).
- **Server-authoritative only:** Roles and permissions are resolved from PostgreSQL via `SessionRepository.findByTokenHashWithIdentity` on every authenticated request; client-supplied role/permission claims are rejected (`.strict()` Zod schemas).
- **Privileged role protection:** `assertCanAssignRole` blocks any non-`ADMIN` or non-`staff.manage` actor from assigning privileged roles. Public registration may only assign `CUSTOMER`.

## 2. System Roles & Permission Matrix

Seeded idempotently by [seed.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/prisma/seed.ts):

| Role Code           | Context    | Permissions                                                                                                                                                      |
| ------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CUSTOMER`          | Storefront | _(none — customer self-service endpoints only)_                                                                                                                  |
| `SUPER_ADMIN`       | Admin      | All 11 permissions                                                                                                                                               |
| `STORE_MANAGER`     | Admin      | `catalogue.read`, `catalogue.manage`, `inventory.read`, `inventory.manage`, `orders.read`, `orders.manage`, `customers.read`, `customers.manage`, `reports.read` |
| `CATALOGUE_MANAGER` | Admin      | `catalogue.read`, `catalogue.manage`, `inventory.read`                                                                                                           |
| `INVENTORY_MANAGER` | Admin      | `catalogue.read`, `inventory.read`, `inventory.manage`                                                                                                           |
| `ORDER_MANAGER`     | Admin      | `orders.read`, `orders.manage`, `customers.read`, `inventory.read`                                                                                               |
| `SUPPORT_AGENT`     | Admin      | `orders.read`, `customers.read`, `customers.manage`, `catalogue.read`                                                                                            |
| `FINANCE_ANALYST`   | Admin      | `orders.read`, `reports.read`                                                                                                                                    |
| `READ_ONLY_AUDITOR` | Admin      | `catalogue.read`, `inventory.read`, `orders.read`, `customers.read`, `reports.read`                                                                              |

## 3. Context Isolation

- `SessionService.validateSession(rawToken, "ADMIN")` rejects any session whose `context !== "ADMIN"` **and** rejects any user who only holds the `CUSTOMER` role.
- `requireAdminContext` additionally enforces `auth.sessionContext === "ADMIN"` at the route boundary.
