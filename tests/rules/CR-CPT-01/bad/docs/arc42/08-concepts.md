<a id="section-concepts"></a>
## Cross-cutting Concepts

<a id="concept-idempotent-payment-calls"></a>
### Idempotent payment calls

Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.

**Why.** The provider retries webhooks and our client retries timeouts, so the same payment can be requested twice.

**Limits.** Refunds are not idempotent at the provider; they go through the manual refund flow.

*Applies to*: [Payment](05-building-block-view.md#bb-payment), [Ordering](05-building-block-view.md#bb-ordering)

<a id="concept-audit-logging"></a>
<a id="concept-order-log"></a>
### Audit logging

Every change of an order's state writes one audit line with the order id, the old and the new state, and who made the change.

**Why.** Customer service settles disputes about refunds from the audit lines alone.

**Limits.** Card data never goes into an audit line; the provider's dashboard holds it.

*Applies to*: whole system

<a id="concept-Audit-Logging"></a>
### Audit logging of refunds

Every refund writes one audit line with the refund's amount and the person who approved it.

**Why.** The finance team reconciles refunds from these lines.

**Limits.** Refunds started at the provider's dashboard write no line.

*Applies to*: [Payment](05-building-block-view.md#bb-payment), [Ordering](05-building-block-view.md#bb-ordering)

<a id="concept-order-log"></a>
### Order log

Every order keeps its own log of state changes, readable by customer service.

**Why.** Customer service answers "where is my order" from the log.

**Limits.** The log keeps 90 days; older orders are answered from the archive.

*Applies to*: [Ordering](05-building-block-view.md#bb-ordering), [Payment](05-building-block-view.md#bb-payment)
