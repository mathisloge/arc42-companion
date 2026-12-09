<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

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
| State | agreed |

<a id="qg-06"></a>
<a id="scenarios-qg-06"></a>
#### QG-06 Maintainability (further goal)

| | |
|---|---|
| Statement | A developer verifies a change to the Station without the assembled machine. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#maintainable` |

<a id="qs-32"></a>
##### QS-32 A change to the Station is verified in at most 15 minutes

| | |
|---|---|
| Goal | [QG-06](#qg-06) |
| State | proposed |
