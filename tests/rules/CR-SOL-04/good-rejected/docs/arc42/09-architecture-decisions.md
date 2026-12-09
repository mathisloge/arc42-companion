<a id="section-design-decisions"></a>
## Architecture Decisions

<a id="adr-01"></a>
### ADR-01 Charge cards only through the payment provider's hosted page

| | |
|---|---|
| Status | accepted |
| Date | 2026-03-02 |
| Winning goal | [QG-02](01-introduction-and-goals.md#qg-02) |

Chosen: the provider's hosted page, because the shop then never handles a card number and the audit covers only the provider.

<a id="adr-02"></a>
### ADR-02 Confirm orders from the provider's webhook, never from the browser redirect

| | |
|---|---|
| Status | rejected: the provider retries a webhook only once |
| Date | 2026-12-03 |
| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |

Chosen: the webhook, because customers often close the tab before the redirect returns to the shop.
