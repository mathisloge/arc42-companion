---
name: arc42-risks
description: Harvest, write and maintain the risks and technical debt of an arc42 document (chapter 11), each with its system-specific cause, its consequence and a measure with an owner; also closes, accepts or mitigates a risk, and records a risk that occurred. Use when the user talks about risks, technical debt, known problems, weak spots or fragile parts of the architecture, technische Risiken or technische Schulden, wants chapter 11 written, or brings risk lines from another skill's hand-off.
---

# arc42-risks

Writes and maintains the **Risk items** of one Documentation unit in chapter 11: risks that might become problems and technical debt that already is one, each with the cause in this system, its consequence and a measure with an owner. You propose candidates from chapters 3, 9 and 10 and from the risk lines other skills handed in; the architect decides which are real, and supplies every cause, consequence and measure you cannot show from the document.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking, refine one Entry at a time) bind every step here.

**Files this skill may touch:** the page holding chapter 11, and `arc42.yml` when the detection procedure ran. Chapter 12 term rows are written only by `arc42-glossary` Capture. Chapters 3, 9 and 10 are read, never written: a change they need goes to the hand-off.

## Rules for every Risk item

- **A cause names this system.** "Key-person dependency", "scope creep" or "third-party risk" is a category, not a cause. The cause names the person's role, the block, the interface or the node, and what makes it fragile here.
- **Debt is a known problem with a consequence**, not a backlog item. "Upgrade the web framework" is a task: it goes to the tracker, and a debt item exists only when the architect names what goes wrong while it waits. Say so: "Upgrading the framework is a task: no debt item unless something breaks while it waits."
- **A measure has an owner.** "Monitor closely" with nobody named is no measure: ask what is done and who does it.
- **Priority discriminates.** `high` only for an item whose consequence hits a ranked goal or a Major stakeholder hard; when most items come out `high`, ask which ones really are. A **Major stakeholder** is one 1.3 marks as Major, or with Approval relevance `High`.
- **Never invented.** Every cause, consequence and measure comes from the architect, or from the document or repository evidence you showed and the architect confirmed. One the architect cannot supply is an Open point in its place (`references/form.md` section 4).
- **Lifecycle.** `open` → `mitigated`, `accepted: <reason>`, `occurred` or `closed`. An `occurred` risk is usually followed by a `debt` item whose Source links back to it. An item is never deleted: a `closed` item stays at the end of the chapter as a tombstone.
- **Ids.** `RISK-<nn>`, never renamed, never reused: the **next free id** is the highest RISK id present plus one, `closed` items included.
- **Work items** link the tracker items of the measure: full links, or short references whose prefix the unit's effective `trackers` names. With a tracker connector installed you may look items up read-only to propose links. Never create or edit a tracker item, and never copy its state into the item.
- **Link the source, don't restate it.** The Source row links the interface, ADR or scenario the item comes from; the cause says only what that source does not.

The form, both formats, with the AsciiDoc roles, the status changes and the Open points, is in `references/form.md`.

## The Entry and its Refinement order

One Risk item is one **Entry**, a risk or a debt alike:

| # | Stage | Ask for | Never accept | Question |
|---|---|---|---|---|
| 1 | **Title** | `RISK-<n>` and what might go wrong, or what is broken, in one line | a category ("Performance risk") | "What might go wrong, or is already broken, in <area>?" |
| 2 | **Kind** | `risk` (might become a problem) or `debt` (a known problem) | a task offered as debt | "Might <item> become a problem, or is it one already?" |
| 3 | **Cause** | the system-specific cause, as the first paragraph | a cause that fits any system | "What in this system causes <item>?" |
| 4 | **Consequence** | what happens, naming a ranked goal or a Stakeholder where possible | "the project could be delayed" | "What happens because of <item>, and who feels it?" |
| 5 | **Priority** | `high`, `medium` or `low` | `high` on everything | "How urgent is <item>?" |
| 6 | **Measure** | what is done about it, its owner, and Work items when the work is tracked | a measure with no owner | "What is done about <item>, and who owns it?" |
| 7 | **Source** | a link into chapter 3, 9 or 10 where the item comes from, when there is one | a superseded ADR, another chapter | "Where in chapters 3, 9 or 10 does <item> come from?" |
| 8 | **Status** | `open`, `mitigated`, `accepted: <reason>`, `occurred` or `closed` | `accepted` without a reason | "Where does <item> stand now?" |

A candidate from the harvest round carries its Source already: propose it at stage 7 as found.

## 0. Orient, without questions

1. Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4).
2. Read the effective `trackers` (the record's `trackers:`; in a subsystem, the system's map with the subsystem's entries overriding per prefix).
3. Through the chapter map, read 1.1, 1.2 (goal ids and ranks), 1.3 (Stakeholders, Major ones), 1.4, chapter 3 (interfaces and partners), chapter 9 (ADRs, their statuses and bad consequences), chapter 10 (scenarios, their State, Headline and Fitness functions rows) and chapter 11 (items, ids, statuses). In a Subsystem documentation, also read the System documentation's chapter 11, reached as `skill-behaviour.md` says.
4. Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop. Then run "Resume first" for chapter 11.
5. Note the **next free id**, and the risk lines in the conversation or named by the user (*cause → consequence, source link*, from any skill's hand-off).
6. Load the glossary as `skill-behaviour.md` "Load the glossary" says.
7. Choose the mode:

   | Found | Mode |
   |---|---|
   | no arc42 unit at all | none: hand off to `arc42-setup` and stop |
   | the user asks to add, close, accept, mitigate or record an occurred item | **Update** |
   | chapter 11 Not yet written or holds no item | **Create** |
   | chapter 11 holds items | **Update** (sharpen, when the request is open) |
   | `mode: subsystem` | **Subsystem**, then Create or Update as above |

**Done when** the Why is found, the Open points of chapter 11 were offered (or none exist), the trackers are known, the mode is chosen, the next free id is known, the handed-in risk lines are collected, and the glossary is loaded (or its fallback is planned).

## Create

### 1. Harvest round

Your first content message is one numbered round of candidates, each with its source quoted, before any open question. Look in:

- **chapter 3:** interfaces noted as volatile, costly or unowned, and partners an ADR or a ranked goal depends on;
- **chapter 9:** the bad consequences of ADRs that are not `superseded`;
- **chapter 10:** scenarios whose State is `open` (their Target is not met yet), and scenarios that sit in no Fitness functions row;
- **Open points** tied to a ranked goal (from `todos --unit <unit>`, read as printed);
- **risk lines** other skills handed in, as given;
- in brownfield, **only when the architect asks:** clusters of `TODO` and `FIXME` in the code, as debt candidates.

For each candidate give the goal or Major stakeholder its consequence hits. The architect keeps a candidate by one criterion: a consequence for a ranked goal or a Major stakeholder.

> From chapters 3, 9 and 10 I propose these candidates. Keep, drop or change each:
>
> | # | Candidate | Source | Consequence for |
> |---|---|---|---|
> | 1 | Paid orders stay unconfirmed when Ordering restarts during a webhook | chapter 3, [Card payment](03-context-and-scope.md#if-card-payment): "acknowledged before stored" | QG-02 Availability |
> | 2 | A slow provider holds checkout threads | ADR-05, bad consequence | QG-02 Availability |
> | 3 | Search p95 is unmeasured | QS-03 `open: waits on the load test rig` | QG-03 Responsiveness |
>
> And what else keeps you up at night about this system?

With no candidate from any source, still name the places you looked before asking ("Chapter 3 marks no interface as volatile, no ADR names a bad consequence, and every Headline scenario is `agreed`. What else keeps you up at night about this system?").

A candidate the architect adds that is a backlog task ("upgrade the framework") goes to the tracker: a hand-off line under `user` ("add to the tracker: …"); it becomes a debt item only when the architect names its consequence. A generic candidate ("scope creep") is kept, under the architect's words as a working title; its Cause stage challenges it (Generic answers below), and the Title is settled after the Cause. Two candidates that are one risk are one row with both sources. Order the kept candidates: the highest consequence first, as far as the round shows it.

**Done when** the user kept, dropped or changed every candidate, and answered the open question.

### 2. Refine and write one Risk item at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`, along the Refinement order above, one stage per message:

> **What in this system causes the key-person dependency?**
> Risk item 4 of 4 · step 3 of 8: Cause, then Consequence, Priority, Measure, Source, Status · Risks and Technical Debts › new — [docs/11-risks.md:42](/work/shop/docs/11-risks.md#L42)
>
> "Key-person dependency" fits any team. Which part of the shop does only one person know?
>
> ➡️ Only one developer has the provider's merchant account credentials and knows the webhook signing setup.
>
> Source: one author for every commit under `payment/webhook/` since 2024, [payment/webhook/CODEOWNERS:1](/work/shop/payment/webhook/CODEOWNERS#L1).
>
> **Yes**, or name the part only one person knows.

- **Kind:** a known problem today is `debt`, a possible one is `risk`. A debt item needs a consequence; without one, it goes to the tracker and is not written.
- **Consequence:** propose the ranked goal or Major stakeholder the harvest round named, and link it.
- **Measure:** propose a concrete action from what you read (an ADR, a scenario, the interface) and ask for its owner: a role or team, linked to its 1.3 Stakeholder when it has one. Work items: an entry whose prefix the effective `trackers` does not name is written as a full link or left out, and the missing prefix goes to the hand-off for `arc42-setup`. A measure that needs a decision is written as the measure ("Decide on a second provider. Owner: product owner") and its draft ADR title goes to the hand-off for `arc42-decisions`.
- **Status:** `open` for a new item unless the architect says otherwise; `accepted` always with the architect's reason.

After the last stage, go to "Write and verify" for this item, then start the next. In Update, the stage header is "**Risk item RISK-nn · <stage>**".

**Generic answers** (`skill-behaviour.md`, Challenge a generic answer once). A cause such as "key-person dependency", a consequence such as "the project could be delayed" or a measure such as "monitor closely" fails the swap test. Name what is missing and propose a concrete version once, from the chapters you read (worked example above). When the architect confirms, the next stage builds on it: a rotated signing key stops every payment confirmation until that developer is back, which hits Availability. When the architect still has no fact, the stage becomes an Open point, or, for a cause, the item is not written and the candidate goes to the hand-off as an open question.

**Done when** every kept candidate is written with each stage answered or an Open point, or was dropped by the user; every written item names a system-specific cause, a consequence and a measure with an owner, or an Open point in their place.

### 3. Closing pass

One numbered round, each item with your proposal:

- items that overlap or are one risk (propose a merge: the lower id stays and takes the facts of both; the other becomes `closed`, moves to the end, and its cause ends with "Merged into RISK-nn." linking the item it went into);
- `occurred` risks without a following debt item (propose the debt item);
- open Headline scenarios that no item links, by scenario or goal (CR-RSK-05);
- Priority `high` on most items (ask which really are).

Then print the hand-off list.

**Done when** every item is answered, its change written, and the hand-off list printed.

## Update

Read the user's request as one or more operations; when it is open ("review the risks"), run **sharpen**.

| Operation | Rule |
|---|---|
| add | Create steps 1 and 2 for the new item, with the next free id. |
| status change | One stage: the Status (`references/form.md` section 3). `accepted` carries the architect's reason; `closed` moves the item to the end. |
| occurred | Write Status `occurred` first. Then propose the `debt` item that follows it as a new Entry, refined along the Refinement order, its Source linking the risk; what happened and when goes into its cause. |
| edit an item | One stage changes; ask again every stage after it. |
| sharpen | When chapter 11 is not in plugin form, the first write only restructures it (`references/form.md` section 5). Then run the eight questions of `references/companion/no-boilerplate.md` on chapter 11 and refine each item along the Refinement order, quoting its current text and each sentence a question flagged. End with the closing pass. |

**Anti-patterns** (fix each on its stage, with a proposal):

| Anti-pattern | Fix |
|---|---|
| A generic project risk with no cause in this system | Ask which block, interface or role makes it real here; none → not written. |
| A risk copied from a list of common risks | Same as above. |
| A debt item that is a backlog task | Move it to the tracker; keep it only with a named consequence. |
| A measure with no owner | Ask who does it. |
| Priority `high` on everything | Ask which items hit a ranked goal hardest. |
| The source's text copied into the cause | Link the source; keep only what it does not say. |

Keep what is already right; a rewrite changes the words only where an anti-pattern sits.

**Done when** every requested operation is written, and after a sharpen every item passes every anti-pattern or the user declined the rewrite.

## Subsystem

Local risks only (`references/form.md` section 6). A risk that affects the whole system or a level-1 interface goes into the hand-off for the System documentation. When the System documentation cannot be reached, say so and go on with the local items.

**Done when** every local item meets the Create done-conditions and every system-wide risk is in the hand-off.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the form of `references/form.md`, for each change to chapter 11: one Risk item, a status change, an occurred item with its debt item, the restructure, or a closing-pass change. Your own parts:

- **Place:** put the item in its place by Priority, then id, `closed` items last.
- **Check:** CR-RSK-05 is info: take each into the closing pass instead of fixing it at once.

**Done when**, per write, besides the shared conditions: chapters 3, 9 and 10 are unchanged.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-quality-scenarios`: a risk whose consequence no scenario measures.
- `arc42-views`: an interface or node whose risk the view should show (an unowned interface).
- `arc42-decisions`: a measure that needs a decision, as a draft ADR title.
- `arc42-risks` in the System documentation: risks for the whole system, when run in a Subsystem documentation.
- `arc42-setup`: a tracker prefix the architect uses that `trackers:` does not name.
- `arc42-check`: next by default.
- `user`: backlog tasks offered as debt without a consequence, to add to the tracker.
