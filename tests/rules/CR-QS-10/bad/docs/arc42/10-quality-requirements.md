<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

<a id="qs-01"></a>
##### QS-01 Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`

| | |
|---|---|
| Goal | QG-01 |
| Target | ≤ 150 ms |
| State | proposed |

<a id="qs-02"></a>
##### QS-02 Every pump of a Pod is at rest within 500 ms of an `EmergencyStop`

| | |
|---|---|
| Goal | QG-01 |
| Target | ≤ 200 ms |
| Floor | ≤ 500 ms |
| State | proposed |

<a id="qs-03"></a>
##### QS-03 A Pod ends its pour within 1 s after its link breaks

| | |
|---|---|
| Goal | QG-01 |
| Target | ≤ 1000 ms |
| State | agreed |

<a id="qs-04"></a>
##### QS-04 A Pod reports a dry pump within 2 seconds and stops within 300 ms

| | |
|---|---|
| Goal | QG-01 |
| Target | ≤ 250 ms |
| State | open: waits on the pump datasheet |
