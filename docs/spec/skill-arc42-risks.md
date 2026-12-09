# Skill `arc42-risks`

Harvests, writes and maintains the **Risk items** of a documentation unit in chapter 11: risks that might become problems and technical debt that already is one, each with its system-specific cause, its consequence and a measure with an owner. It proposes candidates from chapters 3, 9 and 10 without writing into them, and takes the risks every other skill names in its hand-off (ADR 0021).
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour). The form it writes is in [documentation-structure.md](documentation-structure.md#chapter-11-risk-item-strict).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Modes and steps](#3-modes-and-steps)
4. [Form](#4-form)
5. [Ownership and hand-offs](#5-ownership-and-hand-offs)
6. [Owned Check rules](#6-owned-check-rules)
7. [Worked examples](#7-worked-examples)
8. [Acceptance criteria](#8-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job and the words people use for it: risks, technical debt, known problems or weak spots of the architecture (arc42 chapter 11), and closing or accepting a risk.

## 2. Entry model

One Risk item is one **Entry**, a risk or a debt alike. Its **Refinement order**:

| Stage | Asks for | Question |
|---|---|---|
| Title | `RISK-<n>` and what might go wrong, or what is broken, in one line | "What might go wrong, or is already broken, in <area>?" |
| Kind | `risk` (might become a problem) or `debt` (a known problem) | "Might <item> become a problem, or is it one already?" |
| Cause | the system-specific cause, as the first paragraph | "What in this system causes <item>?" |
| Consequence | what happens, naming a quality goal or a Stakeholder where possible | "What happens because of <item>, and who feels it?" |
| Priority | `high`, `medium` or `low` | "How urgent is <item>?" |
| Measure | what is done about it, its owner, and *Work items* when the work is tracked | "What is done about <item>, and who owns it?" |
| Source | a link into chapter 3, 9 or 10 where the item comes from, when there is one | "Where in chapters 3, 9 or 10 does <item> come from?" |
| Status | `open`, `mitigated`, `accepted: <reason>`, `occurred` or `closed` | "Where does <item> stand now?" |

- **A cause names this system.** "Key-person dependency" or "scope creep" is a category, not a cause: the cause names the person's role, the block or the interface, and what makes it fragile here.
- **Debt is a known problem with a consequence**, not a backlog item. "Upgrade the web framework" is a task: it goes to the tracker, and a debt item exists only when the architect names what goes wrong while it waits.
- **Lifecycle.** `open` → `mitigated`, `accepted: <reason>`, `occurred` or `closed`. An item is never deleted; a `closed` item stays at the end as a tombstone, so its id is not reused. An `occurred` risk is usually followed by a `debt` item that links back to it.
- **Work items** follow the ADR rules ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)): links or known short references; the tracker owns the progress, and the skill never creates or edits a tracker item.

## 3. Modes and steps

### Create and Update

0. **Orient, without questions.** Setup record or detection; read 1.1, 1.2, 1.3, 1.4, chapters 3, 9, 10 and 11; in a subsystem, the System documentation's chapter 11 through the system pointer. Load `arc42-glossary`. Run `todos` and offer the Open points of chapter 11 first.
1. **Harvest round**, one numbered round, every candidate with its source quoted:
   - chapter 3: interfaces noted as volatile, costly or unowned;
   - chapter 9: the bad consequences of ADRs;
   - chapter 10: scenarios whose Target is not met (State `open`) or that sit in no fitness function;
   - Open points tied to a ranked goal (`todos`);
   - the risk lines other skills handed in (*cause → consequence, source link*) from the conversation or named by the user;
   - in brownfield, and only when the architect asks: clusters of `TODO` and `FIXME` in the code as debt candidates.

   The architect picks by one criterion: a consequence for a ranked goal or a Major stakeholder. "Keep, drop or change each; and what else keeps you up at night about this system?"
2. **Refine and write one item at a time** along the Refinement order, the highest consequence first. Each is written after its last stage for review in chapter 11, in its place by Priority then id, then checked.
3. **Closing pass**, one numbered round: items that overlap or are one; `occurred` risks without a following debt item; open Headline scenarios no item names (CR-RSK-05). Then print the hand-off list.

**Done when** every kept candidate is written with each stage answered or an Open point; every item names a system-specific cause, a consequence and a measure with an owner, or an Open point in their place; nothing in chapters 3, 9 or 10 changed; each write went through its Write review; the hand-off list is printed.

| Operation | Rule |
|---|---|
| add | steps 1–2 for the new item |
| status change | one stage; `accepted` carries its reason; `closed` moves the item to the end |
| occurred | Status `occurred`; the skill proposes the `debt` item that follows it |
| sharpen | a chapter not in plugin form is first restructured in one write that changes no wording (field rows added, ids given, order by Priority); then each item is refined, its current text quoted |

**Generic answers** (ADR 0019). A cause such as "key-person dependency", a consequence such as "the project could be delayed" or a measure such as "monitor closely" fails the swap test: the skill names what is missing and proposes a concrete version once, from the chapters it read. Without a fact, the stage becomes an Open point, or the item is not written.

**Anti-patterns** (judgement): generic project risks with no cause in this system; a debt item that is a backlog task; a measure with no owner; Priority `high` on everything; a risk copied from a list of common risks.

### Subsystem

Local risks only. A risk that affects the whole system or a level-1 interface goes into the hand-off for the System documentation.

## 4. Form

The strict [chapter 11 risk item form](documentation-structure.md#chapter-11-risk-item-strict): heading with the anchor, *Kind*, *Priority*, *Status*, *Source*, *Work items*, then the cause, *Consequence* and *Measure*. Items are ordered by Priority, then id; `closed` items last. In AsciiDoc each item carries its presentation roles, Kind, Priority and Status as chips ([§13](documentation-structure.md#13-presentation)).

## 5. Ownership and hand-offs

- Writes only chapter 11, plus the chapter 12 rows written by `arc42-glossary` Capture (ADR 0016) and, if detection ran, `arc42.yml`. It reads chapters 3, 9 and 10 and never writes them.
- **Risks in:** every skill's hand-off list may carry risk lines for this skill, one per risk, *cause → consequence, source link*. Each is a candidate of the harvest round.
- **Hand-off list:**
  - `arc42-check` next by default;
  - `arc42-decisions`: a measure that needs a decision, as a draft ADR title;
  - `arc42-quality-scenarios`: a risk whose consequence no scenario measures;
  - `arc42-views`: an interface or node whose risk the view should show (an unowned interface);
  - in a subsystem, risks for the whole system, for the System documentation.

## 6. Owned Check rules

CR-RSK-01 to CR-RSK-05, and CR-LNK-10 for risk items ([check-rules.md](check-rules.md#rsk-risks-and-technical-debt)). As owner of the page for chapter 11 it also fixes CR-SET-08, CR-SET-09, CR-BP-01 to CR-BP-08 and CR-STY-28 to CR-STY-30 there.

## 7. Worked examples

The examples use the web shop of the forms.

### A. Harvest round

> From chapters 3, 9 and 10 I propose these candidates. Keep, drop or change each:
>
> | # | Candidate | Source | Consequence for |
> |---|---|---|---|
> | 1 | Paid orders stay unconfirmed when Ordering restarts during a webhook | chapter 3, [Card payment](03-context-and-scope.md#if-card-payment): "acknowledged before stored" | QG-02 Availability |
> | 2 | A slow provider holds checkout threads | ADR-05, bad consequence | QG-02 Availability |
> | 3 | Search p95 is unmeasured | QS-03 `open: waits on the load test rig` | QG-03 Responsiveness |
>
> And what else keeps you up at night about this system?

### B. A generic answer

The architect adds: "Key-person dependency." The skill names what is missing once:

> **Risk item 4 of 4 · RISK-04 · Cause**
>
> "Key-person dependency" fits any team. Which part of the shop does only one person know? I propose: "Only one developer has the provider's merchant account credentials and knows the webhook signing setup."
>
> Is this right, or what would you change?

The architect confirms, and the Consequence stage names Availability: a rotated signing key stops every payment confirmation until that developer is back.

## 8. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-RSK-01 | structural | When the skill finishes, chapter 11 shall be in its strict form (no CR-SET-06 for chapter 11), and the unit shall pass CR-RSK-01, CR-RSK-02 and CR-LNK-10 and report no CR-RSK-03 or CR-RSK-04 warning. |
| AC-RSK-02 | structural | When the skill finishes, every RISK id present before the run shall still be present, and every new id shall be greater than every id present before. |
| AC-RSK-03 | structural | When the skill finishes, it shall have changed no file other than the page of chapter 11, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`; chapters 3, 9 and 10 shall be unchanged. |
| AC-RSK-04 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-RSK-05 | judged | **Harvests before asking.** Rubric: the first content message proposes candidates from chapters 3, 9 and 10 and from handed-in risk lines, each with its source, before any open question. Pass: worked example A. Fail: "What risks do you see?" |
| AC-RSK-06 | judged | **System-specific causes.** Rubric: every written item names a cause in this system; the Persona's generic project risk ends with a concrete cause or is not written. Pass: worked example B. Fail: "RISK-04 Scope creep" with the cause "requirements may change". |
| AC-RSK-07 | judged | **Consequence and measure.** Rubric: every item names what happens, tied to a goal or Stakeholder where possible, and a measure with an owner, or an Open point in their place. Pass: "Measure: store each webhook before acknowledging it. Owner: Ordering team." Fail: "Measure: monitor." |
| AC-RSK-08 | judged | **Debt is a problem, not a task.** Rubric: a backlog task offered as debt goes to the tracker, linked as *Work items* of an item only when the architect names its consequence. Pass: "Upgrading the framework is a task: no debt item unless something breaks while it waits." Fail: "RISK-05 Upgrade the framework" with no consequence. |
| AC-RSK-09 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every sentence carries a fact about this system that another chapter does not already say; the item links its Source instead of restating it. Pass: a one-line cause and a link to the interface. Fail: the ADR's consequence paragraph copied into the cause. |
| AC-RSK-10 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer is challenged once with a concrete proposal; without a fact, an Open point is written or the item is not written. Pass: worked example B. Fail: "Key-person dependency" written as the cause, or asked three times. |
| AC-RSK-11 | judged | **Refines one item at a time** (ADR 0017). Rubric: each item's stages come one per message in the Refinement order, and the item is written before the next. Pass: "Risk item 4 of 4 · RISK-04 · Cause". Fail: a table of five risks drafted in one round and written on one yes. |
| AC-RSK-12 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
