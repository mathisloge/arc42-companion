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
| Measure | Worst case over 50 stops per Pod, in ms |
| Target | ≤ 200 ms |
| Floor | ≤ 500 ms |
| State | proposed |

<a id="qs-02"></a>
##### QS-02 A Pod ends its pour within 1 second after its link to the Station breaks

| | |
|---|---|
| Goal | QG-01 |
| Target | **≤  1 s** |
| State | proposed |

<a id="qs-03"></a>
##### QS-03 A Pod reports a dry pump within 1,0 s over 50 stops

| | |
|---|---|
| Goal | QG-01 |
| Target | `<= 1 sec` |
| State | proposed |

<a id="qs-04"></a>
##### QS-04 A new payment provider is integrated in at most 5 person-days

| | |
|---|---|
| Goal | QG-01 |
| Target | ≤ 5 person-days |
| State | proposed |

<a id="qs-05"></a>
##### QS-05 Pumps stop in time

| | |
|---|---|
| Goal | QG-01 |
| Target | ≤ 300 ms |
| State | proposed |

<a id="qs-06"></a>
##### QS-06 A Pod stops within 900 ms

| | |
|---|---|
| Goal | QG-01 |
| Target | as fast as the hardware allows |
| State | proposed |

<a id="qs-07"></a>
##### QS-07 A Pod stops within 900 ms

| | |
|---|---|
| Goal | QG-01 |
| State | withdrawn: replaced by QS-01 |

<a id="qs-08"></a>
##### QS-08 The Station serves 99.5 % of orders in an event of 8 hours

| | |
|---|---|
| Goal | QG-01 |
| Target | ≥ 99.5 percent |
| State | proposed |
