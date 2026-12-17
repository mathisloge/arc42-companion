---
name: arc42-quality-scenarios
description: Write and sharpen measurable quality scenarios, fitness functions and the quality tree of an arc42 document (chapter 10). Use for scenarios that make quality goals testable; for finding and ranking the goals in chapter 1.2, use arc42-quality-goals instead.
---

# arc42-quality-scenarios

Makes every quality goal measurable: SEI six-part Quality scenarios with concrete numbers, Fitness functions with failure paths, Further quality goals where needed, and the regenerated quality tree. All of chapter 10.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, never delete a tombstone) bind every step here. The chapter 10 form, both formats: `references/chapter-10-form.md`.

**Rules that hold in every step:**

- **Files this skill may touch:** the chapter 10 page; pages named in the write as destinations of moved procedures; with the Diagram bridge on, `diagrams/quality-tree.svg`; `arc42.yml` when detection ran. 1.2, 1.3 and chapter 9 are read, never written: what they need goes into the hand-off.
- **Promoted goals** come from the goals skill's hand-off already moved: `arc42-quality-goals` removed the further-goal block from chapter 10 and regenerated the tree. Treat the goal as ranked: give it its Headline scenario and the rest of a ranked goal's scenarios.
- **Every number is proposed.** Each scenario gets a concrete Measure sample, Target and Floor from you, grounded in repository evidence where it exists ("Floor ≤ 500 ms (the Station's reply timeout, from `protocol.adoc`)"), else in the typical value for this kind of system, said as such. The user confirms or corrects; you never ask "What Target do you want?".
- **States:** a number the user confirms or corrects is agreed; one they only let pass (no answer to that item, "go on") is proposed. A scenario's State is `agreed` only when the user confirmed every number of it (its Target and, when present, its Floor and Measure sample); one let-pass number keeps it `proposed`, because a Floor nobody agreed to would block a release through its fitness function. `open: <what it waits on>` only when a number waits on a named external decision (an open contract item, an ADR, a supplier datasheet).
- **Every QS id present before the run is still there afterwards**, as a scenario or a tombstone. A new QS or QG id is the next free id (`skill-behaviour.md`).
- **1.2 owns the Headline numbers.** A Headline scenario copies its Target and Floor from 1.2 and keeps them; a change the user wants goes to `arc42-quality-goals` in the hand-off.
- Labels by key (`label:scenario.measure`), resolved as `skill-behaviour.md` says.

## Choose the mode

Run step 0, then pick the mode:

| Found | Mode | Steps |
|---|---|---|
| the unit has `mode: subsystem` | **Subsystem** | 0, 1 when chapter 10 holds scenarios, 2, 3, 5, 7, 8 under the Subsystem rules below |
| chapter 10 (10.2) is Not yet written or holds no scenario | **Create** | 0, 2–8 |
| chapter 10 holds scenarios | **Sharpen** | 0–8 |

When 1.2 is Not yet written (System or Single-repo documentation), there are no goals to make measurable: say so, change nothing, and hand off to `arc42-quality-goals`.

When the unit records chapter 10 or 10.2 `absent`, write nothing into chapter 10 (`skill-behaviour.md`, Nothing into an `absent` chapter): run Create for the scenarios the user wants, then put each settled scenario, by title, into the hand-off under "`arc42-setup`: Revise, scaffold 10.2" (chapter 10 `absent`: "…, scaffold chapter 10"), and skip step 8.

## 0. Orient, without questions

1. Find and read the unit as `skill-behaviour.md` says (Setup record, or the detection procedure). Read 1.4 first.
2. **Start the repository-evidence sweep** in the background now, unless 1.1 holds no Why (the Why gate of step 5 then stops the run), so its numbers are back by step 2: follow `references/companion/evidence-sweep.md`. Its timeouts, limits, CI durations and test-rig settings are what you propose Targets, Floors and samples from.
3. Read 1.2: every ranked goal with rank, name, Headline measure (its Target is the text after the last `: ` of the overview cell), Floor (the goal block), Serves, Q42; the pairwise table with each Guarantee; withdrawn goals.
4. Read 1.3 (roles for Sources), chapter 9 (whether the unit is **late**, as `references/companion/challenge-round.md` defines it), chapter 10, and the hand-off list from `arc42-quality-goals` when the conversation holds one.
5. Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop. Then run "Resume first" for chapter 10: a scenario State `open: …` is an Open point too.
6. Load the glossary as `skill-behaviour.md` "Load the glossary" says.

