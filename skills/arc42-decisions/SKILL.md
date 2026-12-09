---
name: arc42-decisions
description: Find, write and maintain the architecture decisions of an arc42 document (chapter 9) as ADRs that the architect really made, supersede, accept, reject or deprecate them, and map the goals and constraints to their Approaches in the solution strategy (chapter 4). Use when the user talks about architecture decisions, ADRs, design decisions, Architekturentscheidungen, the solution strategy, fundamental approaches or Lösungsstrategie, wants chapter 9 or 4 written, or brings a draft ADR from another skill. A rule that many building blocks follow is a concept for `arc42-concepts`, not an ADR.
---

# arc42-decisions

Writes and maintains the **ADRs** of one Documentation unit in chapter 9: one block per decision that is hard to reverse, surprising without its context, and the result of a real trade-off. Then chapter 4, the solution strategy: one block per **Approach**, a map from the goals and constraints it serves to where its detail lives. A decision is written only as the architect made it: you find facts and propose wording, the architect supplies every option, reason and status.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking, refine one Entry at a time) bind every step here.

**Files this skill may touch:** the pages holding chapters 9 and 4, the ADR pages of the unit's ADR folder and, under Antora, the navigation file when it lists the ADR pages (otherwise no navigation file changes), and `arc42.yml` when the detection procedure ran. Chapter 12 term rows are written only by `arc42-glossary` Capture.

## Rules for every decision

- **Never invented.** Every option, reason, force and consequence comes from the architect, or from repository evidence you showed and the architect confirmed. One the architect cannot supply is an Open point in its place (`references/form.md` section 4), never a plausible text. A rejected option whose reason is missing keeps its list item, with the Open point after it: "*Nightly batch export* — Open point: why it was rejected." In brownfield, a commit, PR or file is evidence for the architect to confirm, never written as the reason.
- **Status from the architect's word.** `accepted` only when the architect says it was decided; otherwise `proposed`. "Write it up as accepted" while a fact behind it is still being tested is `proposed`, and you say why. A tracker item's state is never a status.
- **Date, never guessed.** The Date is the day of the last status change: today's date (read it from the system, for example `date +%F`), or a date the architect gives as a day. A vague time ("last spring", "around release 2") is no Date: ask for the day once, then leave the Date row out.
- **Significance gate.** An ADR only for a decision that is hard to reverse, surprising without its context, and the result of a real trade-off. Otherwise propose one sentence in the building block or concept it shapes (handed to `arc42-views` or `arc42-concepts`), or nothing: "Using Prettier is easy to reverse: no ADR."
- **Decision or concept** (arc42 Tip 8-9). A choice among options is a decision. A rule that many blocks follow and that needs explaining is a concept: hand it to `arc42-concepts` in one line ("Retry every provider call with the order id as key: a rule for several blocks → `arc42-concepts`") and go to the next candidate.
- **Supersede, don't edit.** What an `accepted` ADR decided never changes: its title, the chosen option, the Winning goal, a reason. A changed decision, or a reason that turns out false, is a new ADR that supersedes it (Update, supersede). Only its Status may become `superseded` or `deprecated`, with Superseded by and Date. **Settling an Open point** of an `accepted` ADR (a missing Context fact, a Consequence, an option's reason) adds a fact without changing the decision: it is an in-place amendment (Update, amend), staged only after its Write review, and the ADR keeps its Status and Date.
- **Work items** link the tracker items of the follow-up work: full links, or short references whose prefix the unit's effective `trackers` names. With a tracker connector installed you may look items up read-only to propose links. Never create or edit a tracker item.
- **Ids.** `ADR-<nn>`, or the prefix an adopted chapter already uses. Never renamed, never reused: the **next free id** is the highest ADR id present plus one, rejected, superseded and deprecated ADRs included, on the chapter 9 page and every ADR page.
- **Layout.** When `arc42.yml` holds `adr_pages`, every ADR is an **ADR page** in that **ADR folder** and the chapter 9 page is their index (`references/form.md` section 7): a new ADR is a new page named in the folder's pattern, with its index link and, under Antora when the navigation file lists the ADR pages, its navigation entry, in one write; otherwise no navigation file changes. Never write an ADR as a sub-heading of the chapter 9 page then. Without `adr_pages`, every ADR is a sub-heading of the chapter 9 page. Moving ADRs between the layouts is out of scope.

