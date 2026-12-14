<a id="section-quality-scenarios"></a>
# Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
## Quality Scenarios

<a id="scenarios-qg-01"></a>
### QG-01 Safe driving

<a id="qs-01"></a>
#### QS-01 The rover stops within 200 ms of an encoder fault

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe` |
| Kind | failure |
| Source | An encoder of one wheel |
| Stimulus | The encoder reports a fault |
| Environment | Normal driving on the ramp |
| Artifact | Motor control firmware |
| Response | Every motor stops |
| Measure | Time from the fault to the last motor step |
| Target | ≤ 200 ms |
| State | agreed |
