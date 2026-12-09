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

<a id="qs-02"></a>
##### QS-02 Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| State | proposed |

<a id="fitness-functions-qg-01"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| HIL stop test on the test rig, link capture | [`QS-01`](#qs-01), [`QS-02`](#qs-02) | Every release candidate | Misses Target: issue, release goes on. Breaches Floor: release blocked. |
