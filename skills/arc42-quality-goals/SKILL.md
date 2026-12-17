---
name: arc42-quality-goals
description: Find, rank and sharpen the three to five quality goals of an arc42 documentation unit (chapter 1.2), by interview and repository evidence; also re-ranks goals and challenges a new goal in a unit that already has ADRs. For measurable quality scenarios in chapter 10, use arc42-quality-scenarios instead.
---

# arc42-quality-goals

Finds and maintains the three to five strictly ranked **Quality goals** of a Documentation unit in 1.2: each with Statement, Why, Serves, Q42 tags, a Headline measure and a Floor, and every pair of goals settled with a Winner and a **Guarantee**.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, stay in your chapters, never delete a tombstone) bind every step here.

**Files this skill may touch:** the page holding 1.2, and `arc42.yml` when the detection procedure ran. One narrow exception, only after a promotion: the promoted goal's further-goal fields and heading suffix in chapter 10, the quality tree in 10.1 and, with the Diagram bridge on, `diagrams/quality-tree.svg` (section "Goal lifecycle"). 1.3, chapter 2, chapter 9 and the rest of chapter 10 are read, never written; what belongs there goes into the hand-off list.

Every question comes as `skill-behaviour.md` "Propose, then ask" and "Refine one Entry at a time" say: one stage per message, with your own **proposal** (a drafted sentence, a number, a winner), for example "Goal 3 of 5 · QG-03 · Headline measure: *an event of up to 6 h without a restart by the Operator.* Is 6 h right, or what is the worst you would still accept?"

## 0. Orient, without questions

1. Find the unit, read its Setup record, or run the detection procedure (`skill-behaviour.md`).
2. Through the chapter map, read 1.4, 1.1, 1.3, chapter 2, 1.2, chapter 10 and chapter 9. 1.1's Functions and Success are ground for candidates; chapter 2's constraints settle or narrow some of them. In a Subsystem documentation, also read the System documentation's 1.2 (reached as `skill-behaviour.md` says).
3. Read 1.1 for the Why gate of step 5 first: when it stops the run, start no sweep. Otherwise start the background repository-evidence sweep: follow `references/companion/evidence-sweep.md`. Continue while it runs.
4. Note the facts every later step needs:
   - **Goals present:** ranked goals in 1.2 (id, rank, fields), further goals in chapter 10, withdrawn goals, and from them the **next free id** (`skill-behaviour.md`).
   - **Stakeholders:** the ids of 1.3, and the **Major stakeholders** (Approval relevance `High`, else the Major stakeholders line of 1.3). When 1.3 is missing or has no ids, you will use **temporary ids** (step 1).
   - **Late unit:** whether the unit is late, as `references/companion/challenge-round.md` defines it. Then every new or promoted ranked goal passes the **challenge round** (section "Challenge round").
   - **ADRs and their Winning goal**, for Re-rank and Replay.
   - **Effective ADR template**, for draft ADRs: `references/companion/adr-templates.md` section 1.
5. Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop. Then run "Resume first" for 1.2: an `open` Headline measure or Floor is an Open point too.
6. Choose the mode (next section). It is detected, never asked.
7. Load the glossary as `skill-behaviour.md` "Load the glossary" says.

**Done when** the Why is found, the Open points of 1.2 were offered (or none exist), the mode is chosen, the next free id is known, the late flag is set, the sweep is started (or its fallback is planned), and the glossary is loaded (or its fallback is planned).

## Choose the mode

| Found | Mode | Go to |
|---|---|---|
| `mode: subsystem` | **Subsystem** | section "Subsystem" |
| the user asks to change the order, to add a ranked goal to a non-empty 1.2, or to promote a further goal | **Re-rank** | section "Re-rank" |
| 1.2 holds goals | **Sharpen** | section "Sharpen" |
| 1.2 is Not yet written or holds no goal | **Create** | section "Create" |

Check the rows top-down; the first match wins. Tell the user the mode in one line, with what you found: "1.2 holds five goals and chapter 9 two ADRs: I will sharpen them; new goals go through a challenge round."

