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

<a id="risk-05"></a>
### RISK-05 Only one developer can rotate the webhook signing key

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | mitigated |

Only one developer has the provider's merchant account credentials.

<a id="risk-06"></a>
### RISK-06 Search index rebuilt by hand

| | |
|---|---|
| Kind | debt |
| Priority | urgent |
| Status | open |

The search index is rebuilt by a script someone runs after each catalogue import.

<a id="risk-01"></a>
### RISK-01 Order history page queries without an index

| | |
|---|---|
| Kind | debt |
| Priority | medium |
| Status | open |

The orders table has no index on the customer column.

<a id="risk-03"></a>
### RISK-03 Nightly export fails on a full disk

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | closed |

The nightly export wrote to the root volume; it now writes to object storage.
