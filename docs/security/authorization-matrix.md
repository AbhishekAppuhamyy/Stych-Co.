# Authorization Matrix (Planned — Parts 04–05)

> **Implementation Status:** Deferred to Part 04 (Authentication, Authorization and Security) and Part 05 (User, Customer and Staff Management). No role or permission enforcement exists in Part 01 because no user accounts or protected business endpoints exist yet.

## Architectural Rules

- **Deny by default**: Every non-public endpoint in `apps/api` must explicitly declare required authentication and granular permissions.
- **Backend authoritative**: Frontend route guards in `apps/admin` and `apps/web` are UX conveniences only, never security controls.
- **No self-escalation**: Public customer registration cannot assign staff roles; staff accounts are provisioned exclusively by authorized administrators.
- **Object-level ownership**: Customers may only access their own orders, addresses, carts, wishlists, and returns.
- **High-risk dual controls**: Sensitive refund, role-change, and financial operations require reauthentication, MFA, and immutable audit logging.

## Proposed Roles (Pending Final Review in Part 04)

| Role                    | Intended Scope                                                                    |
| ----------------------- | --------------------------------------------------------------------------------- |
| **Super Administrator** | Full platform configuration, staff/role management, security settings, audit logs |
| **Store Manager**       | Day-to-day store operations, orders, products, promotions, CMS                    |
| **Product Manager**     | Catalogue, categories, collections, variants, media                               |
| **Inventory Manager**   | Stock levels, inventory movements, reservations                                   |
| **Order Manager**       | Order fulfillment, shipping, returns, exchanges                                   |
| **Finance Manager**     | Payment reconciliation, refunds, financial reporting                              |
| **Customer Support**    | Customer lookups, order status inquiries, return assistance                       |
| **Marketing Manager**   | Promotions, campaigns, CMS banners, analytics                                     |
| **Customer**            | Own account, addresses, cart, wishlist, checkout, own orders & returns            |
| **Guest**               | Public storefront browsing, guest cart                                            |