**Done when** the Why is found, the Open points of chapter 10 were offered (or none exist), the mode is chosen; you hold every goal (ranked with rank, Headline Target and Floor; further with Serves and Q42), every Guarantee that names a number, every QS id present (tombstones included), the highest QS and QG ids, and whether the unit is late; the sweep is running; and the glossary is loaded (or its fallback is planned).

## 1. Findings (Sharpen)

Check every scenario, goal and fitness function row against every kind, then show one table grouped by kind, each row with its count and ids:

| Kind | Means |
|---|---|
| no-target | no Target, and not `open` with a named decision |
| open-sample | the Measure names no sample size or period |
| procedure-in-measure | the Measure holds test procedure beyond what, unit, statistic and sample |
| vague-title | the title is not a requirement sentence with its number, or runs past 25 words |
| title-mismatch | the title's number differs from the Target, or is the Floor (CR-QS-10) |
| anti-scenario | the scenario states the unwanted outcome ("a Pod loses its link and the Station cannot respond") instead of a response it can measure; propose it as a change scenario, or negate the response ("the Station reports the lost Pod within 2 s") |
| no-scope | the Environment names no load, data volume or user count, though the number depends on one |
| no-failure-path | a fitness function row has no failure path, or a scenario is in no row |
| kind-coverage | a goal has no change or no failure scenario |
| guarantee-unmeasured | a Guarantee names a number no scenario of the losing goal measures |
| headline-mismatch | the Headline scenario's Target or Floor differs from 1.2 |
| hand-off | an item from the goals skill's hand-off list |
| boilerplate | a field that fits any system or repeats another field ("The system shall respond appropriately in a timely manner"), found with the eight questions of `references/companion/no-boilerplate.md`; quote it |

Example: "no-target 32 · open-sample 29 · procedure-in-measure 18 · vague-title 2 · no-failure-path all goals · kind-coverage QG-01…QG-05 · hand-off QG-03".

In a Subsystem documentation, skip headline-mismatch and the hand-off kind: a subsystem has no Headline scenario and no further goal.

Chapter 10 in another form (other field names, a `Value: none` column, states such as Provisional) is read as scenarios all the same; its content is rewritten into the strict form in steps 2–7.

**Done when** every scenario and goal was checked against every kind, and each finding sits in the table or is handled as a hand-off item in step 2.

## 2. Refine and write one scenario at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`. Goals in rank order, then further goals by id; within a goal, its scenarios by id, then new ones. The **Refinement order** of a scenario, one stage per message:

1. **Scenario:** the title, the six parts and the Kind, drafted as one proposal. Question: "Which situation tests <goal>, and how does the system respond?"
2. **Measure:** what is measured, the unit, the statistic and the sample. Question: "How do we measure <scenario>?"
3. **Target and Floor**, with the State and the Q42 tags. Question: "Which value must <scenario> reach, and which never miss?"

