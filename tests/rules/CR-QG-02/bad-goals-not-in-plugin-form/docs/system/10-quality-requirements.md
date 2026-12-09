<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="qg-02"></a>
<a id="scenarios-qg-02"></a>
#### QG-02 Maintainability (further goal)

| | |
|---|---|
| Statement | A developer verifies a change to the Station without the assembled machine. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#maintainable` |

<a id="qs-01"></a>
##### QS-01 Every pump is at rest within 200 ms

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe` |
| Kind | failure |
| State | proposed |

<a id="qg-04"></a>
<a id="scenarios-qg-04"></a>
#### QG-04 Testability (further goal)

| | |
|---|---|
| Statement | A developer runs every test of the Station on a laptop. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#maintainable` |

<a id="qg-04-again"></a>
#### QG-04 Operability (further goal)

| | |
|---|---|
| Statement | The Operator restarts a Pod without tools. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#operable` |
