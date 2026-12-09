<a id="section-design-decisions"></a>
# Architecture Decisions

<a id="adr-07"></a>
## ADR-07 Stop every motor on any encoder fault

| | |
|---|---|
| Status | accepted |
| Winning goal | QG-01 |

When one encoder reports a fault, the controller stops every motor within 200 ms, because a single wrong reading can drive the rover off the ramp before anyone notices it and the recovery takes a day.

<a id="adr-08"></a>
## ADR-08 Send telemetry over one radio link

| | |
|---|---|
| Status | proposed |
