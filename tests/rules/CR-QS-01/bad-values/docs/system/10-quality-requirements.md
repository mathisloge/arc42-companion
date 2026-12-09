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
| Q42 | `#safe` |
| Kind | incident |
| Source | A Guest cancels a drink |
| Stimulus | The Station sends `EmergencyStop` to every Pod |
| Environment | Normal operation, real hardware |
| Artifact | Station and Pod firmware |
| Response | Every Pod sends its `Ack` |
| Measure | Time from writing the frame to reading the `Ack`; worst case over 50 stops per Pod |
| Target | ≤ 100 ms |
| State | proposed |

<a id="qs-02"></a>
##### QS-02 Every pump is at rest within 200 ms of an `EmergencyStop`

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe` |
| Kind | failure |
| Source | A Guest cancels a drink |
| Stimulus | A Pod receives `EmergencyStop` |
| Environment | Normal operation, real hardware |
| Artifact | Pod firmware |
| Response | Every pump stands still |
| Measure | Time from arrival of the frame to the last pump step; worst case over 50 stops per Pod |
| Target | ≤ 200 ms |
| State | done |

<a id="qs-03"></a>
##### QS-03 A Pod ends its pour within 1 s after its link breaks

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01), [QG-02](01-introduction-and-goals.md#qg-02) |
| Q42 | |
| Kind | failure |
| Source | The USB link to a Pod breaks |
| Stimulus | The link breaks during a pour |
| Environment | Normal operation, real hardware |
| Artifact | Pod firmware |
| Response | The Pod ends the pour on its own |
| Measure | Time from the last frame to the last pump step; worst case over 20 breaks |
| Target | ≤ 1 s |
| State | agreed |

<a id="qs-04"></a>
##### QS-04 A refill is confirmed on the display within 1 s

| | |
|---|---|
| Kind | usage |
| Target | ≤ 1 s |
| State | proposed |
