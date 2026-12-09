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

<a id="risk-03"></a>
### RISK-03 Nightly export fails on a full disk

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | closed |

The nightly export wrote to the root volume; it now writes to object storage.

<a id="risk-01"></a>
### RISK-01 Order history page queries without an index

| | |
|---|---|
| Kind | debt |
| Priority | low |
| Status | open |

The orders table has no index on the customer column.
