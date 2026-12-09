<a id="section-design-decisions"></a>
## Architecture Decisions

<a id="adr-04"></a>
### ADR-04 Call the payment provider synchronously

| | |
|---|---|
| Status | superseded |
| Superseded by | [ADR-05](#adr-05) |

Context, decision and consequences follow in free text.

<a id="adr-05"></a>
### ADR-05 Call the payment provider from a queue

| | |
|---|---|
| Status | accepted |

Supersedes [ADR-04](#adr-04). A slow provider holds queue workers instead of checkout threads.
