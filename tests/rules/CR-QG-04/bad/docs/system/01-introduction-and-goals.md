<a id="section-introduction-and-goals"></a>
## Introduction and Goals

The Station mixes cocktails from up to four Pods.

<a id="section-quality-goals"></a>
### Quality Goals

These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Human safety](#qg-01) | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug. | Time until every pump is at rest after a fault, worst of 50: ≤ 300 ms |
| 2 | [QG-02 Reliability](#qg-02) | The machine serves through an event without an Operator restart. | Event length without restart: ≥ 5 h |
| 3 | [QG-03 Serviceability](#qg-03) | The Operator refills and services the machine alone. | Time to swap a Pod bottle: ≤ 5 min |
| 4 | [QG-04 Usability](#qg-04) | A Guest orders a drink without help. | Time from first touch to a confirmed order: ≤ 30 s |
| 5 | [QG-05 Changeability](#qg-05) | A developer changes a Pod recipe without touching the Station firmware. | Effort to add a recipe: ≤ 1 person-day |
| 6 | [QG-06 Efficiency](#qg-06) | A drink is poured quickly. | Time to pour a standard drink: ≤ 20 s |

| Pair | Trade-off | Winner | Guarantee |
|---|---|---|---|
| QG-01 / QG-02 | A conflict between QG-01 and QG-02 is settled in favour of QG-01 | QG-01 | QG-02 stays within its Floor |
| QG-01 / QG-03 | A conflict between QG-01 and QG-03 is settled in favour of QG-01 | QG-01 | QG-03 stays within its Floor |
| QG-01 / QG-04 | A conflict between QG-01 and QG-04 is settled in favour of QG-01 | QG-01 | QG-04 stays within its Floor |
| QG-01 / QG-05 | A conflict between QG-01 and QG-05 is settled in favour of QG-01 | QG-01 | QG-05 stays within its Floor |
| QG-01 / QG-06 | A conflict between QG-01 and QG-06 is settled in favour of QG-01 | QG-01 | QG-06 stays within its Floor |
| QG-02 / QG-03 | A conflict between QG-02 and QG-03 is settled in favour of QG-02 | QG-02 | QG-03 stays within its Floor |
| QG-02 / QG-04 | A conflict between QG-02 and QG-04 is settled in favour of QG-02 | QG-02 | QG-04 stays within its Floor |
| QG-02 / QG-05 | A conflict between QG-02 and QG-05 is settled in favour of QG-02 | QG-02 | QG-05 stays within its Floor |
| QG-02 / QG-06 | A conflict between QG-02 and QG-06 is settled in favour of QG-02 | QG-02 | QG-06 stays within its Floor |
| QG-03 / QG-04 | A conflict between QG-03 and QG-04 is settled in favour of QG-03 | QG-03 | QG-04 stays within its Floor |
| QG-03 / QG-05 | A conflict between QG-03 and QG-05 is settled in favour of QG-03 | QG-03 | QG-05 stays within its Floor |
| QG-03 / QG-06 | A conflict between QG-03 and QG-06 is settled in favour of QG-03 | QG-03 | QG-06 stays within its Floor |
| QG-04 / QG-05 | A conflict between QG-04 and QG-05 is settled in favour of QG-04 | QG-04 | QG-05 stays within its Floor |
| QG-04 / QG-06 | A conflict between QG-04 and QG-06 is settled in favour of QG-04 | QG-04 | QG-06 stays within its Floor |
| QG-05 / QG-06 | A conflict between QG-05 and QG-06 is settled in favour of QG-05 | QG-05 | QG-06 stays within its Floor |

<a id="qg-01"></a>
#### QG-01 Human safety

| | |
|---|---|
| Rank | 1 (beats QG-02, QG-03, QG-04, QG-05, QG-06) |
| Statement | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug. |
| Why | Guests stand next to moving pumps; the Operator services the machine alone. |
| Serves | [`guest`](#sh-guest), [`operator`](#sh-operator) |
| Q42 | `#safe` |
| Floor | ≤ 500 ms |
| Not this goal | Food safety of the ingredients |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-01) |

<a id="qg-02"></a>
#### QG-02 Reliability

| | |
|---|---|
| Rank | 2 (beats QG-03, QG-04, QG-05, QG-06; loses to QG-01) |
| Statement | The machine serves through an event without an Operator restart. |
| Why | An event runs for hours and the Operator cannot leave the bar. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#reliable` |
| Floor | ≥ 4 h |
| Not this goal | Availability outside events |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-02) |

<a id="qg-03"></a>
#### QG-03 Serviceability

| | |
|---|---|
| Rank | 3 (beats QG-04, QG-05, QG-06; loses to QG-01, QG-02) |
| Statement | The Operator refills and services the machine alone. |
| Why | The Operator has no technical background and works alone. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#operable` |
| Floor | ≤ 10 min |
| Not this goal | Repairs by the maintainer |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-03) |

<a id="qg-04"></a>
#### QG-04 Usability

| | |
|---|---|
| Rank | 4 (beats QG-05, QG-06; loses to QG-01, QG-02, QG-03) |
| Statement | A Guest orders a drink without help. |
| Why | Guests queue at the bar. |
| Serves | [`guest`](#sh-guest) |
| Q42 | `#usable` |
| Floor | ≤ 60 s |
| Not this goal | Accessibility for screen readers |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-04) |

<a id="qg-05"></a>
#### QG-05 Changeability

| | |
|---|---|
| Rank | 5 (beats QG-06; loses to QG-01, QG-02, QG-03, QG-04) |
| Statement | A developer changes a Pod recipe without touching the Station firmware. |
| Why | The maintainer is the only developer. |
| Serves | [`operator`](#sh-operator) |
| Q42 | `#flexible` |
| Floor | ≤ 3 person-days |
| Not this goal | New Pod hardware |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-05) |

<a id="qg-06"></a>
#### QG-06 Efficiency

| | |
|---|---|
| Rank | 6 (loses to QG-01, QG-02, QG-03, QG-04, QG-05) |
| Statement | A drink is poured quickly. |
| Why | Guests queue at the bar. |
| Serves | [`guest`](#sh-guest) |
| Q42 | `#efficient` |
| Floor | ≤ 40 s |
| Not this goal | Throughput of the bar as a whole |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-06) |

<a id="section-stakeholders"></a>
### Stakeholders

| ID | Role | Concerns | Expectations | Approval relevance |
|---|---|---|---|---|
| <a id="sh-operator"></a>`operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle and calibrating can be done alone in a few minutes | Step-by-step service procedures per Pod type | High |
| <a id="sh-guest"></a>`guest` | Guest: orders and drinks at an event | A drink arrives within a minute and tastes as ordered | A one-page overview of what the Station may serve | Medium |
