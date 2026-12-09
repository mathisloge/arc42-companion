<a id="section-quality-scenarios"></a>
## Quality Requirements

This chapter makes the quality goals of chapter 1.2 measurable. Every scenario belongs to exactly one quality goal and is listed under it. A scenario *misses* its Target or *breaches* its Floor; a scenario without a Floor treats its Target as a hard limit. The fitness functions of each goal state what happens when a scenario misses its Target or breaches its Floor. Scenario states: *open* (waits on a named decision), *proposed* (number not yet agreed), *agreed* (confirmed by the user), *withdrawn* (kept, so links do not break). Ids are never reused. A further goal loses every conflict with a ranked goal. Further goals are not ranked among themselves; the decision on a conflict between two of them names both.

<a id="section-quality-requirements-overview"></a>
### Quality Requirements Overview

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

Goal: [QG-01 Human safety](01-introduction-and-goals.md#qg-01) (rank 1).

<a id="qs-01"></a>
##### QS-01 Every Pod acknowledges an `EmergencyStop` within 100 ms

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe` |
| Kind | failure |
| Source | A Guest cancels a drink, or the Station fails a mix |
| Stimulus | The Station sends `EmergencyStop` to every Pod |
| Environment | Normal operation, real hardware, a pour running in every Pod |
| Artifact | Station and Pod firmware, USB link |
| Response | Every Pod sends its `Ack` |
| Measure | Time from the Station writing the frame to reading the `Ack`; worst case over 50 stops per Pod |
| Target | ≤ 100 ms |
| Floor | ≤ 500 ms |
| State | proposed |

<a id="qs-02"></a>
##### QS-02 Every pump is at rest within 200 ms

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe` |
| Kind | failure |
| Source | A Guest cancels a drink, or the Station fails a mix |
| Stimulus | A Pod receives `EmergencyStop` |
| Environment | Normal operation, real hardware, a pour running |
| Artifact | Pod firmware, pump and valve drivers |
| Response | Every pump stands still and no valve moves |
| Measure | Time from arrival of the frame to the last pump step; worst case over 50 stops per Pod |
| Target | ≤ 200 ms |
| Floor | ≤ 500 ms |
| State | proposed |

<a id="qs-03"></a>
##### QS-03 A Pod ends its pour within 1 s after its link breaks

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe`, `#reliable` |
| Kind | failure |
| Source | The USB link to a Pod breaks (pulled cable) |
| Stimulus | The link breaks at the start, middle or end of a pour |
| Environment | Normal operation, real hardware |
| Artifact | Pod firmware (link watchdog) |
| Response | The Pod ends the pour on its own |
| Measure | Time from the last frame on the link to the last pump step; worst case over 20 breaks per phase |
| Target | ≤ 1 s |
| State | open: Floor waits on the pour limit (IF-01-R11) |

<a id="fitness-functions-qg-01"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| HIL stop test on the test rig, link capture | QS-01, QS-02, QS-03 | Every release candidate | Misses Target: issue, release goes on. Breaches Floor: release blocked. |

<a id="scenarios-qg-02"></a>
#### QG-02 Reliability

Goal: [QG-02 Reliability](01-introduction-and-goals.md#qg-02) (rank 2).

<a id="qs-05"></a>
##### QS-05 A 5 h event runs without a restart

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| Q42 | `#reliable` |
| Kind | usage |
| Source | An Operator runs an event |
| Stimulus | The machine serves drinks for the whole event |
| Environment | Normal operation, real hardware |
| Artifact | Station and Pods |
| Response | The machine serves every order without a restart |
| Measure | Longest event length without a restart; worst case over 3 soak tests |
| Target | ≥ 5 h |
| Floor | ≥ 4 h |
| State | proposed |

<a id="fitness-functions-qg-02"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| Soak test of 5 h on the test rig | QS-05 | Every release candidate | Misses Target: issue. Breaches Floor: release blocked. |

<a id="scenarios-qg-03"></a>
#### QG-03 Serviceability

Goal: [QG-03 Serviceability](01-introduction-and-goals.md#qg-03) (rank 3).

<a id="qs-12"></a>
##### QS-12 An Operator swaps a Pod bottle in at most 5 minutes

| | |
|---|---|
| State | withdrawn: no Operator test is possible before the service concept is decided |

<a id="fitness-functions-qg-03"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|

<a id="qg-06"></a>
<a id="scenarios-qg-06"></a>
#### QG-06 Maintainability (further goal)

| | |
|---|---|
| Statement | A developer verifies a change to the Station without the assembled machine. |
| Serves | [`operator`](01-introduction-and-goals.md#sh-operator) |
| Q42 | `#maintainable` |

<a id="qs-32"></a>
##### QS-32 A Station change is verified in 15 minutes

| | |
|---|---|
| Goal | [QG-06](#qg-06) |
| Q42 | `#maintainable` |
| Kind | change |
| Source | A developer |
| Stimulus | Changes the Station's mixing logic |
| Environment | Developer laptop, no Pods attached |
| Artifact | Station, Pod simulator |
| Response | The Station test suite runs against simulated Pods and passes or names the failing case |
| Measure | Wall time from `git push` to a CI result; median over 20 pushes |
| Target | ≤ 15 min |
| Floor | ≤ 30 min |
| State | proposed |

<a id="fitness-functions-qg-06"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| CI duration alert | QS-32 | Every merge | Misses Target: issue. Breaches Floor for 5 merges in a row: issue, review of the CI setup. |
