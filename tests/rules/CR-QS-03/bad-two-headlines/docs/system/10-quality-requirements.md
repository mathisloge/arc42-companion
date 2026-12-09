<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

<a id="qs-03"></a>
##### QS-03 Every Pod acknowledges an `EmergencyStop` within 100 ms

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Headline | yes |
| Target | ≤ 100 ms |
| State | proposed |

<a id="qs-04"></a>
##### QS-04 Every pump is at rest within 500 ms of a fault

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Headline | yes |
| Target | ≤ 500 ms |
| Floor | ≤ 1 s |
| State | agreed |

<a id="scenarios-qg-02"></a>
#### QG-02 Reliability

<a id="qs-05"></a>
##### QS-05 The machine serves a 5 h event without an Operator restart

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| Headline | `yes` |
| Target | ≥ 5 h |
| Floor | ≥ 4 h |
| State | agreed |

<a id="qs-06"></a>
##### QS-06 The machine serves a 3 h event without an Operator restart

| | |
|---|---|
| State | withdrawn: duplicates QS-05 |
| Replaced by | [QS-05](#qs-05) |
