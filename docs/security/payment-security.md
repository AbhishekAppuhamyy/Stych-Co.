# payment security

Planned controls. Verify at the first part that introduces the affected data or operation.

The backend must be authoritative for:

- Product prices.
- Variant prices.
- Discounts.
- Coupon eligibility.
- Shipping fees.
- Tax calculations.
- Available inventory.
- Order totals.
- Payment amounts.
- Customer ownership.
- Refund eligibility.
- Order status transitions.

Never accept frontend-computed totals as authoritative.

Use decimal-safe arithmetic or integer minor units consistently.

Implement:

- Quantity limits.
- Inventory availability checks.
- Atomic stock reservations.
- Reservation expiration.
- Safe stock release.
- Overselling prevention.
- Idempotent checkout.
- Duplicate order prevention.
- Coupon usage constraints.
- Transactional discount usage.
- Order item price snapshots.
- Refund amount limits.
- Valid order state transitions.

Test concurrency and race conditions.

Test multiple customers attempting to purchase the final available item.

Test repeated checkout submissions.

Test expired reservations.

Test simultaneous coupon usage.

Test invalid order status transitions.

Prevent inventory from becoming negative.

Prevent customers from purchasing unpublished or unavailable products through direct API access.

When implementing PayHere in Part 19, use current official provider documentation.

Keep all payment merchant secrets on the backend.

Use the approved hosted payment integration.

Do not collect or store raw card numbers, CVV values or unnecessary cardholder information.

Determine applicable PCI DSS obligations based on the actual integration and merchant arrangements.

Implement:

- Server-side payment initiation.
- Required payment hash generation.
- Callback authenticity verification.
- Merchant identifier validation.
- Order identifier validation.
- Exact amount validation.
- Currency validation.
- Payment status validation.
- Duplicate callback handling.
- Replay protection where supported.
- Idempotent event processing.
- Payment event reconciliation.
- Secure refund authorization.
- Refund audit history.
- Safe payment failure recovery.

Use the payment provider's required signature or checksum procedure exactly.

Do not replace provider-mandated verification algorithms with incompatible custom algorithms.

Never mark an order as paid based only on a browser redirect or client request.

Never trust an IP address allowlist as the sole webhook authenticity mechanism.

Support duplicate and out-of-order payment notifications safely.

Prevent a successful payment callback from affecting the wrong order.

Handle payments received after inventory reservations expire.

Ensure customers cannot change payment amounts through the frontend.

Never log full payment credentials or sensitive payment payloads.

Review payment-provider requirements for payment page script integrity and tamper detection where applicable.

Test using sandbox credentials before authorized live testing.
