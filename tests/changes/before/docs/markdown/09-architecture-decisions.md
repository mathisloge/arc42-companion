<a id="section-design-decisions"></a>
# Architecture Decisions

<a id="adr-07"></a>
## ADR-07 Stop every motor on any encoder fault

| | |
|---|---|
| Status | proposed |
| Winning goal | QG-01 |

When one encoder reports a fault, the controller stops every motor at once, because a single wrong reading can drive the rover off the ramp before anyone notices it and the recovery takes an hour.
