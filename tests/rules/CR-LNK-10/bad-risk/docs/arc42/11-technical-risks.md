<a id="section-technical-risks"></a>
## Risks and Technical Debts

<a id="risk-01"></a>
### RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |
| Work items | [SHOP-88](https://example.atlassian.net/browse/SHOP-88), SHOP-89, POD-12 |

Ordering acknowledges the provider's webhook before it stores the result.

**Consequence.** A paid order stays open, and the customer pays a second time.

**Measure.** Store each webhook before acknowledging it. Owner: Ordering team.
