<a id="section-technical-risks"></a>
## Risks and Technical Debts

<a id="risk-01"></a>
### RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |

Ordering acknowledges the provider's webhook before it stores the result.

**Consequence.** A paid order stays open, which breaks [Availability](01-introduction-and-goals.md#qg-02) for the checkout.

**Measure.** Store each webhook before acknowledging it. Owner: Ordering team.

<a id="risk-02"></a>
### RISK-02 Search p95 is unmeasured

| | |
|---|---|
| Kind | risk |
| Priority | medium |
| Status | open |
| Source | [QS-03](10-quality-requirements.md#qs-03) |

No load test rig exists, so search latency at peak is unknown.

**Consequence.** A slow search at the season start goes unnoticed.

**Measure.** Build the load test rig before the sale season. Owner: Platform team.
