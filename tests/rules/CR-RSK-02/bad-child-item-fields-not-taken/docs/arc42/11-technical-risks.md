<a id="section-technical-risks"></a>
## Risks and Technical Debts

### RISK-01 Checkout depends on one payment provider

Ordering calls one payment provider for every checkout.

<a id="risk-02"></a>
#### RISK-02 A slow provider holds checkout threads

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |

**Measure.** Call the provider with a 2 s timeout. Owner: Ordering team.
