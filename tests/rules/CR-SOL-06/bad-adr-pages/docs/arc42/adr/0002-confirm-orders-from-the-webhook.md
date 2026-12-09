<a id="adr-02"></a>
# ADR-02 Confirm orders from the provider's webhook, never from the browser redirect

| | |
|---|---|
| Status | deprecated |
| Date | 2026-12-03 |
| Winning goal | [QG-01](../01-introduction-and-goals.md#qg-01) |

Chosen: the webhook, because customers often close the tab before the redirect returns to the shop.
