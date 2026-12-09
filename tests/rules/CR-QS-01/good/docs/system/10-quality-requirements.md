<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

<a id="qs-02"></a>
##### QS-02 Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`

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
| Measure | Time from arrival of the frame to the last pump step or valve movement, after which nothing moves for 200 ms; worst case over 50 stops per Pod |
| Target | ≤ 200 ms |
| Floor | ≤ 500 ms |
| State | proposed |

<a id="qs-03"></a>
##### QS-03 A Pod ends its pour within 1 s after its link to the Station breaks

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe`, `#reliable` |
| Kind | failure |
| Source | The USB link to a Pod breaks (pulled cable) |
| Stimulus | The link breaks at the start, middle or end of a pour |
| Environment | Normal operation, real hardware, the pour planned longer than the pour limit |
| Artifact | Pod firmware (link watchdog) |
| Response | The Pod ends the pour on its own |
| Measure | Time from the last frame on the link to the last pump step; worst case over 20 breaks per phase |
| Target | |
| State | open: waits on the pour limit (IF-01-R11) |

<a id="qs-12"></a>
##### QS-12 A refill is confirmed on the display within 1 s

| | |
|---|---|
| State | withdrawn: duplicates QS-11 |
| Replaced by | [QS-11](#qs-11) |
