<a id="section-technical-risks"></a>
## Risks and Technical Debts

<a id="risk-01"></a>
### RISK-01 A slow provider holds checkout threads

| | |
|---|---|
| Kind | risk |
| Priority | High |
| Status | accepted: the provider's SLA covers it |

Ordering calls the payment provider synchronously from the checkout request.

**Consequence.** Checkout stops answering while the provider is slow.

**Measure.** None beyond the SLA. Owner: product owner.

<a id="risk-02"></a>
### RISK-02 Order history page queries without an index

| | |
|---|---|
| Kind | `debt` |
| Priority | medium |
| Status | open |

The orders table has no index on the customer column.

**Consequence.** The order history page takes seconds for frequent shoppers.

**Measure.** Add the index in the next release. Owner: Ordering team.