> **How do we measure "At rest"?**
> Scenario 2 of 34 · step 2 of 3: Measure, then Target and Floor · Quality Requirements › Safety › QS-02 At rest — [docs/10-quality-requirements.md:41](/work/cocktail/docs/10-quality-requirements.md#L41)
>
> Now: "After the stop command the pumps are at rest in time; N is open."
>
> ➡️ Time from the stop command to the last pump step, in ms; worst case over 50 stops per Pod; "last step" = no further step for 50 ms.
>
> Source: the stop test logs a timestamp per pump step, [firmware/test/stop_test.c:88-97](/work/cocktail/firmware/test/stop_test.c#L88).
>
> **Yes**, or name what you measure instead.

After the last stage, run step 8 for this scenario, then start the next. After a goal's last scenario, run its **closing pass**: one numbered round with its coverage (step 3) and its fitness functions (step 7), then step 8 for what changed.

What to propose on each stage:

- **Title:** the requirement sentence with its number, at most 25 words. The number is the Target, never the Floor, written in the Target's unit (`≤ 1 s` → "within 1 s", not "within 1000 ms"). Two shapes cover nearly every scenario:
  - usage and failure: "<who or what> <response> within <Target> of <stimulus>" ("Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`");
  - change: "<change> is done in at most <Target>" ("A new payment provider is integrated in at most 5 person-days").
  When the Target changes, the title changes with it.
- **Six parts:** Source (the role in prose), Stimulus, Environment, Artifact, Response, Measure. Each states a response the system can show; a scenario that only names the unwanted outcome is an anti-scenario.
- **Environment:** the operating state, and the load, data volume or user count the number applies to ("normal operation, real hardware, four Pods each running a pour").
- **Measure:** what is measured, the unit, the statistic and the sample, in one or two sentences ("time from the frame to the last pump step, in ms; worst case over 50 stops per Pod"). The sample is a number or a period you propose, never a placeholder such as "N runs". A second sentence may give the evidence for the numbers, never a fact another field (Artifact, Response, See) already says.
- **Target and Floor**, each with its evidence in your proposal; the cells hold operator, value and unit only (`≤ 200 ms`), and the evidence goes into the Measure's second sentence or into See. Q42 tags (first tag places it in the tree; check a tag with the run command's `q42 --resolve <tag>`); Kind.

**Generic answers.** A Response such as "the system handles it gracefully" or "the slot gets released quickly", an Environment such as "normal conditions" or a Source such as "a user" fits any system. Challenge it once, as `skill-behaviour.md` says, naming what is missing (what the system does, under which load, triggered by whom) with a concrete proposal: "'Released quickly' needs a number. I propose: the slot is free again within 30 s of a failed charge." A number without a fact is never invented: it stays `proposed` from the evidence, or `open` with what it waits on. Any other field the user still cannot answer becomes an Open point in its place (`skill-behaviour.md`, Open point).

**Create:** per ranked goal, one Headline scenario from 1.2's Headline measure, Target and Floor, plus one change and one failure scenario; for each item of the goals skill's hand-off, the scenario or further goal it asks for.

**Sharpen:** every finding of step 1 sits on the stage of its scenario, with the current text quoted. Scenarios not refined yet stay as found; their findings are expected until their turn. A scenario `open` without a named external decision gets proposed numbers. A Target or Floor cell holding a reason or source ("≤ 500 ms (the Station's reply timeout)") is cut to operator, value and unit, and the reason moves to the Measure's second sentence or to See; on a Headline scenario it otherwise differs from 1.2 (CR-QS-03).

**Done when** every scenario passed its stages and was written on its own (or was let pass), every goal had its closing pass, and every non-withdrawn scenario has a Target, or is `open` naming what it waits on.

## 3. Coverage

- Every ranked and further goal has at least one non-withdrawn scenario. This is a hard rule: propose one for every goal without.
- A goal without a change or without a failure scenario is a kind-coverage finding: propose the scenario; the user may dismiss it with a one-line reason. The reason goes into the hand-off only: v1 keeps no record of it, so a later Sharpen raises the finding again.
- For each pairwise Guarantee that names a number: when no scenario of the goal that lost the pair measures it, raise guarantee-unmeasured and propose that scenario, Target equal to the Guarantee's number.

**Done when** every goal has a non-withdrawn scenario, and every coverage gap was proposed and answered or dismissed with a reason.

## 4. Headline

Each ranked goal marks exactly one scenario `Headline: yes`. Its Measure matches the Headline measure of 1.2; its Target and Floor are copied from 1.2 unchanged. A headline-mismatch is fixed by copying from 1.2; when the user wants another number, keep 1.2's and put the wanted number into the hand-off for `arc42-quality-goals`.

**Done when** every ranked goal has exactly one Headline scenario whose Target and Floor equal 1.2.

## 5. Procedure out

Cut a long Measure to what is measured, the unit, the statistic and the sample. The procedure text you cut moves to a destination you propose: an existing test-procedure page or section the repository has, else a new page `test-procedures.<ext>` in the unit folder, one section with its own anchor per procedure. Link it from the scenario's See field ("moved to `test-procedures.adoc#stop-test`, linked from See"). Every moved procedure keeps its text word for word.

**Done when** every Measure is one or two sentences, and every cut procedure has a named destination in the write and a See link.

## 6. Further goals

A further goal comes from the goals skill's hand-off, or from a requirement the user raises that no existing goal covers. It takes the next free QG id, its block (Statement, Serves, Q42) and at least one scenario. A further goal never takes a rank; a new ranked-goal candidate goes to `arc42-quality-goals` in the hand-off.

**In a late unit**, a new further goal first passes the round of `references/companion/challenge-round.md`. **Fits:** write the drafted scenario under the parent goal, and no new goal. **Constraint:** write nothing; the goal goes to `arc42-constraints` in the hand-off. **Empty Replay** or **Passes:** write it as a further goal; when it passes, its replayed ADRs and draft ADR go to the hand-off.

A withdrawn further goal becomes a tombstone (chapter-10-form section 4); in the same change, each of its scenarios is withdrawn or re-pointed to another goal.

**Done when** every further goal created in this run has its id, block and a scenario, and in a late unit passed the challenge round.

## 7. Fitness functions

Each goal section ends with its Fitness functions table (chapter-10-form section 7). Propose the rows in the goal's closing pass: what runs, which scenarios it measures, when it runs, and the failure path for a missed Target and a breached Floor ("Misses Target: issue, release goes on. Breaches Floor: release blocked.").

**Done when** every non-withdrawn scenario sits in at least one row of its goal's table and every row has a failure path.

## 8. Write and regenerate the tree

1. Draft the change to chapter 10 (one scenario, a goal's closing-pass changes, or the restructure of a Sharpen, which changes no wording) in its strict form (`references/chapter-10-form.md`), in the unit's format, keeping the page's existing chapter 10, 10.1 and 10.2 headings and anchors. Withdrawn scenarios stay as tombstones. Remove the `arc42:not-yet-written` markers, their "Not yet written." lines and the help comments of chapter 10, 10.1 and 10.2 that the page now gives content. Review the draft with the eight questions of `references/companion/no-boilerplate.md`: every field carries a fact about this scenario, and the Measure holds no procedure and repeats no other field. Cut or ask before the write.
2. **System documentation:** add or update the subsystem nodes and their text links named in subsystem hand-offs (chapter-10-form section 3).
3. Write the chapter 10 page and every procedure destination page unstaged, run steps 4 and 5 when they are due, and take all of it through one Write review (`skill-behaviour.md`, Write review): the regenerated tree and the bridge SVG are files of the same write.
4. After a goal's closing pass and at the end, through the run command (`references/companion/run-command.md`), run `tree <unit-folder> --write`; CR-QS-06, and CR-BP-03 on a 10.1 that holds no tree yet, are expected in between. When step 2 had to add subsystem nodes to a 10.1 that held no block yet, add them now and run `tree --write` again. Not in a Subsystem documentation, and not while the unit records 10.1 `absent` (`skill-behaviour.md`, Nothing into an `absent` chapter): then hand off "`arc42-setup`: Revise, scaffold 10.1 for the quality tree".
   **While the unit's style is not decided** (CR-STY-16, CR-STY-33), `tree` stops with a usage error that starts `the diagram style is not decided:` and names the rule and `arc42-setup`. Then leave 10.1 as it is, write no tree of your own, and add one hand-off item: "`arc42-setup`: Revise, <message>", quoting `tree`'s message. CR-QS-06 decides nothing meanwhile and reports the stale tree to this skill once the style is recorded, so no second item is needed.
5. **Diagram bridge on:** wrap the 10.1 block in the bridge markers with id `quality-tree` the first time (chapter-10-form section 3), then run `d2 <chapter 10 page>` and fix every validate error.
6. Check by owner, as "Write and verify" in `skill-behaviour.md` says: fix in chapter 10 each finding of this unit whose `owner` is `arc42-quality-scenarios` (CR-QS-10: rewrite the title with the Target's number and unit) and run the check again. CR-QS-08 and CR-QS-09 report `open` scenarios: they go into the hand-off.
7. When no form of the run command works, follow its fallback: the chapter is written, the tree was not regenerated and nothing was checked; say so and give the install line.

**Done when** every ranked and further goal has at least one non-withdrawn scenario; every scenario is well-formed (CR-QS-01) and its title carries its Target (CR-QS-10); every ranked goal has one Headline scenario equal to 1.2; every scenario sits in a fitness function row with a failure path; the tree is regenerated, or, while the unit's style is not decided, the hand-off holds step 4's `arc42-setup` item; each write went through its Write review; the hand-off list is printed.

## Subsystem

The unit has `mode: subsystem`; it defines no goals (ADR 0002).

- Read the system goals in the System documentation, reached as `skill-behaviour.md` says. When it cannot be reached, use the goal ids and names of the subsystem's 1.2 and say the ranks could not be read.
- Write scenarios only under the goal ids the subsystem's 1.2 lists, with local QS ids and a Goal field linking up to the system goal. No 10.1, no further goal, no Headline (chapter-10-form section 8).
- A requirement under a goal the subsystem's 1.2 does not list goes into the hand-off for `arc42-quality-goals` in this subsystem (to list the goal), never into chapter 10.
- **No system goal yet** (ADR 0022). A concern no system goal covers (the system's 1.2 is Not yet written, or none of its goals is about it) gets no goal here and no scenario under an unrelated goal. Settle its intent in one stage (what must hold, with its number when the user has one), then write it as an Open point under the subsystem's 10.2 heading (chapter-10-form section 8): "Open point: refunds within 2 min, waiting on a system quality goal for refund speed." The concern goes into the hand-off for `arc42-quality-goals` in the System documentation, with the intent quoted, so it can propose a system goal from it. Once the system goal exists and this subsystem's 1.2 lists it, Resume first turns the Open point into the goal's scenario.
- After writing, the hand-off names, per goal, this subsystem's first scenario under a goal and every change of its scenario count: "run `arc42-quality-scenarios` in the System documentation to link `<name>`: n scenarios under QG-nn". This skill never writes the System documentation's repository.

> This is a Subsystem documentation. The system goals are QG-01…QG-06; this subsystem's 1.2 lists QG-01 and QG-06. I write scenarios only under those, with local ids QS-01… and a Goal field linking up. The system's tree has no node for mechanics under QG-01 yet, so the hand-off says: "run `arc42-quality-scenarios` in the System documentation to link mechanics".

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-setup`: "Revise, scaffold 10.2" with the settled scenario titles, when the unit records 10.2 `absent` (chapter 10 `absent`: "Revise, scaffold chapter 10"); "Revise, scaffold 10.1 for the quality tree", when it records 10.1 `absent`; "Revise, <message>", quoting `tree`'s message, while the unit's style is not decided (step 8.4).
- `arc42-constraints`: goals the challenge round found to be constraints, each with its source.
- `arc42-quality-goals`: Headline number changes the user wants; new ranked-goal candidates; goals a subsystem should list.
- `arc42-quality-goals` in the System documentation: each concern no system goal covers yet, with the intent its Open point holds, when run in a Subsystem documentation.
- `arc42-quality-scenarios` in the System documentation: subsystems to link in the tree, with goal and scenario count, when run in a Subsystem documentation.
- `arc42-views`: next by default.
- `arc42-decisions`: replayed ADRs to review, and the draft ADR for a further goal created in a late unit, written as `references/companion/adr-templates.md` section 2 says for draft ADRs.
- `user (chapter 10)`: every `open` scenario and what it waits on; kind-coverage findings dismissed, with their reasons.
- `user`: new pages that received moved procedures.
