<a id="section-design-decisions"></a>
## Architecture Decisions

<a id="adr-01"></a>
### ADR-01 Confirm orders from the provider's webhook, never from the browser redirect

| | |
|---|---|
| Status | proposed |

We confirm an order only when the payment provider's webhook reports it paid, and accept that a confirmation can arrive seconds after the shopper returns.

**Context.** Shoppers close the browser before the redirect back to the shop completes. The provider sends a webhook for every payment.

**Considered options.**

- *Confirm from the webhook* (chosen).
- *Confirm from the browser redirect*: rejected, because a closed browser loses the order.
- *Nightly batch export* — <!-- arc42:todo --> Open point: why it was rejected.

**Decision.** Chosen: confirm from the webhook, because it is the only source the shopper's browser cannot lose.
