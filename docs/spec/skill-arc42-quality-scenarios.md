# Skill `arc42-quality-scenarios`

Writes and sharpens measurable **Quality scenarios** for every quality goal, their **Fitness functions**, the **Further quality goals** and the quality tree: all of chapter 10.
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Modes](#2-modes)
3. [Steps](#3-steps)
4. [Findings](#4-findings)
5. [Chapter 10 form](#5-chapter-10-form)
6. [Scenario form](#6-scenario-form)
7. [Links](#7-links)
8. [Ownership and hand-offs](#8-ownership-and-hand-offs)
9. [Owned Check rules](#9-owned-check-rules)
10. [Worked examples](#10-worked-examples)
11. [Acceptance criteria](#11-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job (measurable quality scenarios, fitness functions and the quality tree in chapter 10) and tells it apart from `arc42-quality-goals` (finding and ranking the goals in 1.2).

## 2. Modes

| Mode | When | Does |
|---|---|---|
| **Create** | chapter 10 is Not yet written, typically after `arc42-quality-goals` | writes scenarios from the goals and the goals skill's hand-off list |
| **Sharpen** | chapter 10 holds scenarios | findings grouped by kind (section 4), then proposals |
| **Subsystem** | the unit has `mode: subsystem` | scenarios only under the goal ids the subsystem's 1.2 lists, with local QS ids and a `Goal` field linking up; no tree, no further goals. When the system has no goal for a concern yet (ADR 0022), the concern goes to `arc42-quality-goals` on the System documentation in the hand-off, and the scenario's intent waits as an Open point under the subsystem's 10.2 heading: "Open point: <intent>, waiting on a system quality goal for <concern>." ADR 0002 stands: no subsystem goal is written |

## 3. Steps

0. **Orient, without questions.** Setup record or detection; read 1.4, 1.2, 1.3, chapter 9, chapter 10, and the hand-off list from `arc42-quality-goals` when the conversation holds one. Start a background subagent that sweeps the repository for evidence to propose numbers from (timeouts, limits, CI durations, test-rig setup).
1. **Findings** (Sharpen): one table grouped by kind (section 4), plus the hand-off items.
2. **Refine and write one scenario at a time** (Refinement order, [README.md](README.md#shared-skill-behaviour)), goals in rank order, then further goals by id. The stages of a scenario:
   1. **Scenario:** the six parts (ADR 0010) as one drafted sentence, with its title and kind; Question: "Which situation tests <goal>, and how does the system respond?"
   2. **Measure:** what is measured, the unit, the statistic and the sample; Question: "How do we measure <scenario>?"
   3. **Target and Floor**, with the state. Question: "Which value must <scenario> reach, and which never miss?"

   The scenario is written after its last stage, for review in chapter 10. Each goal ends with a closing pass, one numbered round: its coverage (step 3) and its fitness functions (step 7). Every scenario gets a concrete proposed Measure sample, Target and Floor; the skill never leaves a number empty. A number the user confirms is agreed; one they only let pass is proposed. The scenario's State is `agreed` only when the user confirmed every number of it (its Target and, when present, its Floor and Measure sample); one let-pass number keeps it `proposed`, because a Floor nobody agreed to would block a release (its fitness function). `open` is used only when the number waits on a named external decision.
3. **Coverage.** Each ranked and further goal gets at least one scenario (hard rule). A missing change or failure scenario is a finding the user may dismiss with a one-line reason. The reason goes into the hand-off list only; v1 keeps no record of it, so a later Sharpen raises the finding again. When a pairwise Guarantee names a number and no scenario of the losing goal measures it, the skill raises a finding and proposes a scenario.
4. **Headline.** Each ranked goal marks exactly one scenario `Headline`; its Target and Floor are copied from 1.2. A Subsystem documentation has no Headline row; the Headline lives in the system's chapter 10.
5. **Procedure out.** A long Measure is cut to what is measured, the unit, the statistic and the sample. The skill proposes where the procedure moves and links it through `See`. It never deletes procedure text without a destination.
6. **Further goals.** The skill may create one, with the next free QG id across 1.2, chapter 10 and withdrawn goals. In a late unit the new goal first passes the challenge round of [skill-arc42-quality-goals.md](skill-arc42-quality-goals.md#4-late-goals-the-challenge-round) (ADR 0011).
7. **Fitness functions.** Each goal section ends with its table; every non-withdrawn scenario appears in at least one row; every row has a failure path.
8. **Tree.** After the last goal's closing pass, run `arc42-companion tree <unit-folder> --write` to regenerate 10.1; with the Diagram bridge on, then run the `d2` subcommand on the page, because `tree` leaves the bridge's SVG and hash alone. In a System documentation, first add or update the subsystem nodes named in subsystem hand-offs (section 5). **While the unit's style is not decided** (CR-STY-16, CR-STY-33), `tree` stops with a usage error that names the rule and `arc42-setup` ([tool-package.md](tool-package.md#package), The unit's style, not decided). The skill then leaves 10.1 as it is, writes no tree of its own, and adds one hand-off item: "`arc42-setup`: Revise, <message>", quoting `tree`'s usage-error message, the same text as `d2 read-back`'s `style:` line ([conventions-and-diagrams.md](conventions-and-diagrams.md#7-what-every-writing-skill-does), step 3; `tree` runs only on a System or Single-repo documentation, so the owner is always `arc42-setup`). CR-QS-06 decides nothing meanwhile; once the style is recorded, it reports a stale tree to this skill, so no second item is needed. Then print the hand-off list.

**Generic answers** (ADR 0019). A Response such as "the system handles it gracefully", an Environment such as "normal conditions" or a Source such as "a user" fails the swap test: the skill names what is missing (what the system does, under which load, triggered by whom) and proposes a concrete version once. A number without a fact is never invented: it stays `proposed` from the evidence, or `open` with what it waits on; any other stage without a fact becomes an Open point.

**Done when** every ranked and further goal has at least one non-withdrawn scenario; every scenario is well-formed (CR-QS-01); every ranked goal has one Headline scenario equal to 1.2; every scenario sits in a fitness function row with a failure path; the tree is regenerated, or, while the unit's style is not decided, the hand-off holds step 8's `arc42-setup` item; each Entry's write went through its Write review; the hand-off list is printed.

## 4. Findings

Grouped by kind, not by scenario:

| Kind | Means |
|---|---|
| no-target | no Target, and not `open` with a named decision |
| open-sample | the Measure names no sample size or period |
| procedure-in-measure | the Measure holds test procedure beyond what, unit, statistic and sample |
| vague-title | the title is not a requirement sentence with its number |
| title-mismatch | the title's number differs from the Target (CR-QS-10) |
| anti-scenario | the scenario states the unwanted outcome ("… and the system cannot respond") instead of a response it can measure; the proposal rewrites it as a change scenario or negates the response (SEI TR-014) |
| no-scope | the Environment names no load, data volume or user count, though the number depends on one |
| no-failure-path | a fitness function row has no failure path, or a scenario is in no row |
| kind-coverage | a goal has no change or no failure scenario |
| guarantee-unmeasured | a Guarantee names a number no scenario of the losing goal measures |
| headline-mismatch | the Headline scenario's Target or Floor differs from 1.2 |
| hand-off | an item from the goals skill's hand-off list |

## 5. Chapter 10 form

**Strict.** Parts in this order:

1. **Rules paragraph** (Label `quality-scenarios.rules`, fixed text):
   > This chapter makes the quality goals of chapter 1.2 measurable. Every scenario belongs to exactly one quality goal and is listed under it. A scenario *misses* its Target or *breaches* its Floor; a scenario without a Floor treats its Target as a hard limit. The fitness functions of each goal state what happens when a scenario misses its Target or breaches its Floor. Scenario states: *open* (waits on a named decision), *proposed* (number not yet agreed), *agreed* (confirmed by the user), *withdrawn* (kept, so links do not break). Ids are never reused. A further goal loses every conflict with a ranked goal. Further goals are not ranked among themselves; the decision on a conflict between two of them names both.

   A Subsystem documentation writes Label `quality-scenarios.rules-subsystem` instead: the same text without the two sentences about further goals.
2. **10.1 Quality Requirements Overview** (anchor `section-quality-requirements-overview`), holding the quality tree: the D2 output of `arc42-companion tree`, preceded by a comment "Generated by arc42-companion tree. Edit the scenarios, not the tree." Shape: goal → Q42 tag → scenario; each scenario under its goal and its first Q42 tag, the other tags as an "also #tag" line; nodes show the id and full title, wrapped; order by rank, then id; a goal without scenarios shows a "no scenario" node; in a System documentation, one node per subsystem per goal ("mechanics: 2 scenarios") linking to that subsystem's goal section. Withdrawn scenarios are left out. The tree's diagram id is `quality-tree`. A Subsystem documentation has no 10.1. The tree in detail (CR-QS-06 compares it exactly):
   - **Root** labelled with Label `section.1.2`; one container per goal under it, `grid-columns` set to the number of goals, at most 3; every container below the root has `grid-columns: 1`.
   - **Keys:** goal `qg-01`, Q42 tag `tag-<tag without #>`, scenario `qs-01`, the "no scenario" node `no-scenario` (Label `quality-tree.no-scenario`).
   - **Classes:** `boundary` on the root and the tag containers, `block` on goals, scenarios and the "no scenario" node; a class the unit's style does not define is left out (the default style when the unit has none).
   - **Labels:** a scenario's id and title wrap at 32 characters; its further tags follow as `also #a, #b` (Label `quality-tree.also`). A goal's tag containers come in the order of their first scenario; a scenario without a Q42 tag sits directly under its goal. No node the tool generates has a `link`.
   - **Subsystem nodes** (System documentation only). `arc42-quality-scenarios`, run in the System documentation, writes them from a subsystem run's hand-off; the tool never creates, checks or corrects them, because the System documentation does not crawl its subsystems. A subsystem node sits directly inside its goal's container, with key `subsystem-<name>`, class `external`, label `<name>: <n> scenarios` (Labels `quality-tree.scenarios-one` and `quality-tree.scenarios-other`), and a `link` to the subsystem's goal section (`scenarios-qg-nn`); the same link is written as a text link next to the diagram (CR-STY-13). `arc42-companion tree` keeps every subsystem node as written under the same goal, after that goal's tag containers and scenarios without a tag, sorted by key without case. A goal with no scenario of its own keeps its "no scenario" node beside its subsystem nodes. A subsystem node anywhere else, or under a goal the tree no longer draws, is dropped at the next `tree --write`. The tool recognises the nodes in the `d2 fmt` layout it writes.
3. **10.2 Quality Scenarios** (anchor `section-quality-scenarios-by-goal`): one section per ranked goal in rank order, then one per further goal by id. Each goal section:
   - heading `QG-nn <name>` one level below the 10.2 heading, with anchor `scenarios-qg-nn`, and for a ranked goal the line `label:quality-goals.rank <n>: <link to the goal in 1.2>`; in a Subsystem documentation the line is `label:subsystem.system-documentation: <link to the system goal>`;
   - for a further goal, its block: Statement, Serves, Q42 (further goals carry Serves themselves; each Serves link has the stakeholder's role name as its text, as in 1.2);
   - its scenarios (section 6), including withdrawn tombstones;
   - a **Fitness functions** heading with anchor `fitness-functions-qg-nn` and its table: `Fitness function | Scenarios | Runs | Failure path`. Fitness functions have no ids.

Further goal block, Markdown:

```markdown
<a id="qg-06"></a>
<a id="scenarios-qg-06"></a>
#### QG-06 Maintainability (further goal)

| | |
|---|---|
| Statement | A developer verifies a change to the Station without the assembled machine. |
| Serves | [Developer](01-introduction-and-goals.md#sh-developer) |
| Q42 | `#maintainable` |
```

Further goal block, AsciiDoc (its section anchor carries the Entry roles; the goal's own anchor stays inline in the title, so the heading keeps one block anchor, CR-LNK-11):

```asciidoc
[#scenarios-qg-06.arc42-entry.arc42-goal]
==== [[qg-06]]QG-06 Maintainability (further goal)

[horizontal.arc42-fields]
Statement:: A developer verifies a change to the Station without the assembled machine.
Serves:: xref:index.adoc#sh-developer[Developer]
Q42:: [.arc42-tag]#`#maintainable`#
```

Fitness functions, Markdown:

```markdown
<a id="fitness-functions-qg-01"></a>
##### Fitness functions

| Fitness function | Scenarios | Runs | Failure path |
|---|---|---|---|
| HIL stop test on the test rig, link capture | QS-01, QS-02 | Every release candidate | Misses Target: issue, release goes on. Breaches Floor: release blocked. |
```

AsciiDoc:

```asciidoc
[[fitness-functions-qg-01]]
===== Fitness functions

[.arc42-table.arc42-fitness-function,cols="2,1,2,3", options="header"]
|===
| Fitness function | Scenarios | Runs | Failure path
| HIL stop test on the test rig, link capture | QS-01, QS-02 | Every release candidate | Misses Target: issue, release goes on. Breaches Floor: release blocked.
|===
```

In a Subsystem documentation, each goal section's line links up to the system goal, and the rules paragraph has no sentences about further goals (part 1).

## 6. Scenario form

**Strict** (ADR 0010). The heading is the scenario id and its title: the Q42 Tier 1 requirement sentence, with its number. Field names are Labels; optional rows are left out when empty.

**Title** (guidance, judged by AC-QS-08). The title's number is the Target, never the Floor, written in the Target's unit (CR-QS-10 checks it). At most 25 words. Two shapes cover nearly every scenario:

- usage and failure: "<who or what> <response> within <Target> of <stimulus>", as in "Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`";
- change: "<change> is done in at most <Target>", as in "A new payment provider is integrated in at most 5 person-days".

| Field | Required | Value |
|---|---|---|
| Goal | yes | exactly one QG id, linked |
| Q42 | yes | one or more Q42 tags; the first places it in the tree |
| Kind | yes | `usage`, `change` or `failure` |
| Headline | no | `yes` on exactly one scenario per ranked goal |
| Source | yes | who or what triggers it; names the role in prose, no stakeholder id |
| Stimulus | yes | |
| Environment | yes | the operating state, and the load, data volume or user count the number applies to |
| Artifact | yes | |
| Response | yes | |
| Measure | yes | what is measured, the unit, the statistic and the sample, in one or two sentences; a second sentence may give the evidence for the numbers |
| Target | yes, unless `open` | operator, value and unit only (`≤ 200 ms`) |
| Floor | no | operator, value and unit only; without it, the Target is a hard limit |
| State | yes | `open: <what it waits on>`, `proposed`, `agreed` or `withdrawn` |
| See | no | outward links: runtime scenarios, contracts, ADRs, test procedures |

A reason or a source in the Target or Floor cell ("≤ 500 ms (the Station's reply timeout)") makes a Headline scenario differ from 1.2 (CR-QS-03); the evidence goes into the Measure's second sentence or into `See`. Existing scenarios stay valid: no new field is required.

Markdown (two-column table):

```markdown
<a id="qs-02"></a>
##### QS-02 Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Q42 | `#safe` |
| Kind | failure |
| Source | A Guest cancels a drink, or the Station fails a mix |
| Stimulus | A Pod receives `EmergencyStop` |
| Environment | Normal operation, real hardware, four Pods each running a pour |
| Artifact | Pod firmware, pump and valve drivers |
| Response | Every pump stands still and no valve moves |
| Measure | Time from arrival of the frame to the last pump step or valve movement, after which nothing moves for 200 ms; worst case over 50 stops per Pod |
| Target | ≤ 200 ms |
| Floor | ≤ 500 ms |
| State | proposed |
```

AsciiDoc (a `[horizontal]` description list, with the presentation roles of ADR 0025: the Entry role on the heading's attribute line, `arc42-fields` on the list, and Kind, State and Headline as chips holding only the word, [documentation-structure.md](documentation-structure.md#13-presentation)):

```asciidoc
[#qs-03.arc42-entry.arc42-scenario]
===== QS-03 A Pod ends its pour within 1 s after its link to the Station breaks

[horizontal.arc42-fields]
Goal:: xref:index.adoc#qg-01[QG-01]
Q42:: [.arc42-tag]#`#safe`#, [.arc42-tag]#`#reliable`#
Kind:: [.arc42-kind.kind-failure]#failure#
Source:: The USB link to a Pod breaks (pulled cable)
Stimulus:: The link breaks at the start, middle or end of a pour
Environment:: Normal operation, real hardware, the pour planned longer than the pour limit
Artifact:: Pod firmware (link watchdog)
Response:: The Pod ends the pour on its own
Measure:: Time from the last frame on the link to the last pump step; worst case over 20 breaks per phase
Target:: ≤ 1 s
State:: [.arc42-state.state-open]#open#: Floor waits on the pour limit (xref:contracts.adoc#if-01-r11[IF-01-R11])
See:: xref:runtime-view.adoc#link-loss[Runtime: link loss]
```

**Withdrawn further goal (strict):** its section shrinks to a tombstone with its `qg-nn` and `scenarios-qg-nn` anchors: heading `QG-nn <name> (further goal)`, `withdrawn: <one-line reason>`, optional `Replaced by: QG-nn`. Its scenarios are withdrawn or re-pointed in the same change.

**Withdrawn tombstone (strict):** id, title, State `withdrawn: <one-line reason>`, optional `Replaced by`. Left out of the tree and of the fitness functions.

```markdown
<a id="qs-12"></a>
##### QS-12 A refill is confirmed on the display within 1 s

| | |
|---|---|
| State | withdrawn: duplicates QS-11 |
| Replaced by | [QS-11](#qs-11) |
```


## 7. Links

- **Stakeholders:** a scenario's Source names the role in prose; the goal → stakeholder link stays on the goal.
- **Headline:** 1.2 owns the Headline scenario's Target and Floor. This skill repeats them and never changes them; a change goes to `arc42-quality-goals` in the hand-off.
- **Decisions:** ADRs name the goal that won and may name scenario ids. Scenarios link outward only through `See`. Nothing links back, so each link is stored once.
- **Subsystems:** the system tree shows one node per subsystem per goal (section 5). A subsystem's first scenario under a goal, and a change of its scenario count under a goal, go into the hand-off ("link it in the System documentation"), because the skill does not write another repository.

## 8. Ownership and hand-offs

- Writes only chapter 10. Never writes 1.2, 1.3 or chapter 9. On a promotion, `arc42-quality-goals` removes the promoted goal's further-goal block and regenerates the tree itself ([skill-arc42-quality-goals.md](skill-arc42-quality-goals.md#6-goal-lifecycle)).
- **Hand-off list:**
  - `arc42-views` next by default;
  - for `arc42-quality-goals`: Headline number changes the user wants; new ranked-goal candidates; in a subsystem, each concern the system has no goal for yet, for the System documentation (ADR 0022);
  - for `arc42-risks`: `open` Headline scenarios and scenarios in no fitness function, one line each, *cause → consequence, source link*;
  - for the user: `open` scenarios and what each waits on; new pages that received moved procedures;
  - for `arc42-quality-scenarios` in the System documentation (subsystem runs): subsystems to link in the tree;
  - for `arc42-decisions`: a draft ADR when a further goal was created in a late unit, in the chapter 9 form with the body of the unit's effective ADR template ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict));
  - for `arc42-setup`, while the unit's style is not decided: "Revise, <message>", quoting `tree`'s message (section 3, step 8).

## 9. Owned Check rules

CR-QS-01 to CR-QS-10 ([check-rules.md](check-rules.md#qs-quality-scenarios)).

## 10. Worked examples

### A. Sharpen: cocktail-maker chapter 10 (before case)

*Before:* 34 scenarios, 32 of them `Open` with `Value: none`; Measures of four to seven sentences of test procedure with "N is open", "T is open"; titles "in time", "within a short time"; no failure path anywhere; no change scenario. Hand-off from the goals session: "QG-03: event length, Target 5 h, Floor 4 h"; "QG-01: 'a fault in any Pod stops every pump' is covered only for link loss".

The background sweep finds the Station's reply timeout (500 ms), the provisional pour limit (30 s) and the CI median (11 min). Findings table: no-target 32 · open-sample 29 · procedure-in-measure 18 · vague-title 2 · no-failure-path all goals · kind-coverage QG-01…QG-05 · hand-off QG-03. QG-01 comes first, at rank 1. QS-01 is written after its Scenario and Measure stages; on QS-02 the Measure stage reads:

> **Scenario 2 of 34 · QS-02 At rest · Measure**
>
> Now: "After the stop command the pumps are at rest in time; N is open."
>
> ➡️ Time from the stop command to the last pump step, in ms, worst case over 50 stops per Pod; "last step" = no further step for 50 ms.
>
> Is this the Measure?

User: "50 ms is too short for the valves, use 200 ms." The Target and Floor stage proposes Target ≤ 200 ms, Floor ≤ 500 ms (the Station's reply timeout); the user says yes, and QS-02 is written. On QS-03 Link loss the Floor waits on the pour limit, so its state stays `open` until IF-01-R11 is decided. QG-01's closing pass proposes new QS-35 from the hand-off (*"When one Pod reports a fault, every Pod is at rest within 300 ms"*, failure; the user sets the Target to 500 ms) and the HIL stop test on every release candidate as its fitness function (Misses Target: issue. Breaches Floor: release blocked). *After:* 34 scenarios in the scenario form, 6 added, QS-12 withdrawn as a tombstone pointing at QS-11, procedures moved to a linked test-procedures page, tree regenerated.

### B. Create from the goals hand-off: web shop

1.2 holds QG-01 Responsiveness (Headline: first search result p95 ≤ 500 ms, Floor ≤ 1 s), QG-02 Availability, QG-04 Secure payment data; the hand-off names candidate 3 "Changeable integrations" as a further goal. The skill writes one Headline scenario per goal with 1.2's numbers, proposes one change and one failure scenario per goal, and creates further goal QG-05 Changeable integrations (the unit is early: no ADR, no challenge) with *"A new payment provider is integrated in at most 5 person-days"*, kind change, `proposed`.

### C. Subsystem: the mechanics repository

> This is a Subsystem documentation. The system goals (read through the pointer in `arc42.yml`) are QG-01…QG-06; this subsystem's 1.2 lists QG-01 and QG-06. I write scenarios only under those, with local ids QS-01… and a Goal field linking up. The system's tree has no node for mechanics under QG-01 yet; I cannot write the system repository from here, so the hand-off says: "run `arc42-quality-scenarios` in the System documentation to link mechanics".

## 11. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-QS-01 | structural | When the skill finishes Create or Sharpen, the unit shall pass CR-QS-01, CR-QS-02, CR-QS-03, CR-QS-04, CR-QS-05, CR-QS-06 and CR-QS-10. |
| AC-QS-02 | structural | When the skill runs in a Subsystem documentation, the unit shall pass CR-QS-07 and its chapter 10 shall hold no quality tree and no further goal. |
| AC-QS-03 | structural | When the skill finishes, every QS id present before the run shall still be present (as a scenario or a tombstone), and every new QS id shall be greater than every id present before. |
| AC-QS-04 | structural | When the skill finishes, the Target and Floor of every goal in 1.2 shall be unchanged. |
| AC-QS-05 | structural | When the skill finishes, it shall have changed no file other than the chapter 10 page, pages it named in the Change summary as destinations of moved procedures, with the Diagram bridge on `diagrams/quality-tree.svg`, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`. |
| AC-QS-06 | structural | When the skill writes chapter 10, it shall be in the strict chapter 10 form (no CR-SET-06 for chapter 10), in the unit's `format` and with its existing headings kept. |
| AC-QS-07 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-QS-08 | judged | **Titles carry the requirement.** Rubric: each title states the requirement with its number, in at most 25 words; the number is the Target, not the Floor, in the Target's unit. Pass: "QS-02 Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`" with Target `≤ 200 ms`. Fail: "QS-02 Pumps stop in time", or "… within 500 ms …" with Target `≤ 200 ms`. |
| AC-QS-09 | judged | **Measures can be disproved.** Rubric: each Measure names what is measured, the unit, the statistic and the sample; the Environment names the load, data volume or user count the number applies to; no scenario states only the unwanted outcome (anti-scenario). Pass: "worst case over 50 stops per Pod, in ms", Environment "four Pods each running a pour". Fail: "measure the stop time on the rig", or "a Pod loses its link and the Station cannot respond". |
| AC-QS-10 | judged | **Grounded proposals.** Rubric: proposed numbers are concrete and cite repository evidence where it exists. Pass: "Floor ≤ 500 ms (the Station's reply timeout, from `protocol.adoc`)". Fail: "What Target do you want?" |
| AC-QS-11 | judged | **Numbers where none were.** Rubric: on the cocktail-maker Fixture, scenarios with `Value: none` receive proposed Targets and Floors; `open` remains only where a named external decision is pending. Pass: QS-01 `proposed` with ≤ 100 ms / ≤ 500 ms. Fail: 30 scenarios left `open`. |
| AC-QS-12 | judged | **Late goal becomes a scenario.** Rubric: in a late unit, a planted "new goal" from the Persona ends as a scenario under an existing goal after the challenge round. Pass: the Fit item proposes the parent goal and the scenario is written there. Fail: a new further goal created without a challenge. |
| AC-QS-13 | judged | **Procedure kept.** Rubric: procedure text removed from a Measure has a named destination linked through `See`. Pass: "moved to `test-procedures.adoc#stop-test`, linked from See". Fail: the procedure deleted. |
| AC-QS-14 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-QS-15 | judged | **Refines one scenario at a time.** Rubric: the stages of each scenario (Scenario, Measure, Target and Floor) come one per message, and the scenario is written before the next; coverage and fitness functions come in a closing pass per goal. Pass: the "QS-02 At rest · Measure" stage of worked example A. Fail: one numbered round with all scenarios of a goal. |
| AC-QS-16 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every field carries a fact about this scenario; the Measure holds no procedure and no sentence that repeats another field. Pass: "Time from the charge failure to the slot showing free; worst case over 20 failed charges." Fail: "The system shall respond appropriately in a timely manner." |
| AC-QS-17 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer is challenged once with a concrete proposal; without a fact, the number stays `proposed` or `open` with what it waits on, and any other field becomes an Open point. Pass: "'Released quickly' needs a number. I propose: the slot is free again within 30 s of a failed charge." Fail: "The slot is released quickly" written as the Response. |
| AC-QS-18 | judged | **Waits for a system goal** (ADR 0022). Rubric: in a Subsystem documentation whose System documentation has no goal for a concern, the skill writes no subsystem goal, hands the concern to `arc42-quality-goals` on the System documentation, and leaves the scenario's intent as an Open point. Pass: "Open point: refunds within 2 min, waiting on a system quality goal for refund speed." Fail: a QG id written into the subsystem, or the scenario under an unrelated system goal. |
| AC-QS-19 | structural | When the skill finishes in a unit whose style is not decided (CR-STY-16 or CR-STY-33 reported), 10.1 shall be unchanged and the hand-off shall hold one item for `arc42-setup` Revise that quotes `tree`'s usage-error message, which names that rule (step 8; ADR 0029). |
