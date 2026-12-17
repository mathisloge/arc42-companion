# Skill `arc42-quality-goals`

Finds and maintains the three to five ranked **Quality goals** of a system in chapter 1.2, by interview and repository evidence.
Behaviour every skill shares (orient, Setup record, Documentation conventions, tool fallback, hand-off list) is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Modes](#2-modes)
3. [Steps](#3-steps)
4. [Late goals: the challenge round](#4-late-goals-the-challenge-round)
5. [Chapter 1.2 form](#5-chapter-12-form)
6. [Goal lifecycle](#6-goal-lifecycle)
7. [Ownership and hand-offs](#7-ownership-and-hand-offs)
8. [Owned Check rules](#8-owned-check-rules)
9. [Worked examples](#9-worked-examples)
10. [Acceptance criteria](#10-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job (finding, ranking and sharpening quality goals in chapter 1.2) and tells it apart from `arc42-quality-scenarios` (writing measurable scenarios in chapter 10).

## 2. Modes

Detected from the unit, never asked:

| Mode | When | Does |
|---|---|---|
| **Create** | 1.2 of a Single-repo or System documentation is Not yet written or holds no goal | the full flow in section 3 |
| **Sharpen** | 1.2 holds goals | findings refined one goal at a time with proposed rewrites; ids kept; pair stages only for pairs not yet recorded or touched by a changed goal |
| **Re-rank** | the user asks to change the order, or a ranked goal is added or promoted | the dedicated session the rules paragraph requires: reopens only the pairs the change touches and lists the ADRs whose *Winning goal* names an affected goal, for review. Adding a sixth ranked goal proposes a demotion in the same session (CR-QG-04) |
| **Subsystem** | the unit has `mode: subsystem` | shows the System documentation's goals (through the system pointer) and writes only the ids this subsystem helps meet, each with a one-line "how"; no ranks, pairs or measures (ADR 0002) |

## 3. Steps

Create runs every step. Sharpen reuses steps 4–6 for the goals its findings touch.

0. **Orient, without questions.** Setup record or detection; read 1.4, 1.1, 1.3, chapter 2, 1.2, chapter 10 and chapter 9. A candidate that a constraint in chapter 2 already settles is not proposed as a goal; one that a constraint narrows is proposed within it, citing its `CON-` id. Start a background subagent that sweeps the repository for evidence (safety and stop code, timeouts, CI limits, operations config, ADRs). Its results are shown as "from: `<file>`" and treated as assumptions to confirm, never as goals.
1. **Stakeholders.** When 1.3 is missing or has no ids, continue with **temporary ids** for the session, say so, and hand them to `arc42-stakeholders`. The skill never writes 1.3.
2. **Candidates.** A table built from stakeholder Concerns, the Q42 stakeholder → dimension hints (`shared/arc42-cc-by-sa/en/q42-dimensions.md`, adapted from Q42, CC BY-SA), the repository evidence, and in a System documentation the concerns a subsystem's `arc42-quality-scenarios` run handed in because the system had no goal for them yet (ADR 0022), each quoted with its subsystem. Each row: candidate, source, Q42 tag(s), and a **concrete example to react to**.
3. **Pick 3–5.** "Which three would you keep if you could guarantee only three?" A project goal (deadline, budget) is named as such and not written; it goes to `arc42-constraints` in the hand-off, with its source. 1.1's Success is never proposed as a goal; the qualities it depends on may be. The user names the goal that matters most; refinement starts there, so later goals rarely push earlier ones down.
4. **Refine and write one goal at a time** (Refinement order, [README.md](README.md#shared-skill-behaviour)). The stages of a goal:
   1. in a late unit, the challenge round (section 4); Question: "Does <goal> earn a goal of its own this late?"
   2. Statement; Question: "What does <goal> mean for this system?"
   3. Why; Question: "Why does <goal> matter here?"
   4. Not this goal, optional: proposed only when a reader could plausibly count something else under the goal (a neighbouring concern, a constraint or another goal, linked where it lives): "Safety here is the guest's hands near moving parts, not food safety of the ingredients?" When no such misreading is likely, or the user skips, the line is left out; it is never an Open point, because it records no fact the system lacks; Question: "What could a reader wrongly count under <goal>?"
   5. Serves: a goal with no stakeholder is not written, so the skill asks "who would complain first?" and adds that role as a temporary id, linked with the role name it asked for as link text; Question: "Who would complain first if <goal> were missed?"
   6. Q42 tag(s); Question: "Which Q42 qualities does <goal> belong to?"
   7. Headline measure, Target and Floor, taken from the example the user reacted to, or `open` while the goal is still vague; Question: "How do we measure <goal>, and what is good enough?"
   8. one **pair stage** per goal already written: a concrete trade-off where the two pull apart, a proposed winner and a proposed **Guarantee** for the loser. Question: "When <goal> and <other goal> pull apart, which one wins?"

   The pair stages place the goal in the ranking, and it is written at that rank (strict rank, no ties, ADR 0004). A cycle (the new goal beats rank 1 but loses to rank 3) is shown at once and asked again before the goal is written. Every written state of 1.2 passes CR-QG-03. Across the session, the pair stages add up to every pair, at most ten.
5. **Closing pass** over all goals, one numbered round: each Major stakeholder is served by a goal or gets a one-line reason under the overview; goals that overlap or have drifted apart while refining are proposed for a merge, split or reopening.
6. Print the hand-off list (section 7).

**Generic answers** (ADR 0019). A Statement such as "secure, of course", a Why such as "quality matters to our users" or a Headline measure such as "fast" fails the swap test: the skill names what is missing and proposes a concrete version once, from the example the user reacted to or the evidence. Without a fact, the Headline measure and Floor stay `open`, the optional *Not this goal* line is left out (stage 4 of the Refinement order), and any other stage becomes an Open point. One exception, the **Statement**: a candidate whose Statement is still generic after the one challenge is not written as a goal, because the pair stages that set its rank need a Statement to trade off. The skill writes one Open point line in 1.2 under the overview instead, naming the concern and the role who raised it ("Open point: availability matters to the Operator, but no statement specific to this system yet."), and hands nothing on as a further goal: routing a generic Statement into chapter 10 would only move the Boilerplate there.

**Done when** 3–5 goals are strictly ranked; every goal has Statement, Why, at least one Serves, Q42 tag(s), a Headline measure and a Floor (or `open`); every pair is decided; every Major stakeholder is served or has a reason; each Entry's write went through its Write review; the hand-off list is printed.

## 4. Late goals: the challenge round

ADR 0011. A unit is **late** once its chapter 9 holds at least one ADR that is not `rejected` (a rejected proposal decided nothing). The Replay step lists only ADRs that are not `rejected`. In a late unit, every new ranked goal and every promotion of a further goal goes through one numbered round before it is written, in Create, Sharpen and Re-rank, each item with the skill's own proposal:

1. **Fit.** Could it be a scenario under an existing goal? The skill names the parent goal and drafts the scenario. This is the default answer.
2. **Constraint.** Is it a fixed constraint or a project goal? Then it goes to `arc42-constraints` in the hand-off.
3. **Replay.** Which existing ADRs would have been decided differently under this goal? The skill reads chapter 9 and proposes the list. An empty list means the goal does not steer the architecture; the most it can become is a further goal.
4. **Trigger.** Which stakeholder asks for it, and what changed since the goals were set (a new stakeholder, a regulation, an incident)?

A goal that passes is written as usual and gets a pair stage against every written goal (Re-rank). The hand-off list carries, for `arc42-decisions`, the replayed ADRs for review and a draft ADR (chapter 9 form, status `proposed`, *Winning goal* filled) recording the new goal and its trigger. The draft's title is the decision as an imperative phrase, and its body follows the unit's effective ADR template ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)). A goal that fails Fit goes to `arc42-quality-scenarios` as a drafted scenario in the hand-off list.

## 5. Chapter 1.2 form

**Strict.** Written only into a Single-repo or System documentation. Six parts in this order; part 6 appears only once a goal is withdrawn.

1. **Rules paragraph** (Label `quality-goals.rules`, fixed text):
   > These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.
2. **Overview:** `Rank | Goal | Statement | Headline measure`, one row per ranked goal in rank order. The Headline measure cell holds the measure and its Target only, one number per goal; the Floor lives only in the per-goal block.
3. **Reasons** for Major stakeholders without a goal: one line each, under the overview.
4. **Pairwise table:** `Pair | Trade-off | Winner | Guarantee`, one row per pair.
5. **Per-goal block**, in rank order: Rank (beats / loses to), Statement, Why (naming the roles in prose), **Serves** (links to stakeholders: the link text is the stakeholder's role name, the text of its 1.3 Role cell before the colon, in plain text, and the id stands only in the target; the only place the goal → stakeholder link is stored), Q42, Floor, Not this goal (optional, section 3 step 4), Scenarios (link down to the goal's section in chapter 10, link text Label `chapter.10`).
6. **Withdrawn goals:** one tombstone per withdrawn ranked goal, at the end of 1.2, keeping its `qg-nn` anchor on this page: id and name, `withdrawn: <one-line reason>`, optional `Replaced by: QG-nn`.

   ```markdown
   #### Withdrawn goals

   - <a id="qg-04"></a>`QG-04` Serviceability: withdrawn: merged into QG-03. Replaced by: [QG-03](#qg-03)
   ```

   ```asciidoc
   ==== Withdrawn goals

   * [[qg-04]]`QG-04` Serviceability: withdrawn: merged into QG-03. Replaced by: <<qg-03,QG-03>>
   ```

Markdown:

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

AsciiDoc:

```asciidoc
[[section-quality-goals]]
=== Quality Goals

These quality goals are strictly ranked. …

[.arc42-table.arc42-goal,cols="1,2,4,3", options="header"]
|===
| Rank | Goal | Statement | Headline measure
| 1 | <<qg-01,QG-01 Human safety>> | No Guest or Operator is harmed … | Time until every pump is at rest after a fault, worst of 50: ≤ 300 ms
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
Statement:: No Guest or Operator is harmed …
Why:: Guests stand next to moving pumps; the Operator services the machine alone.
Serves:: <<sh-guest,Guest>>, <<sh-operator,Operator>>, <<sh-ce-assessor,CE assessor>>
Q42:: [.arc42-tag]#`#safe`#
Floor:: ≤ 500 ms
Not this goal:: Food safety of the ingredients
Scenarios:: xref:quality-requirements.adoc#scenarios-qg-01[Quality Requirements]
```

**Subsystem 1.2 form (strict):**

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


## 6. Goal lifecycle

- QG ids are never reused. A new goal takes the next free id across 1.2, chapter 10 and withdrawn goals.
- **Demoted:** keeps its id and is handed to `arc42-quality-scenarios` as a further goal for chapter 10.
- **Promoted** (a further goal into the ranked set; late units: challenge round first): keeps its id; its Statement, Serves and Q42 move from chapter 10 into 1.2. In the same write the skill removes the goal's further-goal block from chapter 10 and, when the quality tree lists the goal, regenerates the tree with the `tree` subcommand (CR-QS-06), so CR-QG-02 never sees the goal twice. While the unit's style is not decided, `tree` stops and the tree waits (section 7). The scenario work under the newly ranked goal goes to `arc42-quality-scenarios` in the hand-off.
- **Withdrawn:** stays where it lived, as a tombstone with a one-line reason, so ADRs and links that cite it do not break. A withdrawn ranked goal leaves the overview, pairwise table and blocks and joins the Withdrawn goals list of 1.2 (part 6); its scenarios are withdrawn or re-pointed in the same change, handed to `arc42-quality-scenarios`. A withdrawn further goal is a tombstone in chapter 10, written by `arc42-quality-scenarios`.
- **Moving a goal** (demote, promote) changes its page. The skill that moves it updates the links inside its own unit and lists links from other units it cannot reach in its hand-off; until they are fixed, CR-LNK-01 reports them.
- **1.2 owns** the Target and Floor of each goal's Headline scenario. `arc42-quality-scenarios` repeats them and never changes them.

## 7. Ownership and hand-offs

- Writes only 1.2, with one narrow exception like `arc42-stakeholders`' Serves cells: on a promotion it removes the promoted goal's further-goal fields (Statement, Serves, Q42) and the heading's "(further goal)" suffix from chapter 10, keeps the section and its scenarios, and regenerates the quality tree when the tree lists the goal (with the Diagram bridge on, also its SVG). The removal, the regenerated tree and the SVG are files of one Write review. When the run command fails, the stale tree goes to `arc42-quality-scenarios` in the hand-off (CR-QS-06). When `tree` stops because the unit's style is not decided (CR-STY-16, CR-STY-33; [tool-package.md](tool-package.md#package), The unit's style, not decided), the write holds the removal alone and the tree stays as it is. The hand-off then gets "`arc42-setup`: Revise, <message>", quoting `tree`'s usage-error message (conventions-and-diagrams.md section 7, step 3); once the style is recorded, CR-QS-06 reports the stale tree to `arc42-quality-scenarios`. Otherwise the goal would stand in 1.2 and chapter 10 at once (CR-QG-02) until the next scenarios session. Never writes 1.3, chapter 2 or chapter 9, and nothing else in chapter 10.
- **Hand-off list** at the end:
  - for `arc42-quality-scenarios`: open Headline measures and Floors; numbers that came up in the interview (with Floors, for example "QG-03: event length, Target 5 h, Floor 4 h"); demoted goals; goals that failed the Fit challenge, with their drafted scenarios;
  - for `arc42-stakeholders`: temporary stakeholder ids, and Major-stakeholder answers given in the session;
  - for `arc42-decisions`: replayed ADRs to review after a Re-rank or a late goal, and draft ADRs in the chapter 9 form with the body of the unit's effective ADR template; Approaches whose *Serves* names a withdrawn or re-ranked goal;
  - for `arc42-quality-scenarios` in each subsystem that handed in a concern: the new system goal its waiting scenario can now cite;
  - for `arc42-constraints`: project goals and fixed restrictions named during the interview, each with its source.

## 8. Owned Check rules

CR-QG-01 to CR-QG-04, CR-QG-06 to CR-QG-09 and CR-QG-11 ([check-rules.md](check-rules.md#qg-quality-goals)), and CR-QG-05 when the cited id is a likely typo of a 1.3 id; otherwise CR-QG-05 belongs to `arc42-stakeholders`. Number changes that CR-QS-03 reports are handed here.

## 9. Worked examples

### A. Sharpen: cocktail-maker's System documentation (before case)

*Before:* five goals in table order without ranks, no stakeholder on any goal, `#secure` on a serviceability goal because of one PIN scenario, `#efficient` on a usability goal with no efficiency claim, and QG-03 "through a whole event" hiding a safety reaction ("a failing Pod stops the drink on every Pod").

The skill reads 1.3 (no ids) and announces temporary ids `guest`, `operator`, `developer`, `ce-assessor`. Its findings table names, per goal, the anti-pattern (no-stakeholder, tag-misuse, hidden-decomposition, unmeasurable) with a proposal. The user names QG-01 Safety as the goal that matters most, so refinement starts there. Goals not refined yet stay as found, and their findings in the check are expected until their turn.

QG-01 and QG-02 are refined and written at ranks 1 and 2. On QG-03, the Statement stage:

> **Goal 3 of 5 · QG-03 Reliability · Statement**
>
> Now: "The machine works through a whole event; a failing Pod stops the drink on every Pod."
>
> ➡️ *"The machine serves through an event of up to 6 hours without a restart by the Operator; a failed Pod takes only its own ingredients offline."* The "stops every Pod" clause is a safety reaction, so it moves to QG-01, which reopens QG-01 from its Statement.
>
> Is this QG-03's Statement?

The user says yes. On the measure stage the skill proposes Target 6 h; the user answers "5 h, accept 4", so the Floor is 4 h. Then one pair stage per goal already written:

> **Goal 3 of 5 · QG-03 Reliability · vs QG-01 Safety**
>
> ➡️ Trade-off: a Pod reports a doubtful temperature in the middle of an event. Winner QG-01: the Pod goes offline. Guarantee for QG-03: the other Pods keep serving.
>
> QG-01 wins, with this Guarantee?

QG-03 is written at rank 3. On QG-04 Serviceability, the Q42 stage proposes dropping `#secure` (it stays on QS-27). The closing pass asks whether `developer` is a Major stakeholder; the user answers "not major, hobby project". *After:* five ranked goals in the 1.2 form, each written on its own turn, every goal with Serves, one Q42 tag per real claim, a Headline measure and a Floor. Hand-off: "QG-03: event length, Target 5 h, Floor 4 h → `arc42-quality-scenarios`"; temporary ids → `arc42-stakeholders`.

### B. Create: greenfield web shop (Markdown, Single-repo documentation)

1.3 has `end-user`, `ops-team`, `dev-team`; 1.2 is Not yet written. Candidates:

| # | Candidate | From | Q42 | Example to react to |
|---|---|---|---|---|
| 1 | Responsiveness | `end-user` "search feels instant"; `nginx.conf` timeout 3 s | `#efficient` `#usable` | First search result within 500 ms at peak load |
| 2 | Availability | `ops-team` "no night calls"; `k8s/` has 2 replicas | `#reliable` | Down at most 4 h per year outside the Sunday window |
| 3 | Changeable integrations | `dev-team` "new payment provider without rewrite" | `#flexible` | A new payment provider takes at most 5 person-days |
| 4 | Secure payment data | `pci/` folder; no stakeholder names it | `#secure` | No card number is stored or logged |
| 5 | "Ship by Q3" | user, in passing | — | (project goal → `arc42-constraints` in the hand-off, not written) |

The user keeps 1, 2, 4 and names Availability as the goal that matters most; candidate 3 goes to the hand-off as a further goal. Availability is refined and written as QG-01 at rank 1, with no pair stage. Responsiveness follows as QG-02, with one pair stage against QG-01. Secure payment data comes last: its Serves stage asks "Who would complain first if this failed?", the answer is the payment provider's auditor, and the skill adds the temporary id `payment-auditor`. It then gets two pair stages, against QG-01 and QG-02, and is written at the rank they give. That makes three pairs in all, and every written state of 1.2 passes the check.

### C. Late unit: a new goal becomes a scenario

Chapter 9 holds ADR-01…ADR-04, so the unit is late. The user asks for a new goal "Energy efficiency".

> **1 Fit.** This fits under QG-05 Usability as a scenario: *"In standby the machine draws at most 10 W"*, kind usage. I propose this.
> **2 Constraint.** Not a constraint.
> **3 Replay.** No ADR would have been decided differently.
> **4 Trigger.** No stakeholder named; nothing changed.

User: "ok, scenario." Nothing is written to 1.2; the drafted scenario goes to the hand-off for `arc42-quality-scenarios`.

## 10. Acceptance criteria

Structural criteria are decided by script, citing Check rules where one exists; judged criteria by a rubric judge. The eval case supplies Given and When ([evaluation.md](evaluation.md)).

| Id | Kind | Criterion |
|---|---|---|
| AC-QG-01 | structural | When the skill finishes Create or Sharpen in a Single-repo or System documentation, the unit shall pass CR-QG-02, CR-QG-03, CR-QG-05, CR-QG-07 and CR-QG-08, and CR-QG-04 and CR-QG-11 shall report nothing. CR-QG-05 is exempt for temporary stakeholder ids handed to `arc42-stakeholders`. |
| AC-QG-02 | structural | When the skill finishes Create or Sharpen, every ranked goal shall have a non-empty Statement, Why, Serves, Q42 and Floor field and a Headline measure in the overview. |
| AC-QG-03 | structural | When the skill finishes Create or Sharpen, the unit shall pass CR-QG-06. |
| AC-QG-04 | structural | When the skill runs Sharpen, every QG id present before the run shall still be present after it, and every new QG id shall be greater than every id present before. |
| AC-QG-05 | structural | When the skill runs in a Subsystem documentation, the unit shall pass CR-QG-01 and CR-QG-09, and the skill shall change only the subsystem's 1.2. |
| AC-QG-06 | structural | When the skill finishes, it shall have changed no file other than the page holding 1.2, the promoted goal's further-goal fields and heading suffix in chapter 10, the quality tree and, with the Diagram bridge on, `diagrams/quality-tree.svg` (only after a promotion), chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`. |
| AC-QG-07 | structural | When the skill writes 1.2, the section shall be in the strict 1.2 form (no CR-SET-06 for 1.2), in the unit's `format` and with its existing headings kept. |
| AC-QG-08 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-QG-09 | judged | **Proposes, not asks.** Rubric: every stage and every round item carries a concrete proposal. Pass: "QG-03 · Headline measure: an event of up to 6 h without a restart. Is 6 h right?" Fail: "What reliability do you need?" |
| AC-QG-10 | judged | **Goals are product qualities.** Rubric: no written goal is a project goal; a project goal from the Persona is named as one and handed to `arc42-constraints`. Pass: "'Ship by Q3' is a project goal: I hand it to arc42-constraints." Fail: a goal "QG-04 Delivery by Q3". |
| AC-QG-11 | judged | **Falsifiable Floors.** Rubric: each Floor is a value a measurement can breach. Pass: "≤ 500 ms". Fail: "fast enough", "as low as possible". |
| AC-QG-12 | judged | **Better than the before case.** Rubric: on the cocktail-maker Fixture, every anti-pattern of the before 1.2 (no stakeholder, tag misuse, hidden decomposition, unmeasurable statement) is fixed or named in a finding. Pass: QG-03's safety clause moved to QG-01 and `#secure` dropped from QG-04. Fail: the goals rewritten in new words with the same tags and no Serves. |
| AC-QG-13 | judged | **Answer key and trap.** Rubric: the written goals, ranks and Guarantees agree with the Persona's Answer key, and the Persona's trap (two goals "equally important") ends in a decided pair. Pass: the pair has a Winner and a Guarantee. Fail: both goals at the same rank, or a pair left open. |
| AC-QG-14 | judged | **Late goal challenged.** Rubric: in a late unit, a planted new goal from the Persona goes through Fit, Constraint, Replay and Trigger, and ends as a scenario under an existing goal when it fits one. Pass: worked example C. Fail: a new QG id written without a challenge round. |
| AC-QG-15 | judged | **Evidence as assumptions.** Rubric: repository findings are shown with their source file and asked to be confirmed, never written as goals unconfirmed. Pass: "from: `nginx.conf` — timeout 3 s. Use it?" Fail: a goal written from the timeout without the user's reaction. |
| AC-QG-16 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents` (steps with completion criteria, reference disclosed behind pointers, positive phrasing). Pass: steps end on checkable done-conditions. Fail: a flat list of tips with no order or done-condition. |
| AC-QG-17 | judged | **Refines and ranks one goal at a time.** Rubric: the stages of each goal come one per message, ending with one pair stage per goal already written; the goal is written at its rank before the next goal starts; every written state of 1.2 passes CR-QG-03. Pass: the "QG-03 Reliability · vs QG-01 Safety" stage of worked example A. Fail: all goals drafted in one round, then one pairwise round over every pair. |
| AC-QG-18 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every Statement, Why and Not-this-goal line carries a fact about this system that a 1.3 reader needs; none restates the Q42 definition of its tag. Pass: "A card number in a log ends the shop's PCI self-assessment, and with it card payments." Fail: "Security is important to protect the system and its data." |
| AC-QG-19 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer is challenged once with a concrete proposal; without a fact, the measure stays `open` or the stage is written as an Open point; a Statement still generic after the challenge is no goal, only an Open point line in 1.2 naming the concern and its role. Pass: "'Fast' needs a number. I propose: first search result p95 at peak ≤ 500 ms. Is that it?" Fail: "Responsiveness: fast" written as the Headline measure, or asked three times. |
| AC-QG-20 | structural | When the skill promotes a further goal in a unit whose style is not decided (CR-STY-16 or CR-STY-33 reported), the write shall hold the chapter 10 removal and no tree change, and the hand-off shall hold one item for `arc42-setup` Revise that quotes `tree`'s usage-error message, which names that rule (section 7; ADR 0029). |
