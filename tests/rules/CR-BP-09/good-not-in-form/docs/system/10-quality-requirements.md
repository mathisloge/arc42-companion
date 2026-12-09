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
| State | open: waits on the Operator survey |

<a id="scenarios-qg-02"></a>
#### QG-02 Reliability

<a id="qs-05"></a>
##### QS-05 The machine serves a 5 h event without an Operator restart

| | |
|---|---|
| State | agreed |

<a id="scenarios-qg-03"></a>
#### QG-03 Serviceability

<a id="qs-30"></a>
##### QS-30 An Operator swaps a Pod bottle in at most 5 minutes

| | |
|---|---|
| State | open: waits on the Operator survey |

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
| State | open: waits on the Operator survey |

<a id="qs-33"></a>
##### QS-33 A change to the Pod firmware is verified in at most 15 minutes

| | |
|---|---|
| State | withdrawn: duplicates QS-32 |
| Replaced by | [QS-32](#qs-32) |
