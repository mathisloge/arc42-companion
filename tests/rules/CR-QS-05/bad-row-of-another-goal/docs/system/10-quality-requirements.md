<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

<a id="qs-01"></a>
##### QS-01 Every Pod acknowledges an `EmergencyStop` within 100 ms

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| State | proposed |

<a id="fitness-functions-qg-01"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| Soak test of 5 h on the test rig | QS-05 | Every release candidate | Misses Target: issue. Breaches Floor: release blocked. |

<a id="scenarios-qg-02"></a>
#### QG-02 Reliability

<a id="qs-05"></a>
##### QS-05 The machine serves a 5 h event without an Operator restart

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| State | agreed |

<a id="fitness-functions-qg-02"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| HIL stop test on the test rig, link capture | QS-01 | Every release candidate | Misses Target: issue. Breaches Floor: release blocked. |