## Create

Run steps 1–7 in order.

### 1. Stakeholders

When 1.3 is missing or has no ids, propose **temporary ids** for this session (kebab-case role names, from 1.3's rows or the repository), say they are temporary, and that they go to `arc42-stakeholders` in the hand-off. Ask in the same round which of them are Major stakeholders, with your proposal.

**Done when** every goal can cite a stakeholder id, and the Major stakeholders are known.

### 2. Candidates

Build one table from three sources: the stakeholder Concerns of 1.3, the role hints in `references/arc42/en/q42-dimensions.md`, and the evidence sweep's findings.

| # | Candidate | From | Q42 | Example to react to |
|---|---|---|---|---|
| 1 | Responsiveness | `end-user` "search feels instant"; from: `nginx.conf` timeout 3 s | `#efficient` `#usable` | First search result within 500 ms at peak load |
| 2 | Availability | `ops-team` "no night calls"; from: `k8s/` 2 replicas | `#reliable` | Down at most 4 h per year outside the Sunday window |

Every row has a source and a concrete example the user can accept or correct. Propose Q42 tags as section "Q42 tags" says.

**Done when** the table holds every Concern-backed and evidence-backed candidate, each with source, tag and example.

### 3. Pick three to five

Ask: "Which three would you keep if you could guarantee only three?", with your proposal of three to five rows, and which one matters most. Refinement starts with that goal, so later goals rarely push earlier ones down.

- **Project goal** (a deadline, a budget, a staffing target): name it as a project goal, not a quality, and hand it to `arc42-constraints` with its source. Nothing about it is written.
- **Settled by a constraint:** a candidate that a constraint of chapter 2 already settles is dropped, citing the `CON-` id; one that a constraint narrows is proposed within it.
- **Success of 1.1** is never picked as a goal; the qualities it depends on may be.
- Candidates kept but not picked go to the hand-off as further goals for `arc42-quality-scenarios`.

**Done when** three to five goals are picked, the most important one is named, and no picked goal is a project goal.

### 4. Refine, rank and write one goal at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`. The **Refinement order** of a goal, one stage per message:

1. **Challenge round**, in a late unit only (section "Challenge round"). Question: "Does <goal> earn a goal of its own this late?"
2. **Statement**: a product quality, falsifiable, with its scope. Question: "What does <goal> mean for this system?"
3. **Why.** Question: "Why does <goal> matter here?"
4. **Not this goal**, optional. Propose it only when a reader could plausibly count something else under the goal: a neighbouring concern, a constraint or another goal, linked where it lives (its `CON-` or `QG-` anchor). Example: "Safety here is the guest's hands near moving parts, not food safety of the ingredients?" When no such misreading is likely, skip the stage; when the user skips it, leave the line out. It is never an Open point: a missing scoping line records no fact the system lacks. Question: "What could a reader wrongly count under <goal>?"
5. **Serves**: the stakeholders it serves, each linked to its `sh-<id>` with the role name as link text (`references/goals-form.md`). A goal nobody asks for is written only with one: ask with your guess, and add that role as a temporary id. Question: "Who would complain first if <goal> were missed?"
6. **Q42 tags**, as section "Q42 tags" says. Question: "Which Q42 qualities does <goal> belong to?"
7. **Headline measure, Target and Floor**, taken from the example the user reacted to or from confirmed evidence. A Floor is a value a measurement can breach (`≤ 500 ms`, `≥ 4 h`), in the measure's unit. When the user has no number, or the goal is still vague, write `open` and hand it off. Question: "How do we measure <goal>, and what is good enough?"
8. **One pair stage per goal already written**: a concrete **trade-off** where the two goals pull apart, your proposed **Winner**, and your proposed **Guarantee** for the loser, as a checkable promise. Question: "When <goal> and <other goal> pull apart, which one wins?"

   > **When Reliability and Safety pull apart, which one wins?**
   > Goal 3 of 5 · step 8 of 9: vs QG-01 Safety, then vs QG-02 Hygiene · Introduction and Goals › Quality Goals › new — [docs/01-introduction-and-goals.md:52](/work/cocktail/docs/01-introduction-and-goals.md#L52)
   >
   > ➡️ A Pod reports a doubtful temperature in the middle of an event. Winner QG-01 Safety: the Pod goes offline. Guarantee for QG-03 Reliability: the other Pods keep serving.
   >
   > Source: You said: "a Pod that might scald a guest stays off, even on a full night".
   >
   > **Yes**, or name the winner and what the loser keeps.

   - "Both are equally important": restate the trade-off as one concrete moment ("the Pod faults during a pour: stop, or finish the drink?"), propose a winner, and ask again until the pair has a Winner and a Guarantee.
   - A **cycle** (the new goal beats rank 1 but loses to rank 3): show it at once, propose which pair to flip, and ask again before the goal is written.

The pair stages place the goal in the ranking. Ranks are strict: two goals never share a rank. After the last stage, run section "Write and verify" for this goal at its rank; every written state of 1.2 passes CR-QG-03. Then start the next goal.

**Generic answers.** A Statement such as "secure, of course", a Why such as "quality matters to our users" or "security is important to protect the system and its data", or a Headline measure such as "fast" or "easy to use" fits any system or restates the Q42 definition of its tag. Challenge it once, as `skill-behaviour.md` says, with a concrete version from the example the user reacted to or the evidence: "'Fast' needs a number. I propose: first search result p95 at peak ≤ 500 ms. Is that it?" When the user still has no fact, the Headline measure and Floor stay `open`, a Why becomes an Open point (`skill-behaviour.md`, Open point), and a generic Not-this-goal line is left out. A Statement still generic after that one challenge is not written as a goal, because the pair stages that set its rank need a Statement to trade off. Write instead one Open point line in 1.2 under the overview, naming the concern and the role who raised it: "Open point: availability matters to the Operator, but no statement specific to this system yet." Hand nothing on as a further goal; a generic Statement in chapter 10 would only move the Boilerplate there.

**Done when** every picked goal has Statement, Why (or an Open point), Q42, Serves, and a Headline measure and Floor (each a number or `open`), every pair has a Winner and a Guarantee, the winners give one strict order without a cycle, and each goal was written on its own.

### 5. Closing pass

One numbered round over all goals:

- For each Major stakeholder that no goal serves, propose either a goal it should be added to (Serves) or a one-line reason ("hobby project, the developer is the only maintainer").
- Goals that overlap or drifted apart while refining: propose a merge, split or reopening.

**Done when** every Major stakeholder is in a Serves field or has a reason line, every item is answered, and its change written. Then print the hand-off list.

### 6. Write and verify

Run section "Write and verify".

## Sharpen

1.2 already holds goals. Every QG id present stays present: you rewrite, never renumber.

1. **Findings table.** Through the run command, run `check --offline --unit <unit> --owner arc42-quality-goals` and take its CR-QG and CR-BP findings, as printed. Add your own judgement per goal, and run the eight questions of `references/companion/no-boilerplate.md` on every Statement, Why and Not-this-goal line, quoting each sentence you flag. One row per finding: goal, anti-pattern, proposal.

   | Anti-pattern | Looks like | Proposal |
   |---|---|---|
   | no-stakeholder | empty or missing Serves | the ids who would complain first |
   | tag-misuse | a tag no claim of the Statement backs (`#secure` because of one PIN scenario) | drop it, keep it on the scenario |
   | hidden-decomposition | one goal hides another goal's reaction ("a failing Pod stops every Pod" inside Reliability) | move the clause to the goal it serves |
   | unmeasurable | no Headline measure, or a Floor no measurement can breach ("fast enough") | a measure, Target and Floor to react to |
   | project-goal | a deadline or budget as a goal | goal withdrawn, handed to `arc42-constraints` |
   | unranked | no ranks, shared ranks, a pair without Winner or Guarantee | ranks from the pair stages |
   | too-many | more than five ranked goals | which to demote to a further goal |
   | boilerplate | a line that restates the tag's Q42 definition or fits any system ("Security is important to protect the system and its data") | the fact about this system it stands for, or an Open point |

2. **Refine one goal at a time.** Starting with the goal the user names most important, run Create step 4 for each goal a finding touches, quoting its current fields on every stage, with a proposed rewrite where a finding sits. An existing Not-this-goal line is refined at its stage like the others; one that names no likely misreading is proposed for removal. Pair stages cover only the pairs without a recorded row and the pairs a changed goal is in. Goals not refined yet stay as found; their findings are expected until their turn. End with the closing pass of Create step 5. A new goal takes the next free id; in a late unit it passes the challenge round first.
3. A goal the user drops is **withdrawn** (section "Goal lifecycle"); a project goal also goes to `arc42-constraints` in the hand-off.
4. When 1.2 is not in the strict form, the first write only restructures it, with no wording changed: Write and verify.

**Done when** every finding is fixed or answered by the user, every goal meets the Create done-conditions, and every id present before is present after.

## Re-rank

The rules paragraph above the goals of 1.2 (`references/goals-form.md` section 1) says the ranking changes only in a dedicated re-rank session. This mode is that session: it changes the ranking only as the user asks.

1. Name the change: a new order, an added goal, a promoted further goal, a demoted goal. A new or promoted goal in a late unit passes the challenge round first.
2. Reopen only the pairs the change touches: every pair of a new or promoted goal, and every pair whose Winner the new order flips. Ask them as pair stages, one per message (Create step 4, stage 8).
3. List the ADRs whose *Winning goal* names an affected goal, for the user to review; they go to the hand-off.
4. More than five ranked goals after the change (a sixth added or promoted): propose one to demote, in this session (CR-QG-04).
5. Write and verify.

**Done when** every touched pair has a Winner and a Guarantee consistent with the new order, and the affected ADRs are listed.

## Challenge round

For a late unit: every new ranked goal and every promotion, in any mode, goes through the round of `references/companion/challenge-round.md` before it is written. Outcome:

- **Fits:** nothing is written to 1.2; the drafted scenario with its parent goal goes to the hand-off for `arc42-quality-scenarios`.
- **Constraint:** nothing is written; the goal goes to `arc42-constraints` in the hand-off, with its source.
- **Empty Replay:** offered as a further goal in the hand-off.
- **Passes:** written as a ranked goal with the next free id, and paired against every goal (Re-rank). The draft ADR takes the form of `references/goals-form.md` section 5.

**Done when** each challenged goal has one of the four outcomes, agreed by the user.

## Subsystem

ADR 0002: a subsystem has no goals of its own.

1. Show the System documentation's ranked and further goals.
2. One round: propose the ids this subsystem helps meet, each with a one-line "how" drawn from the subsystem's code or chapters.
3. Write only the subsystem's 1.2 in the Subsystem form (`references/goals-form.md` section 4): no rank, pair, measure or goal block. A quality this subsystem needs that no system goal covers goes to the hand-off for the System documentation.
4. Write and verify.

**Done when** every listed id is defined in the System documentation and has a "how".

## Q42 tags

A Q42 tag names a claim the goal's Statement makes. Propose one tag per real claim, from `references/arc42/en/q42-dimensions.md`.

- For a finer tag, list the characteristics of a dimension: `q42 --dimension <tag>` through the run command (tab-separated: tag, kind, name, dimensions, URL).
- Check every tag before you write it: `q42 --resolve <tag>`. Exit 0 prints the canonical tag; write that one. Exit 1 means unknown: propose a known tag instead, or an own tag the unit's chapter 12 Q42 tags table already maps.
- When no form of the run command works, propose dimension tags only and say that characteristics were not checked.

## Goal lifecycle

- **Demoted:** leaves 1.2 (overview, pairs, block); keeps its id; handed to `arc42-quality-scenarios` as a further goal for chapter 10, with Statement, Serves and Q42.
- **Promoted:** a further goal of chapter 10 joins 1.2 with its id; its Statement, Serves and Q42 move into its block. The same write moves it out of chapter 10, so the goal never stands in both (CR-QG-02):
  1. On the chapter 10 page, remove the goal's further-goal fields (the Statement / Serves / Q42 table and its `qg-nn` anchor, which now sits in 1.2) and the heading's further-goal suffix. The section stays as it is otherwise: its `scenarios-qg-nn` anchor, heading, scenarios and Fitness functions are `arc42-quality-scenarios`' work, which adds the rank line later.
  2. When the quality tree of 10.1 lists the goal, write 1.2 and chapter 10, then run `tree <unit-folder> --write` through the run command, and with the Diagram bridge on, `d2 <chapter 10 page>` after it, which renders `diagrams/quality-tree.svg`. The regenerated tree and the SVG are files of the same write, in its one Write review.
  3. When the run command fails there, the tree stays stale: hand it to `arc42-quality-scenarios` (CR-QS-06).
  4. When `tree` stops because the unit's style is not decided (its message starts `the diagram style is not decided:` and names CR-STY-16 or CR-STY-33), the write holds the chapter 10 removal alone and 10.1 stays as it is. Add one hand-off item: "`arc42-setup`: Revise, <message>", quoting `tree`'s message. Once the style is recorded, CR-QS-06 hands the stale tree to `arc42-quality-scenarios`.
- **Withdrawn:** leaves the overview, pairs and blocks and becomes a tombstone line under Withdrawn goals, keeping its anchor (`references/goals-form.md` section 3). Its scenarios go to `arc42-quality-scenarios` to be withdrawn or re-pointed.
- **Moved goals** (demoted, promoted) change page: update the links inside this unit's 1.2; list links from chapters or units you cannot write in the hand-off.
- **1.2 owns** the Target and Floor of each Headline measure. A number change that chapter 10 must repeat goes to the hand-off.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the strict form of `references/goals-form.md`, for each change to 1.2: one goal at its rank with its pair rows, the restructure, or a closing-pass change. Your own parts:

- **Draft:** keep the existing 1.2 heading and anchor; the first write also removes chapter 1's marker when present.
- **Review:** every Statement, Why and Not-this-goal line carries a fact about this system that a 1.3 reader needs.
- **Write review:** after a promotion, the write holds the chapter 10 page too (section "Goal lifecycle"), and the check adds `--owner arc42-quality-scenarios`.
- **Check:** a CR-QG-05 owned by `arc42-quality-goals` is a likely typo: correct the Serves id to the one it names. Expected until the closing pass: CR-QG-11 while fewer than three goals are written, CR-QG-06 for Major stakeholders no goal serves yet. Expected until the hand-off is done: CR-QG-05 owned by `arc42-stakeholders`, broken-link findings for temporary ids, and CR-LNK-01 for links to a moved goal from pages you cannot write.

**Done when**, per write, besides the shared conditions: the check shows only the expected findings above.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-setup`: "Revise, <message>", quoting `tree`'s message, when a promotion left the tree because the unit's style is not decided (section "Goal lifecycle").
- `arc42-stakeholders`: the temporary ids with their roles, and the Major-stakeholder answers given in this session.
- `arc42-constraints`: project goals and fixed restrictions named in the interview, each with its source.
- `arc42-quality-goals` in the System documentation: qualities this subsystem needs that no system goal covers, when run in a Subsystem documentation.
- `arc42-quality-scenarios`: open Headline measures and Floors; numbers from the interview with their Floors ("QG-03: event length, Target 5 h, Floor 4 h"); demoted goals and candidates kept as further goals; promoted goals, for their rank line, Headline scenario and the scenario work of a ranked goal; a quality tree left stale because the run command failed after a promotion; withdrawn goals whose scenarios need withdrawing or re-pointing; goals that failed Fit, each with its drafted scenario and parent goal.
- `arc42-decisions`: ADRs to review after a Re-rank or a late goal; draft ADRs, printed in full as `references/goals-form.md` section 5 says.
- Links to moved goals from pages this skill cannot write, under the owner of each page.
