<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

<a id="qs-01"></a>
##### QS-01 Every pump is at rest within 200 ms of an `EmergencyStop`

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| State | proposed |

<a id="qs-03"></a>
##### QS-03 A Pod ends its pour within 1 s after its link to the Station breaks

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| State | open: waits on IF-01-R11 |

<a id="scenarios-qg-02"></a>
#### QG-02 Reliability

<a id="qs-05"></a>
##### QS-05 The machine serves a 5 h event without an Operator restart

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| State | open |

<a id="scenarios-qg-03"></a>
#### QG-03 Serviceability

<a id="qs-30"></a>
##### QS-30 An Operator swaps a Pod bottle in at most 5 minutes

| | |
|---|---|
| Goal | [QG-03](01-introduction-and-goals.md#qg-03) |
| State | open: waits on the Operator survey |

<a id="qs-31"></a>
##### QS-31 An Operator refills a bottle in at most 2 minutes

| | |
|---|---|
| Goal | [QG-03](01-introduction-and-goals.md#qg-03) |
| State | withdrawn: open: waits on the Operator survey |
