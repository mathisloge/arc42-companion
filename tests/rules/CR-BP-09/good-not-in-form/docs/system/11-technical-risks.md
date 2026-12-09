<a id="section-technical-risks"></a>
## Risks and Technical Debts

<a id="risk-01"></a>
### RISK-01 A Pod keeps pouring when the serial bus stalls

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |

The Station is the only watchdog of the Pods, and the bus driver blocks while a frame is garbled.

**Consequence.** A Pod keeps pouring until its bottle is empty, which breaks [QG-01](01-introduction-and-goals.md#qg-01).

**Measure.** Give every Pod a local pour limit. Owner: firmware team.
