<a id="section-design-decisions"></a>
## Architecture Decisions

<a id="adr-02"></a>
### ADR-02 Log to a ring buffer on the Station

| | |
|---|---|
| Status | accepted |
| Winning goal | |
| Superseded by | |
| Deviates from | [Logging concept](https://github.com/example/cocktail-maker/blob/main/docs/system/08-concepts.md#concept-logging) |

The Station has no persistent storage, so it keeps the last 1000 lines in memory.
