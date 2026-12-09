# Chapter 1.2 form

The strict form of 1.2 Quality Goals, in both formats. Write it exactly; `arc42-check` reads it. Every fixed word is a Label: the examples below show the English text, and you write each through its key (table at the end), resolved as `references/companion/skill-behaviour.md` says.

## Contents

1. [Ranked form](#1-ranked-form): System and Single-repo documentation
2. [Field rules](#2-field-rules)
3. [Withdrawn goals](#3-withdrawn-goals)
4. [Subsystem form](#4-subsystem-form)
5. [Draft ADR for the hand-off](#5-draft-adr-for-the-hand-off)
6. [Label keys](#6-label-keys)

## 1. Ranked form

Parts in this order, nothing between them but the reason lines:

1. **Rules paragraph**: the Label `quality-goals.rules`, verbatim.
2. **Overview** table: one row per ranked goal, in rank order.
3. **Reason lines**: one line per Major stakeholder without a goal, directly under the overview.
4. **Pairwise table**: one row per pair of ranked goals.
5. **Per-goal block** for each ranked goal, in rank order.
6. **Withdrawn goals**: only once a ranked goal was withdrawn (section 3).

Keep the existing heading and anchor of 1.2 when the page has them; otherwise write the ones shown.

### Markdown

```markdown
<a id="section-quality-goals"></a>
### Quality Goals

These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Human safety](#qg-01) | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug. | Time until every pump is at rest after a fault, worst of 50: ≤ 300 ms |
| 2 | [QG-03 Reliability](#qg-03) | The machine serves through an event without an Operator restart. | Event length without restart: ≥ 5 h |

`developer` is not served by a quality goal: hobby project, the developer is the only maintainer.

| Pair | Trade-off | Winner | Guarantee |
|---|---|---|---|
| QG-01 / QG-03 | A Pod fault stops every Pod, which interrupts the event | QG-01 | The machine is ready to serve again within 2 min of the Operator clearing the fault |

<a id="qg-01"></a>
#### QG-01 Human safety

| | |
|---|---|
| Rank | 1 (beats QG-03) |
| Statement | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug, in use or in service. |
| Why | Guests stand next to moving pumps; the Operator services the machine alone. |
| Serves | [Guest](#sh-guest), [Operator](#sh-operator), [CE assessor](#sh-ce-assessor) |
| Q42 | `#safe` |
| Floor | ≤ 500 ms |
| Not this goal | Food safety of the ingredients |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-01) |
```

### AsciiDoc

AsciiDoc always carries the presentation roles, whatever `site.presentation` says: `arc42-table arc42-goal` and `arc42-table arc42-tradeoff` on the two tables' attribute lines, the anchor and `arc42-entry arc42-goal` on each goal heading's attribute line, `arc42-fields` on its field list, and `[.arc42-tag]#…#` around each Q42 tag.

```asciidoc
[[section-quality-goals]]
=== Quality Goals

These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.

[.arc42-table.arc42-goal,cols="1,2,4,3", options="header"]
|===
| Rank | Goal | Statement | Headline measure
| 1 | <<qg-01,QG-01 Human safety>> | No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug. | Time until every pump is at rest after a fault, worst of 50: ≤ 300 ms
|===

`developer` is not served by a quality goal: hobby project, the developer is the only maintainer.

[.arc42-table.arc42-tradeoff,cols="1,3,1,3", options="header"]
|===
| Pair | Trade-off | Winner | Guarantee
| QG-01 / QG-03 | A Pod fault stops every Pod, which interrupts the event | QG-01 | The machine is ready to serve again within 2 min of the Operator clearing the fault
|===

[#qg-01.arc42-entry.arc42-goal]
==== QG-01 Human safety

[horizontal.arc42-fields]
Rank:: 1 (beats QG-03)
Statement:: No Guest or Operator is harmed by a mechanism, an electrical fault or a software bug, in use or in service.
Why:: Guests stand next to moving pumps; the Operator services the machine alone.
Serves:: <<sh-guest,Guest>>, <<sh-operator,Operator>>, <<sh-ce-assessor,CE assessor>>
Q42:: [.arc42-tag]#`#safe`#
Floor:: ≤ 500 ms
Not this goal:: Food safety of the ingredients
Scenarios:: xref:10-quality-requirements.adoc#scenarios-qg-01[Quality Requirements]
```

Links to other pages follow the unit's setup (the link table in `skill-behaviour.md`); the chapter 10 page comes from the chapter map key `10`.

## 2. Field rules

| Field | Rule |
|---|---|
| Overview, Goal | `QG-nn <name>`, linked to the goal's block anchor `qg-nn`. |
| Overview, Statement | One sentence; may be a shortened form of the block's Statement. |
| Headline measure | The measure and its Target, one number: `<measure>: <op> <value> <unit>`. The Floor never appears here. `open` when no number is agreed. |
| Reason line | `` `<stakeholder-id>` is not served by a quality goal: <reason>. `` One line per Major stakeholder without a goal. |
| Pair | `QG-aa / QG-bb`, lower id first. Every pair of ranked goals has exactly one row: 3 goals → 3 rows, 4 → 6, 5 → 10. |
| Trade-off | One concrete situation where the two goals pull apart. |
| Winner | The id of the higher-ranked goal of the pair. |
| Guarantee | What the loser still keeps, as a checkable promise (a number, a state, an always/never). |
| Rank | `<n> (beats QG-xx, QG-yy; loses to QG-zz)`: Label `quality-goals.beats` and `quality-goals.loses-to`; leave out an empty half. |
| Statement | The product quality, falsifiable, with its scope; no deadline, budget or feature list. |
| Why | Why it matters, naming the stakeholder roles in prose. |
| Serves | Links to stakeholders of 1.3 (or the session's temporary ids): the target is `sh-<id>`, the link text is the role name, the text of its 1.3 Role cell before the colon (for a temporary id, the role name you asked for), in plain text. The only place the goal → stakeholder link is stored. |
| Q42 | Q42 tags in backticks, one per real claim of the Statement. An own tag of the unit's chapter 12 Q42 tags table counts as a Q42 tag. |
| Floor | A value a measurement can breach, in the Headline measure's unit (`≤ 500 ms`, `≥ 4 h`), or `open`. |
| Not this goal | Optional: what a reader could plausibly count under the goal that it does not cover (a neighbouring concern, a constraint or another goal, linked where it lives). Left out when no such misreading is likely or the user skips it; never an Open point. |
| Scenarios | Link to `scenarios-qg-nn` on the chapter 10 page, link text `label:chapter.10`. |

Ids keep the document's width (`QG-3` continues with `QG-4`). A new id is the highest QG id in 1.2, chapter 10 and the withdrawn goals, plus one.

## 3. Withdrawn goals

The last part of 1.2. One line per withdrawn ranked goal; the goal leaves the overview, the pairwise table and its block in the same change, and keeps its anchor here.

```markdown
#### Withdrawn goals

- <a id="qg-04"></a>`QG-04` Serviceability: withdrawn: merged into QG-03. Replaced by: [QG-03](#qg-03)
```

```asciidoc
==== Withdrawn goals

* [[qg-04]]`QG-04` Serviceability: withdrawn: merged into QG-03. Replaced by: <<qg-03,QG-03>>
```

`Replaced by` is optional. `withdrawn` stays English in every language.

## 4. Subsystem form

Only the goals this subsystem helps meet, each with a one-line "how". No rank, pair, measure, Floor or goal block. Links point to the System documentation's 1.2, rendered for the setup (`companion/skill-behaviour.md`, Write by the conventions). The examples show the cross-repository case.

```markdown
<a id="section-quality-goals"></a>
### Quality Goals

The quality goals of this system are in the [System documentation](https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.md#section-quality-goals).
This subsystem helps meet:

| Goal | How |
|---|---|
| [QG-01](https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.md#qg-01) | Its pump driver enforces the stop on every fault. |
```

```asciidoc
[[section-quality-goals]]
=== Quality Goals

The quality goals of this system are in the https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.adoc#section-quality-goals[System documentation].
This subsystem helps meet:

[.arc42-table.arc42-subsystem-goal,cols="1,4", options="header"]
|===
| Goal | How
| https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.adoc#qg-01[QG-01] | Its pump driver enforces the stop on every fault.
|===
```

## 5. Draft ADR for the hand-off

For a goal that passed the challenge round. Written as `companion/adr-templates.md` section 2 says for draft ADRs, in the unit's format, with the new goal as Winning goal. The body carries the trigger (the stakeholder and what changed) in its context part and names the replayed ADRs to review. With `default`:

```markdown
<a id="adr-nn"></a>
### ADR-nn Rank QG-07 Data protection as the third quality goal

| | |
|---|---|
| Status | proposed |
| Winning goal | [QG-07](01-introduction-and-goals.md#qg-07) |

We rank data protection third among the quality goals, to meet the new data-protection audit, and accept that QG-03 Serviceability drops to rank 4.

**Context.** The `operator` stakeholder now runs events for a client who audits guest data. Guest orders are stored with names since release 2.1.

**Considered options.**

- *Rank it third* (chosen).
- *Keep it as a further goal*: rejected, because the audit decides whether the event takes place.

**Decision.** Chosen: rank it third, because the audit is a precondition for the client's events. QG-07 wins over QG-03; QG-03 keeps its Guarantee: a bottle swap within 10 min.

**Consequences.** Good: data protection decides trade-offs against serviceability. Bad: ADR-02 and ADR-04 need review, because they were decided without this goal.

**Confirmation.** The scenarios of QG-07 in chapter 10, once `arc42-quality-scenarios` has written them.
```

`nn` is the next free ADR id of chapter 9.

## 6. Label keys

| Text in the examples | Label key |
|---|---|
| Quality Goals (heading) | `section.1.2` |
| rules paragraph | `quality-goals.rules` |
| Rank, Goal, Statement, Headline measure | `quality-goals.rank`, `quality-goals.goal`, `quality-goals.statement`, `quality-goals.headline-measure` |
| Pair, Trade-off, Winner, Guarantee | `quality-goals.pair`, `quality-goals.trade-off`, `quality-goals.winner`, `quality-goals.guarantee` |
| Why, Serves, Q42, Floor, Not this goal, Scenarios | `quality-goals.why`, `quality-goals.serves`, `quality-goals.q42`, `quality-goals.floor`, `quality-goals.not-this-goal`, `quality-goals.scenarios` |
| Quality Requirements (Scenarios link text) | `chapter.10` |
| beats, loses to | `quality-goals.beats`, `quality-goals.loses-to` |
| Withdrawn goals, Replaced by | `quality-goals.withdrawn-goals`, `quality-goals.replaced-by` |
| subsystem lead, System documentation (link text), helps meet, How | `quality-goals.subsystem-lead`, `subsystem.system-documentation`, `quality-goals.subsystem-helps`, `quality-goals.how` |
