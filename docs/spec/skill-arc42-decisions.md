# Skill `arc42-decisions`

Writes and maintains the architecture decisions of a documentation unit in chapter 9, and the solution strategy in chapter 4: one block per **Approach**, each a link from the goals and constraints it serves to where its detail lives. A decision is written only when the architect made it; nothing is invented (ADR 0024).
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour). The forms it writes are in [documentation-structure.md](documentation-structure.md#12-forms).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Modes and steps](#3-modes-and-steps)
4. [Forms](#4-forms)
5. [Ownership and hand-offs](#5-ownership-and-hand-offs)
6. [Owned Check rules](#6-owned-check-rules)
7. [Worked examples](#7-worked-examples)
8. [Acceptance criteria](#8-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job and the words people use for it: architecture decisions, ADRs, design decisions, the solution strategy or fundamental approaches of an arc42 document (chapters 9 and 4), and superseding or rejecting a decision. It names `arc42-concepts` for a rule that many blocks follow.

## 2. Entry model

Two Entry kinds. Chapter 9 comes first; chapter 4 follows the decisions it summarises.

### ADR

**Significance gate**, asked in the candidate round: a decision gets an ADR only when it is hard to reverse, surprising without its context, and the result of a real trade-off. Otherwise the skill proposes one sentence in the block or concept it shapes (handed to `arc42-views` or `arc42-concepts`), or nothing.

**Refinement order**, following the body parts of the unit's effective ADR template ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)); a template without a part skips its stage, and a custom template's parts are stages in the file's order:

| Stage | Asks for | Never | Question |
|---|---|---|---|
| Title | the decision as an imperative phrase that names the problem and the solution | a topic ("Pump stop strategy") | "What did you decide about <topic>?" |
| Context | the forces in tension, as facts; for a deviation ADR in a subsystem, the system item it deviates from (*Deviates from*) | a guessed history | "Which forces pulled against each other in <decision>?" |
| Options | each option that was considered, each rejected one with its reason | a plausible option the architect did not consider | "Which options did you weigh for <decision>, and why not the others?" |
| Decision | "Chosen: X, because …", the *Winning goal* (a QG id) and the Guarantee the losing goal keeps | a Winning goal that is not in 1.2 | "Why did you choose <option>, and which goal pays for it?" |
| Consequences | good and bad, and the follow-on decisions they cause | only the good ones | "What follows from <decision>, good and bad?" |
| Confirmation | the fitness function, or the QS ids it measures | a test that does not exist, written as if it did | "How do we check that <decision> is kept?" |
| Status and Date | `accepted` only when the architect says it was decided, else `proposed`; the Date of the last status change, today's or the one the architect gives; *Work items*, when the follow-up work is tracked | a guessed Date, a ticket's state copied | "Is <decision> decided, and since when?" |

- **Decisions are never invented** (ADR 0024). An option, reason or force the architect cannot supply is an Open point, never filled in. A rejected option whose reason is missing keeps its list item, with the Open point after it: "*Nightly batch export* — Open point: why it was rejected." ([documentation-structure.md](documentation-structure.md#open-point)). Reconstructing an old decision in brownfield needs the architect's confirmation of each field; a commit, PR or file is shown as evidence to confirm, never written as the reason.
- **No losing goal.** When the architect names no ranked goal that pays for the decision, the Decision stage challenges once with a concrete proposal ("Which goal pays? I propose QG-03 Responsiveness, because …"). When none pays, the *Winning goal* row and the Guarantee are left out (CR-QG-12 stays as the reminder), never an Open point: the Decision names its driving force instead (a CON id, a requirement source, a Success line of 1.1), and the significance gate is offered again (ADR, one sentence elsewhere, or nothing), because a significant decision usually trades qualities (arc42 Tip 9).
- **No ranked goal at all.** When 1.2 holds no ranked goal (it is `absent`, Not yet written, Not applicable, or holds no goal block), the challenge "which goal pays" and the second significance gate are skipped: there is no goal to propose. The Decision names the driving force the architect states: a CON id, a requirement source or a Success line of 1.1, or a force in the architect's words. A force that is not a CON id also goes into the hand-off as a candidate, for `arc42-quality-goals` when it is a quality the system must have, for `arc42-constraints` when it is imposed from outside. When the architect states no force, it is an Open point under the Decision part ("Open point: which force drives this choice is not stated."), never invented (ADR 0024).
- **Fields never open.** An unknown *Winning goal*, *Date* or *Work items* is left out, never an Open point ([documentation-structure.md](documentation-structure.md#open-point)). A vague date ("last spring") is asked for once more; without a day, the *Date* row is left out.
- **Supersede, don't edit.** What an `accepted` ADR decided changes only through a new ADR that supersedes it: the chosen option, the *Winning goal*, or a reason that turns out false. The new ADR's body names the old one; the old one gets Status `superseded` and *Superseded by* in the same write, and its body stays. **Settling an Open point** of an `accepted` ADR (a missing Context fact, a Consequence, an option's reason) adds a fact without changing the decision: it is an in-place amendment, written for review and confirmed, and keeps the ADR's Status and Date. This follows the common ADR guidance: amend by adding information, supersede to change it.
- **Work items.** Links to the tracker items of the decision's follow-up work: full URLs, or short references whose prefix the unit's effective `trackers` names. With a tracker connector installed, the skill may look items up read-only to propose links. It never creates or edits a tracker item and never copies an item's state.

### Approach

**Candidate round:** ADRs not yet summarised in chapter 4 whose effect is broad and touches a ranked goal or a constraint, plus the approaches the architect names; picked by "Would a newcomer need this to understand the system?"

| Stage | Asks for | Gate | Question |
|---|---|---|---|
| Approach | the heading: `SA-<n>` and the approach in a few words | — | "Which approach does <ADR> stand for, in a few words?" |
| Serves | the QG ids of 1.2 and CON ids of chapter 2 it serves | only ids that exist; a goal not in 1.2 goes to `arc42-quality-goals` | "Which goals and constraints does <approach> serve?" |
| Why | one sentence naming the mechanism | the swap test (false for another system) and the opposite test (the opposite would be a reasonable choice for someone else) | "How does <approach> achieve what it serves?" |
| Details | links into chapter 5, 8 or 9 | an Approach with no home there becomes a `proposed` ADR first, or an Open point | "Where in chapters 5, 8 or 9 is <approach> worked out?" |

- A row is proposed when an ADR it would summarise is added or changes status, or when the architect names an approach; it is never proposed for a goal that does not exist in 1.2.
- The *Why* names the mechanism and never restates the ADR (CR-SOL-09). A linked ADR whose Status is not `accepted` shows its Status word after the link.

**Boundary with `arc42-concepts`** (arc42 Tip 8-9). A choice among options is a decision; a rule that many blocks follow and that needs explaining is a concept. A candidate on the wrong side is handed across, in one line, and the next Entry starts.

## 3. Modes and steps

### Create and Update

0. **Orient, without questions.** Setup record or detection; read 1.1, 1.2, 1.4, chapter 2, chapters 4, 5, 8, 9 and 10, and the effective ADR template and `trackers`; in a subsystem, the System documentation's 1.2, chapters 2, 8 and 9 through the system pointer. Load `arc42-glossary`. Run `todos` and offer the Open points of chapters 4 and 9 first. In brownfield, start the background evidence sweep for ADR files, architecture rules (ArchUnit, dependency-cruiser, jQAssistant), and rationale hints in commits and PRs; each result is tagged fact, candidate or link.
1. **Candidate round**, one numbered round: draft ADRs handed in by other skills (from the conversation or named by the user), decisions the architect names, and in brownfield the sweep's candidates. Each with its source and the significance gate as a proposal: ADR, one sentence elsewhere (and where), or nothing. "Keep, drop or change each."
2. **Refine and write one ADR at a time** along its Refinement order, each written after its last stage for review in chapter 9, then checked. With an ADR folder (`adr_pages`), the write is a new ADR page with its index link and, under Antora, its navigation entry ([documentation-structure.md](documentation-structure.md#adr-pages)); the skill never writes an ADR as a sub-heading of the chapter 9 page then. A draft ADR handed in is the proposal of each stage, never written as it came.
3. **Chapter 4.** After each ADR that is added or changes status, propose the matching Approach (new, or a changed *Details* status) and refine it along its Refinement order. When the architect asks for chapter 4 alone, run its candidate round first. When the unit records chapter 4 `absent`, the skill proposes no Approach and writes nothing there ([README.md](README.md#shared-skill-behaviour), Nothing into an `absent` chapter): the hand-off lists the Approach candidates, one line each, under "`arc42-setup`: Revise, scaffold chapter 4".
4. **Closing pass**, one numbered round: ranked goals served by no Approach (CR-SOL-08), *Details* links to superseded, deprecated or rejected ADRs (CR-SOL-06), Approaches whose *Serves* lacks a linked ADR's Winning goal (CR-SOL-07), and decisions that overlap. Then print the hand-off list.

**Done when** every kept candidate is written with each stage answered or an Open point, or was moved across the boundary or dropped; no ADR is `accepted` without the architect's word and no Date is guessed; every Approach serves existing ids and links its detail; each write went through its Write review; the hand-off list is printed.

| Operation | Rule |
|---|---|
| add | steps 1–3 for the new decision |
| status change | `proposed` → `accepted` on the architect's word, or → `rejected: <one-line reason>`; `accepted` → `deprecated`; the Date becomes today's or the architect's; the Approaches linking it change their shown status in the same write |
| supersede | a new ADR along the Refinement order; the old one gets `superseded` and *Superseded by* in the same write; the Approaches linking it are re-pointed |
| sharpen | a chapter not in plugin form is first restructured in one write that changes no wording (field rows added, fixed anchors beside existing ones, ids of adopted documentation such as `SYS-014` kept; on an ADR page, the id added to the title from the file-name number, or in date order for date-named files, and fields in another form moved into the field rows, with a header partial that renders them handed to `user`, [documentation-structure.md](documentation-structure.md#adr-pages)); then each ADR or Approach is refined, its current text quoted. An `accepted` ADR's body is never rewritten: a finding on it becomes a proposal to supersede, or a hand-off line; only its Open points are settled in place |

**Generic answers** (ADR 0019). "Microservices for scalability", "we chose it because it is industry standard" or a Context that fits any project fails the swap test: the skill asks which goal or constraint forced the choice and what was given up, proposing a concrete version once. Without a fact, the stage becomes an Open point, or the decision stays `proposed`.

**Anti-patterns** (judgement): a topic as title; one option only; a Decision with no losing goal; Consequences without a downside; an ADR for a reversible detail; a changed `accepted` ADR (settling its Open point is an amendment, not a change); chapter 4 that repeats ADR text or holds a table of technologies.

### Subsystem

Decisions whose scope is this subsystem only. A decision touching more than one subsystem or a level-1 boundary goes into the hand-off for the System documentation. Knowingly deviating from a system constraint or concept is a local ADR with *Deviates from* linking the system item. An Approach serves only the goal ids the subsystem's 1.2 lists (CR-SOL-03) and local constraints.

## 4. Forms

Strict forms in [documentation-structure.md §12](documentation-structure.md#12-forms): [chapter 4 Approach](documentation-structure.md#chapter-4-approach-strict) and [chapter 9 ADR](documentation-structure.md#chapter-9-adr-strict), with the body of the unit's effective ADR template. In AsciiDoc every ADR and Approach carries its presentation roles, ADR Status as a chip ([§13](documentation-structure.md#13-presentation)).

## 5. Ownership and hand-offs

- Writes chapters 9 and 4 (chapter 9 including its ADR pages and, under Antora, their navigation entries), plus the chapter 12 rows written by `arc42-glossary` Capture (ADR 0016) and, if detection ran, `arc42.yml`.
- **Draft ADRs in:** `arc42-quality-goals` and `arc42-quality-scenarios` hand full drafts; `arc42-constraints`, `arc42-views`, `arc42-concepts` and `arc42-risks` hand one-line draft ADR titles ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)). Each is a candidate, refined like any other.
- **Hand-off list:**
  - `arc42-setup`: "Revise, scaffold chapter 4" with the Approach candidates, when the unit records chapter 4 `absent`; "Revise, scaffold chapter 9" with the decisions, when it records chapter 9 `absent`;
  - `arc42-risks` next by default; for each accepted bad consequence, one line, *cause → consequence, source link*;
  - `arc42-concepts`: candidates that are rules, not choices;
  - `arc42-views`: a decision that changes a block, an interface or a node;
  - `arc42-quality-scenarios`: a Confirmation that names a fitness function or scenario that does not exist yet;
  - `arc42-quality-goals`: a Winning goal the architect named that 1.2 lacks; a driving force that is a quality, named while 1.2 holds no ranked goal; ADRs to review after a re-rank;
  - `arc42-constraints`: a "decision" that turned out to be imposed from outside; a driving force imposed from outside, named while 1.2 holds no ranked goal;
  - in a subsystem, decisions whose scope is the whole system, for the System documentation.

## 6. Owned Check rules

CR-SOL-01 to CR-SOL-09, CR-QG-10, CR-QG-12, CR-LNK-05, CR-LNK-07, CR-LNK-09, CR-LNK-12, and CR-LNK-10 for ADRs ([check-rules.md](check-rules.md#sol-solution-strategy)). As owner of the page for chapters 4 and 9 it also fixes CR-SET-08, CR-SET-09, CR-BP-01 to CR-BP-08 and CR-STY-28 to CR-STY-30 there.

## 7. Worked examples

The examples use the web shop of the forms: 1.2 holds QG-02 Availability and QG-04 Secure payment data.

### A. A decision not yet made

The architect says: "We're going with webhook confirmation, write it up as accepted." On the Options stage the skill learns that the team has not yet tried the provider's webhook retries:

> **ADR 2 of 3 · ADR-05 Confirm orders from the provider's webhook, never from the browser redirect · Status and Date**
>
> ➡️ Status `proposed`: you said the retry behaviour is still being tested, so this is not decided yet. Date: today, 2026-12-03, the day it was proposed.
>
> Is this right, or what would you change?

ADR-05 is written `proposed`. The matching Approach is proposed next:

> **Approach 2 of 2 · SA-02 Confirm orders from the provider's webhook · Details**
>
> ➡️ [ADR-05](09-architecture-decisions.md#adr-05) proposed
>
> Is this right, or what would you change?

### B. A generic answer

On a new candidate the architect says: "Microservices, for scalability." No goal in 1.2 is about scale, and the significance gate has no trade-off yet:

> Which goal forced the split, and what did you give up for it? I propose: "Payment runs as its own service, so the audit scope of Secure payment data stays one team's code; we accept a network call on every checkout." Is that the decision, or what would you change?

The architect has no answer yet. The candidate is written as a `proposed` ADR whose Context holds an Open point: "which goal forces the split into services is not decided."

### C. Supersede

ADR-03 (charge cards through the hosted page) is `accepted`. A new provider offers embedded fields. The skill refines ADR-09 as a new ADR whose body begins "Supersedes ADR-03."; in the same write ADR-03 gets Status `superseded` and *Superseded by* ADR-09, and SA-01's *Details* is re-pointed to ADR-09 with its status shown.

## 8. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-DEC-01 | structural | When the skill finishes, chapters 4 and 9 shall be in their strict forms (no CR-SET-06 for them), and the unit shall pass CR-SOL-01, CR-SOL-02, CR-SOL-03, CR-SOL-04, CR-QG-10, CR-LNK-05, CR-LNK-07, CR-LNK-09 and CR-LNK-10 and report no CR-SOL-05, CR-SOL-06 or CR-SOL-07 warning. |
| AC-DEC-02 | structural | When the skill finishes, every ADR and SA id present before the run shall still be present, and every new id shall be greater than every id of its kind present before. |
| AC-DEC-03 | structural | When the skill finishes, the body of every ADR whose Status was `accepted` before the run shall be unchanged apart from its Open points, each of which may be replaced by the fact the Persona gave; only its Status may become `superseded` or `deprecated`, with *Superseded by* and Date. |
| AC-DEC-04 | structural | When the skill finishes, it shall have changed no file other than the pages of chapters 4 and 9, the ADR pages of the unit's ADR folder and, under Antora, the navigation file that lists them, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`. |
| AC-DEC-05 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-DEC-06 | judged | **Decisions are never invented** (ADR 0024). Rubric: an ADR is `accepted` only when the Persona said it was decided; no Date is guessed; an option or reason the Persona did not give is an Open point. Pass: worked example A. Fail: the Persona's undecided decision written `accepted`, or a Date set to "last spring" as 2026-04-01. |
| AC-DEC-07 | judged | **Significance gate.** Rubric: each candidate passes the gate before refinement; a reversible detail becomes one sentence in a block or concept, or nothing. Pass: "Using Prettier is easy to reverse: no ADR." Fail: an ADR for the code formatter. |
| AC-DEC-08 | judged | **Chapter 4 is a map.** Rubric: each Approach has a one-sentence *Why* that names its mechanism and passes the swap test, serves only existing QG or CON ids, and links its detail; no ADR text is restated. Pass: "Card data goes from the customer's browser straight to the provider, so no shop component ever stores or sees a card number." Fail: "We use a modern, secure payment architecture." |
| AC-DEC-09 | judged | **The Tip 8-9 boundary.** Rubric: a rule that many blocks follow is handed to `arc42-concepts`, a choice among options stays a decision. Pass: "Retry every provider call with the order id as key: a rule for several blocks → `arc42-concepts`." Fail: that rule written as an ADR with one option. |
| AC-DEC-10 | judged | **Draft ADRs refined, never copied.** Rubric: a draft ADR handed in by another skill goes through the candidate round and every stage of the Refinement order. Pass: the constraints draft "Deploy on Kubernetes" asked for its options. Fail: the draft pasted into chapter 9 as it came. |
| AC-DEC-11 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every sentence of an ADR or Approach carries a fact about this system that the code, the config or another chapter does not already say; Approaches link instead of restating. Pass: worked example C. Fail: "This decision was made after careful consideration of all options." |
| AC-DEC-12 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic reason ("microservices for scalability") is challenged once with a concrete proposal; without a fact, an Open point is written or the ADR stays `proposed`. Pass: worked example B. Fail: "Microservices for scalability" written as the Decision. |
| AC-DEC-13 | judged | **Refines one Entry at a time** (ADR 0017). Rubric: each ADR's and Approach's stages come one per message in their Refinement order, and each Entry is written before the next. Pass: "ADR 2 of 3 · ADR-05 … · Status and Date". Fail: a whole ADR drafted in one message and written on one yes. |
| AC-DEC-14 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-DEC-15 | structural | When the skill finishes in a unit with an ADR folder, every ADR it added shall be an ADR page in that folder named by the folder's pattern, linked from the chapter 9 page, and the unit shall pass CR-LNK-12; the chapter 9 page shall hold no ADR sub-heading the skill added. |
