<a id="section-introduction-and-goals"></a>
## Introduction and Goals

The Station mixes cocktails from up to four Pods.

<a id="section-quality-goals"></a>
### Quality Goals

These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Human safety](#qg-01) | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug. | Time until every pump is at rest after a fault, worst of 50 stops: ≤ 500 ms |
| 2 | [QG-02 Reliability](#qg-02) | The machine serves through an event without an Operator restart. | Event length without restart: ≥ 5 h |

<a id="qg-01"></a>
#### QG-01 Human safety

| | |
|---|---|
| Rank | 1 (beats QG-02) |
| Statement | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug. |
| Why | Guests stand next to moving pumps; the Operator services the machine alone. |
| Serves | [`guest`](#sh-guest) |
| Q42 | `#safe` |
| Floor | ≤ 1 s |
| Not this goal | Food safety of the ingredients |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-01) |

<a id="qg-02"></a>
#### QG-02 Reliability

| | |
|---|---|
| Rank | 2 (loses to QG-01) |
| Statement | The machine serves through an event without an Operator restart. |
| Why | An event runs for hours and the Operator cannot leave the bar. |
| Serves | [`guest`](#sh-guest) |
| Q42 | `#reliable` |
| Floor | ≥ 4 h |
| Not this goal | Availability outside events |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-02) |
