<a id="section-technical-risks"></a>
## Risks and Technical Debts

<a id="risk-01"></a>
### RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | occurred |
| Source | [Card refund](03-context-and-scope.md#if-card-refund), [CON-01](02-architecture-constraints.md#con-01) |

Ordering acknowledges the provider's webhook before it stores the result.

**Consequence.** A paid order stays open, and the customer pays a second time.

**Measure.** Store each webhook before acknowledging it. Owner: Ordering team.

<a id="risk-02"></a>
### RISK-02 Paid orders stuck open since the March outage

| | |
|---|---|
| Kind | debt |
| Priority | high |
| Status | open |
| Source | [RISK-01](#risk-01) |

Twelve orders paid during the March outage are still open in Ordering.

**Consequence.** Their customers get no confirmation.

**Measure.** Close them by hand from the provider's report. Owner: support lead.

<a id="risk-03"></a>
### RISK-03 Queue workers wait on a slow provider

| | |
|---|---|
| Kind | risk |
| Priority | medium |
| Status | open |
| Source | [ADR-04](09-architecture-decisions.md#adr-04) |

The queue workers call the provider with no timeout.

**Consequence.** Confirmations wait while the provider is slow.

**Measure.** Add a 2 s timeout. Owner: Ordering team.

<a id="risk-04"></a>
### RISK-04 Card payment page has no fallback

| | |
|---|---|
| Kind | risk |
| Priority | low |
| Status | open |
| Source | [RISK-01](#risk-01) |

The checkout offers card payment only.

**Consequence.** A provider outage stops every sale.

**Measure.** Owner: product owner decides on a second provider by June.
