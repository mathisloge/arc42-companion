<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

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

<a id="qs-12"></a>
##### QS-12 The machine serves a 3 h event without an Operator restart

| | |
|---|---|
| State | withdrawn: duplicates QS-33 |
| Replaced by | [QS-33](#qs-33) |

<a id="qs-33"></a>
##### QS-33 The machine serves a 5 h event without an Operator restart

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| Headline | yes |
| Target | ≥ 5 h |
| Floor | ≥ 4 h |
| State | agreed |

<a id="qg-06"></a>
<a id="scenarios-qg-06"></a>
#### QG-06 Maintainability (further goal)

| | |
|---|---|
| Statement | A developer verifies a change to the Station without the assembled machine. |
| Serves | [`guest`](#sh-guest) |
| Q42 | `#maintainable` |

<a id="qs-34"></a>
##### QS-34 A change to the Station is verified in at most 15 minutes

| | |
|---|---|
| Goal | [QG-06](#qg-06) |
| State | proposed |
