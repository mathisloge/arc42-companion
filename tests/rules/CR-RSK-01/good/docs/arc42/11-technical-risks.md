<a id="section-technical-risks"></a>
## Risks and Technical Debts

<a id="risk-02"></a>
### RISK-02 A slow provider holds checkout threads

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |

Ordering calls the payment provider synchronously from the checkout request.

**Consequence.** Checkout stops answering while the provider is slow.

**Measure.** Call the provider with a 2 s timeout. Owner: Ordering team.

<a id="risk-09"></a>
### RISK-09 Only one developer can rotate the webhook signing key

| | |
|---|---|
| Kind | risk |
| Priority | medium |
| Status | open |

Only one developer has the provider's merchant account credentials.

**Consequence.** A rotated signing key stops every payment confirmation until that developer is back.

**Measure.** Give a second developer access. Owner: team lead.

<a id="risk-04"></a>
### RISK-04 Orders table without an index on the customer

| | |
|---|---|
| Kind | debt |
| Priority | low |
| Status | closed |

The orders table had no index on the customer column.

**Consequence.** The order history page took seconds.

**Measure.** Index added. Owner: Ordering team.
