<a id="section-concepts"></a>
## Cross-cutting Concepts

<a id="concept-idempotent-payment-calls"></a>
### Idempotent payment calls

Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.

**Why.** The provider retries webhooks and our client retries timeouts, so the same payment can be requested twice.

**Limits.** Refunds are not idempotent at the provider; they go through the manual refund flow.

<a id="concept-audit-logging"></a>
### Audit logging

Every change of an order's state writes one audit line with the order id, the old and the new state, and who made the change.

**Why.** Customer service settles disputes about refunds from the audit lines alone.

**Limits.** Card data never goes into an audit line; the provider's dashboard holds it.

*Applies to*: backend services, [Ordering](05-building-block-view.md#bb-ordering), [Warehouse](05-building-block-view.md#bb-warehouse) · *Code*: [audit writer](../../services/ordering/src/audit.ts)