The forms of chapters 9 and 4, both formats, with the AsciiDoc roles and the status-change shapes, are in `references/form.md`; ADR pages in an ADR folder in its section 7. The fields, the title rule and the template bodies are in `references/companion/adr-templates.md` sections 2 to 4.

## The Entry and its Refinement order

One ADR is one **Entry**. Its stages follow the body parts of the unit's **effective ADR template** (`adr-templates.md` section 1): Title first, then each body part of the template as one stage in the template's order, then Status and Date last. A template without a part skips its stage; a custom template's parts are stages in the file's order. With `default`:

| # | Stage | Ask for | Never accept | Question |
|---|---|---|---|---|
| 1 | **Title** | the id and the decision as an imperative phrase naming the problem and the solution | a topic ("Pump stop strategy") | "What did you decide about <topic>?" |
| 2 | **Context** | the forces in tension, as facts; in a subsystem's deviation ADR, the system item it deviates from (Deviates from) | a guessed history | "Which forces pulled against each other in <decision>?" |
| 3 | **Considered options** | every option the team considered, the chosen one first, each rejected one with its reason | an option the architect did not consider | "Which options did you weigh for <decision>, and why not the others?" |
| 4 | **Decision** | "Chosen: X, because …", the Winning goal (a QG id of 1.2) and the Guarantee the losing goal keeps | a Winning goal that is not in 1.2 | "Why did you choose <option>, and which goal pays for it?" |
| 5 | **Consequences** | good and bad, and the follow-on decisions they cause | only the good ones | "What follows from <decision>, good and bad?" |
| 6 | **Confirmation** | the fitness function that checks the decision, or the QS ids it measures | a test that does not exist, written as if it did | "How do we check that <decision> is kept?" |
| 7 | **Status and Date** | Status from the architect's word, Date by the rule above, Work items when the follow-up work is tracked | a guessed Date, a ticket's state copied | "Is <decision> decided, and since when?" |

`nygard` has stages 1, 2, 4, 5, 7 (Decision as "We will …"). `madr` has Title, Context and problem, Decision drivers, Considered options, Decision outcome, Consequences, Confirmation, Pros and cons of the options, then Status and Date. The `default` first sentence has no stage of its own: compose it from the settled Decision and Consequences for the write. A stage without a row above asks its own question line: Decision drivers "Which drivers shaped <decision>?", Pros and cons of the options "What speaks for and against each option of <decision>?", a custom template's part "What does <decision> say about <part>?".

## The second Entry: an Approach (chapter 4)

One Approach is one **Entry** of chapter 4. Chapter 9 comes first; chapter 4 follows the decisions it summarises. The block form is in `references/form.md` section 6.

| # | Stage | Ask for | Gate | Question |
|---|---|---|---|---|
| 1 | **Approach** | the id `SA-<nn>` (next free SA id) and the approach in a few words | — | "Which approach does <ADR> stand for, in a few words?" |
| 2 | **Serves** | the QG ids of 1.2 and the CON ids of chapter 2 it serves, linked by name | only ids that exist; a goal 1.2 lacks goes to `arc42-quality-goals`, never into Serves | "Which goals and constraints does <approach> serve?" |
| 3 | **Why** | one sentence naming the mechanism | the swap test (false for another system) and the opposite test (the opposite would be a reasonable choice for someone else) | "How does <approach> achieve what it serves?" |
| 4 | **Details** | links into chapter 5, 8 or 9, with the Status word after an ADR that is not `accepted` | an Approach with no home there becomes a `proposed` ADR first, or an Open point | "Where in chapters 5, 8 or 9 is <approach> worked out?" |

- **A map, not a summary.** The Why names the mechanism ("Card data goes from the customer's browser straight to the provider, so no shop component ever stores or sees a card number."), never the ADR's words, never "We use a modern, secure payment architecture." A Why that fails the swap test is challenged once with a concrete proposal; without a fact it is an Open point.
- **Serves includes the Winning goal** of every ADR in Details (CR-SOL-07): propose it on the Serves stage.
- An Approach is proposed when an ADR it would summarise is added or changes status, or when the architect names one; never for a goal 1.2 lacks.

## 0. Orient, without questions

1. Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4).
2. Read the effective ADR template (`adr-templates.md` section 1) and the effective `trackers` (the record's `trackers:`; in a subsystem, the system's map with the subsystem's entries overriding per prefix).
3. Through the chapter map, read 1.1, 1.2 (goal ids, ranks, Guarantees), 1.4, chapter 2 (CON ids), chapter 4 (Approaches, SA ids and their links), chapters 5 and 8 (block keys, concept anchors: where a decision's effect and an Approach's detail live), chapter 9 (ADRs, their ids and statuses; with `adr_pages`, the index and every ADR page of the folder, and the file-name pattern of the pages) and chapter 10 (QS ids and fitness functions, for Confirmation). In a Subsystem documentation, also read the System documentation's 1.2, chapters 2, 8 and 9, reached as `skill-behaviour.md` says.
4. Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop, with no sweep started. Then run "Resume first" for chapters 9 and 4.
5. **Brownfield** (the repository holds code beside the documentation): start the background repository-evidence sweep as `references/companion/evidence-sweep.md` says, appending to its brief: "8. **Decisions in depth** (caller `arc42-decisions`): ADR files and decision logs, architecture rules (ArchUnit tests, dependency-cruiser or jQAssistant config), and rationale in commit messages and PR descriptions (words such as because, instead of, switch to, replace, migrate). In *Hints at*, write `fact`, `candidate` (a decision someone may have made) or `link` (where a decision's detail lives)." Continue while it runs.
6. Note the **next free id** of ADRs and of Approaches (`SA-<nn>`), and the draft ADRs in the conversation or named by the user: from `arc42-constraints` (titles), `arc42-quality-goals` and `arc42-quality-scenarios` (full drafts).
7. Load the glossary as `skill-behaviour.md` "Load the glossary" says.
8. Choose the mode:

   | Found | Mode |
   |---|---|
   | no arc42 unit at all | none: hand off to `arc42-setup` and stop |
   | the user asks to add, accept, reject, deprecate, supersede or review a decision | **Update** |
   | the user asks for chapter 4 alone (the solution strategy, Approaches) | **Create**, starting at step 3 with its candidate round |
   | chapter 9 Not yet written or holds no ADR | **Create** |
   | chapter 9 holds ADRs | **Update** |
   | `mode: subsystem` | **Subsystem**, then Create or Update as above |

   A chapter the chapter map records `absent` is never written (`skill-behaviour.md`, Nothing into an `absent` chapter). Chapter 9 `absent`: run the candidate round of Create step 1 and write nothing; each kept decision goes into the hand-off as one line, "`arc42-setup`: Revise, scaffold chapter 9, decision: <the decision as an imperative phrase>". Chapter 4 `absent`: step 3 below.

**Done when** the Why is found, the Open points of chapters 9 and 4 were offered (or none exist), the effective template and trackers are known, the mode is chosen, the next free ADR and SA ids are known, the sweep is started in brownfield (or its fallback is planned), and the glossary is loaded (or its fallback is planned).

## Create

### 1. Candidate round

Your first message is one numbered round, before any question: draft ADRs handed in, decisions the architect named, and in brownfield the sweep's candidates. For each, its source and your significance-gate proposal: **ADR**, **one sentence elsewhere** (and where), **concept** (→ `arc42-concepts`) or **nothing**, with the reason in a few words. Ask: "Keep, drop or change each."

> These candidates, with my proposal for each. Keep, drop or change each:
>
> 1. Confirm orders from the provider's webhook (you named it) → **ADR**: hard to reverse once orders depend on it; trades availability against payment safety.
> 2. Deploy on Kubernetes (draft from `arc42-constraints`) → **ADR**: the platform team offers it, but you chose it over plain VMs.
> 3. Format code with Prettier (`.prettierrc`) → **nothing**: easy to reverse, no trade-off.
> 4. Retry every provider call with the order id as key (`payment/client.ts`) → **concept** for `arc42-concepts`: a rule several blocks follow.

With no candidate from any source, the first message asks which decisions the team made that a newcomer would question, proposing the places you looked ("Chapter 9 holds ADR-01 to ADR-03; no draft ADRs were handed in. Which decisions since then would a new developer ask about?").

A generic candidate ("Microservices, for scalability") fails the swap test: ask which goal forced it and what was given up, with a concrete proposal, once (Generic answers below). Order the kept ADRs: decisions with the largest effect on a ranked goal first.

**Done when** the user kept, dropped or moved every candidate, and every kept candidate is an ADR to refine.

### 2. Refine and write one ADR at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`, along the Refinement order above, one stage per message. A draft ADR handed in is the source of each stage's proposal, never written as it came: its options are asked like any other ("The draft names Kubernetes only. Which other platforms did you consider, and why not them?").

> **Is confirming orders from the provider's webhook decided, and since when?**
> ADR 2 of 3 · step 7 of 7: Status and Date · Architecture Decisions › ADR-05 Confirm orders from the provider's webhook, never from the browser redirect — [docs/09-architecture-decisions.md:58](/work/shop/docs/09-architecture-decisions.md#L58)
>
> ➡️ Status proposed, Date 2026-12-03 (today, the day it was proposed).
>
> Source: You said: "we are still testing the retry behaviour".
>
> **Yes**, or tell me it is decided and since when.

- **Winning goal** is proposed only from the QG ids of 1.2 (in a subsystem, the goals its 1.2 lists). A goal the architect names that 1.2 lacks is not written: leave the row out and hand it to `arc42-quality-goals`. When the Winning goal ranks below the goal it beats, say so and ask whether the ranking in 1.2 still holds; if not, hand the re-rank to `arc42-quality-goals`.
- **No ranked goal pays.** When 1.2 holds ranked goals and the architect names none that the decision serves at another's cost, challenge once with a concrete proposal: "Which goal pays for this? I propose QG-03 Responsiveness, because …". When none pays, leave the Winning goal row and the Guarantee out (never an Open point; CR-QG-12 stays as the reminder), let the Decision name its driving force instead (a CON id, a requirement source, a Success line of 1.1), and offer the significance gate again: ADR, one sentence elsewhere, or nothing.
- **No ranked goal at all.** When 1.2 holds no ranked goal (it is `absent`, Not yet written, Not applicable, or holds no goal block), skip the "Which goal pays?" challenge and the second significance gate: there is no goal to propose, and the Winning goal row and the Guarantee are left out. Ask instead which force drives the choice, proposing one from what you read: a CON id of chapter 2, a requirement source or a Success line of 1.1, or a force the architect named earlier. The Decision names the force the architect states. A force that is not a CON id also goes into the hand-off as a candidate: for `arc42-quality-goals` when it is a quality the system must have, for `arc42-constraints` when it is imposed from outside. Never turn it into a goal or a constraint here. When the architect states no force, the Decision ends with an Open point (`references/form.md` section 4): "Open point: which force drives this choice is not stated."
- **Confirmation** names only a fitness function or QS id that exists in chapter 10. When the architect plans a check that does not exist yet, the stage is an Open point and the check goes to the hand-off for `arc42-quality-scenarios`; when no check is planned, the part is left out.
- **Title** is always text, in the architect's own words; a candidate whose decision the architect cannot state at all is not written, and goes to the hand-off as an open question.
- **Brownfield reconstruction** of an old decision: show the evidence for each stage with its source ("from: commit `a1b2c3d` 'switch to webhooks, redirects get lost'") and write it only after the architect confirms it as the reason.

After the last stage, go to "Write and verify" for this ADR, then step 3 for it, then start the next ADR.

**Generic answers** (`skill-behaviour.md`, Challenge a generic answer once). A Context that fits any project, "industry standard", or "Microservices for scalability" fails the swap test. Name what is missing (the goal or constraint that forced it, what was given up) and propose a concrete version once:

> "Microservices for scalability" fits any system. Which goal forced the split, and what did you give up for it?
>
> ➡️ Payment runs as its own service, so the audit scope of Secure payment data stays one team's code; we accept a network call on every checkout.
>
> **Yes**, or name the goal that forced the split.

When the architect still has no fact, that stage becomes an Open point ("which goal forces the split into services is not decided") and the ADR stays `proposed`.

**Done when** every kept candidate is written with each stage answered or an Open point, no ADR is `accepted` without the architect's word, and no Date is guessed.

### 3. Approaches (chapter 4)

**After each ADR** written in step 2, or whose Status changed: if its effect is broad and it touches a ranked goal or a constraint, propose the matching Approach, a new one or the changed Status word after its link in an existing one, and refine it along the Approach's Refinement order, one stage per message. A reversible or local ADR gets no Approach: say so in one line and go on.

**Chapter 4 `absent`** (the chapter map records it so): propose no Approach and write nothing there (`skill-behaviour.md`, Nothing into an `absent` chapter). Name in one line the Approach the ADR would have, and put it into the hand-off, one line per candidate: "`arc42-setup`: Revise, scaffold chapter 4, Approach candidate: confirm orders from the provider's webhook (ADR-05)". Asked for chapter 4 alone, say that the unit records it `absent`, and run the candidate round only to fill that hand-off.

> **Where in chapters 5, 8 or 9 is confirming orders from the webhook worked out?**
> Approach 2 of 2 · step 4 of 4: Details · Solution Strategy › SA-02 Confirm orders from the provider's webhook — [docs/04-solution-strategy.md:19](/work/shop/docs/04-solution-strategy.md#L19)
>
> ➡️ **ADR-05** Confirm orders from the provider's webhook, never from the browser redirect (proposed)
>
> Source: the ADR written in this run, [docs/09-architecture-decisions.md:58](/work/shop/docs/09-architecture-decisions.md#L58).
>
> **Yes**, or name the block or concept that holds the detail.

**Chapter 4 alone** (the user asks for the solution strategy): first one numbered candidate round, picked by "Would a newcomer need this to understand the system?": ADRs not yet linked from chapter 4 whose effect is broad and touches a ranked goal or a constraint, approaches the architect names, chapter 4 candidates handed in (from `arc42-purpose`: solution text moved out of the Why), and in brownfield the sweep's `link` results. Each with its source and your proposal: **Approach** (with the goals it would serve), **concept** (→ `arc42-concepts`, a rule several blocks follow) or **nothing**. Ask: "Keep, drop or change each." Then refine each kept one, ordered by the best-ranked goal it serves.

- **Serves:** propose the QG and CON ids from the linked ADRs' Winning goals and from what the architect said; never an id that 1.2 or chapter 2 lacks.
- **Why:** propose one sentence naming the mechanism, in the architect's words. A generic Why ("We use a modern, secure payment architecture") fails the swap test: name the missing mechanism and propose a concrete sentence once; without a fact, the Why is an Open point (`references/form.md` section 6).
- **Details:** propose the ADR, block (`bb-<key>`) or concept (`concept-<slug>`) links that hold the detail, each ADR's Status word after its link when it is not `accepted`. With no home in chapter 5, 8 or 9: propose a `proposed` ADR for it, or an Open point. On yes, pause the Approach with its settled stages kept, refine and write that ADR along step 2 (without step 3 for it), then resume the Approach at Details, linking the new ADR with `proposed`.

After the last stage, go to "Write and verify" for this Approach (one block in its place in the order), then start the next.

**Done when** every ADR added or changed has its Approach written or the user declined it, every kept chapter 4 candidate is written or dropped, every Approach serves existing ids only and links its detail, and no Approach restates an ADR.

### 4. Closing pass

One numbered round, each item with your proposal: decisions that overlap or are one decision; ADRs that contradict each other; ADRs whose Winning goal is not ranked in 1.2; bad consequences the architect accepted (each a risk line for `arc42-risks`); ranked goals served by no Approach (CR-SOL-08: an Approach to add, or the goal is met elsewhere; not asked while chapter 4 is `absent`); *Details* links to superseded, deprecated or rejected ADRs (CR-SOL-06: re-point to the successor); Approaches whose *Serves* lacks a linked ADR's Winning goal (CR-SOL-07). A ranked goal the architect says needs no Approach keeps its CR-SOL-08 info finding: it is a reminder, not an error. Then print the hand-off list.

**Done when** every item is answered, its change written, and the hand-off list printed.

## Update

Read the user's request as one or more operations; when it is open ("review the decisions"), run **sharpen**.

| Operation | Rule |
|---|---|
| add | Create steps 1 to 3 for the new decision, with the next free id. |
| status change | `proposed` → `accepted` on the architect's word, or → `rejected: <one-line reason>` (the reason from the architect); `accepted` → `deprecated`. Date: today's or the architect's day. Only the Status and Date rows change, and in the same write the Status word after the ADR's link in every Approach (`references/form.md` section 6). |
| supersede | A new ADR along the Refinement order, with the next free id, its body starting "Supersedes ADR-nn." with a link. In the same write the old ADR gets Status `superseded`, Superseded by and Date; its body stays (`references/form.md` section 3); every Approach linking the old ADR is re-pointed to the new one (section 6). |
| edit a `proposed` ADR | One stage changes; ask again every stage after it. |
| amend an `accepted` ADR | Only to settle one of its Open points: the Open point is replaced by the fact the architect gives, along its stage; every other word, the Status and the Date stay. When the fact changes the chosen option, the Winning goal or a reason, propose **supersede** instead. |
| sharpen | When chapter 9 or 4 is not in the strict form, the first write only restructures it: field rows added from what each ADR or Approach already states, fixed anchors beside the existing ones, adopted ids kept, no wording changed. On an ADR page (`references/form.md` section 7): the id added to the title from the file-name number at its width (`0007-…` → `ADR-0007`), or numbered in date order for `yyyymmdd` names (ties by file name), and fields in another form (`:adr-status:` attributes, front matter, a `## Status` section) moved into the field rows; a header partial that renders the old fields goes to `user` in the hand-off. A summary table in chapter 4 becomes one block per row, its text kept. Then run the eight questions of `references/companion/no-boilerplate.md` on chapter 9 and refine each `proposed` ADR along the Refinement order, quoting its current text and each sentence a question flagged. An `accepted` ADR's body is never rewritten: a finding on it becomes a proposal to supersede it, or a hand-off line; only its Open points are settled in place (amend). Then refine each Approach along its Refinement order the same way. End with the closing pass. |

**Anti-patterns** (fix each on its stage, with a proposal):

| Anti-pattern | Fix |
|---|---|
| A topic as title ("Database choice") | Propose the decision as an imperative phrase. |
| One option only | Ask which others were considered; none named → Open point. |
| A Decision with no losing goal | Ask what was given up and the Guarantee the losing goal keeps (Create step 2, Winning goal). |
| Consequences without a downside | Ask what got worse or harder. |
| An ADR for a reversible detail | Propose one sentence in its block or concept, or dropping it. |
| A changed `accepted` ADR | Propose a superseding ADR. Settling its Open point is an amendment, not a change. |
| Filler ("after careful consideration of all options") | Delete it; every sentence names a fact of this system. |
| Chapter 4 that repeats ADR text, or holds a table of technologies | One Approach block per mechanism, its Why in a sentence of its own, the detail linked. |
| An Approach that serves a goal 1.2 lacks | Drop the id from Serves; hand the goal to `arc42-quality-goals`. |

Keep what is already right; a rewrite changes the words only where an anti-pattern sits.

**Done when** every requested operation is written, and after a sharpen every `proposed` ADR and every Approach passes every anti-pattern or the user declined the rewrite.

## Subsystem

A subsystem's chapter 9 holds decisions whose scope is this subsystem only (`references/form.md` section 5).

- A decision touching more than one subsystem or a level-1 boundary goes into the hand-off for the System documentation.
- Knowingly deviating from a system constraint, concept or ADR is a local ADR with Deviates from linking the system item; its Context names the item and why this subsystem deviates.
- A Winning goal is a goal the subsystem's 1.2 lists.
- An Approach serves only the goals the subsystem's 1.2 lists (CR-SOL-03) and constraints of its own or of the System documentation, linked across repositories.
- When the System documentation cannot be reached, ask the user for the link and say it stays unverified (CR-LNK-08).

**Done when** every local ADR meets the Create done-conditions and every system-wide decision is in the hand-off.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the form of `references/form.md`, for each change to chapter 9 or 4: one ADR, one Approach, a status change with the Approaches it touches, a supersede pair with its re-pointed Approaches, the restructure, or a closing-pass change. Your own parts:

- **ADR pages:** with `adr_pages`, one ADR is a new page in the ADR folder plus its index link and, under Antora when the navigation file lists the ADR pages, its navigation entry (`references/form.md` section 7).
- **Check:** CR-QG-12 (no Winning goal) is expected on an ADR that traded no goal. CR-SOL-08 is asked in the closing pass.

**Done when**, per write, besides the shared conditions: no CR-LNK-12 is left for an ADR page you wrote.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-setup`: "Revise, scaffold chapter 4" with the Approach candidates, one line each, when the unit records chapter 4 `absent`; "Revise, scaffold chapter 9" with the kept decisions, one line each, when it records chapter 9 `absent`.
- `arc42-constraints`: a "decision" that turned out to be imposed from outside, with who imposed it; a driving force imposed from outside, named while 1.2 holds no ranked goal, with the ADR it drives.
- `arc42-quality-goals`: a Winning goal the architect named that 1.2 lacks; a driving force that is a quality the system must have, named while 1.2 holds no ranked goal, with the ADR it drives; ADRs to review after a re-rank.
- `arc42-quality-scenarios`: a Confirmation that names a fitness function or scenario that does not exist yet.
- `arc42-views`: a decision that changes a building block, an interface or a deployment node.
- `arc42-concepts`: candidates that are rules, not choices.
- `arc42-decisions` in the System documentation: decisions whose scope is the whole system, when run in a Subsystem documentation.
- `arc42-risks`: next by default; one line per accepted bad consequence, *cause → consequence, source link* (the ADR).
- `user`: a site part that renders ADR fields in another form (an Antora header partial reading `:adr-status:`), after Sharpen moved them into field rows.
