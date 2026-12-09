---
name: arc42-concepts
description: Select, write and maintain the cross-cutting concepts of an arc42 document (chapter 8), the rules several building blocks of this system follow, each with how it works here, why, its limits and the blocks it applies to; also the optional domain model. Use when the user talks about cross-cutting concepts, Querschnittskonzepte, conventions across components, the domain model, or how error handling, persistence, security, logging, retries or transactions work in this system, or wants chapter 8 written. A choice among options is a decision for arc42-decisions.
---

# arc42-concepts

Selects, writes and maintains the **Concepts** of one Documentation unit in chapter 8: the rules several building blocks of this system follow, each with the rule as it works here, why it is needed, where it stops working and which blocks follow it. You find candidates in the system's own evidence and propose them; the architect decides which matter and supplies every rule, reason and limit you cannot show from the document or the code.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking, refine one Entry at a time) bind every step here.

**Files this skill may touch:** the page holding chapter 8, and `arc42.yml` when the detection procedure ran. Chapter 12 term rows are written only by `arc42-glossary` Capture. Every other chapter is read, never written: a change it needs goes to the hand-off.

## Rules for every Concept

- **Selection, never a menu.** `references/arc42/en/concept-topics.md` is a checklist you scan the evidence against. Never show it, never list its topics, never offer a topic as a choice. A candidate needs evidence from this system: the same rule in several chapter 5 blocks, an ADR consequence many blocks follow, a quality goal or scenario that needs a mechanism, a code pattern repeated across modules (brownfield), or the architect naming it. A topic that found no evidence is not mentioned.
- **The architect picks by a named criterion:** *specific* (another system would do it differently) or *risky* (getting it wrong breaks a ranked goal or a Major stakeholder's expectation). Name the criterion each candidate meets.
- **The boundary** (arc42 Tip 8-9). A candidate that needs no explanation and has no Limits is a decision. Say so in one line, "PostgreSQL for all data is a choice: → `arc42-decisions`.", put its draft ADR title into the hand-off (none when an ADR of chapter 9 already records the choice: name that ADR instead), and go to the next candidate. A rule only one block follows belongs in that block's entry (hand-off to `arc42-views`) or is a decision.
- **Every concept is specific.** Its rule says what a developer of this system does, and is false for another system: "Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.", never "Logging is important for troubleshooting."
- **Never invented.** Every rule, Why and Limits comes from the architect, or from the document or repository evidence you showed and the architect confirmed. One the architect cannot supply is an Open point in its place (`references/form.md` section 3).
- **Link, don't paste.** Code is a link to an example, or a short snippet that shows the rule. Never paste configuration (a logger's YAML, a retry policy file) into a concept: link the file. When a code comment or an ADR consequence already says the rule for one file or one decision, the concept adds only the fact they lack: the rule holds for every block it names. Write that scope in one sentence, and let the Why link the ADR (and the code) instead of echoing its reasoning or its wording.
- **Ids.** The anchor `concept-<slug>` is fixed when the concept is first written and never renamed. A renamed, merged or split concept keeps every old anchor as an alias, forever (`references/form.md` section 5).

The form, both formats, with the AsciiDoc roles, the Open points, the domain model and the aliases, is in `references/form.md`.

## The Entry and its Refinement order

One Concept is one **Entry**:

| # | Stage | Ask for | Never accept | Question |
|---|---|---|---|---|
| 1 | **Name** | the concept's name, a noun phrase naming the rule; it fixes the slug and anchor `concept-<slug>` | an arc42 topic alone ("Logging") | "What do we call the rule behind <topic>?" |
| 2 | **Applies to** | the blocks that follow the rule, as `bb-` links, or `label:concept.whole-system` | a free name ("backend services"); one block only without asking (CR-CPT-04) | "Which blocks follow <concept>?" |
| 3 | **Rule** | what a developer of this system does, as it works here | general advice; a rule that fits any system | "What does a developer here do under <concept>?" |
| 4 | **Why** | the force in this system that makes the rule necessary | "best practice", "for maintainability" | "Why does this system need <concept>?" |
| 5 | **Limits** | where the rule stops working, and what is done there instead | "none" (then it is a decision: the boundary) | "Where does <concept> stop working, and what is done there?" |
| 6 | **Code** | optional: a link to an example in the code, or a short snippet | pasted configuration | "Where in the code does <concept> show best?" |

A block that *Applies to* needs and chapter 5 lacks goes to the hand-off for `arc42-views`; the concept links only blocks that exist, or waits.

## 0. Orient, without questions

1. Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4).
2. Through the chapter map, read 1.1, 1.2 (goal ids and ranks), 1.3 (Major stakeholders), chapter 5 (blocks, their `bb-` anchors, Responsibilities and Why refined), chapter 8 (concepts, anchors and aliases), chapter 9 (ADRs and their consequences), chapter 10 (scenarios and their States) and chapter 12 (terms). In a Subsystem documentation, also read the System documentation's chapter 8, reached as `skill-behaviour.md` says.
3. Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop. Then run "Resume first" for chapter 8.
4. In brownfield (the repository holds code beside the documentation), start the background sweep of `references/companion/evidence-sweep.md` as the caller `arc42-concepts`.
5. Load the glossary as `skill-behaviour.md` "Load the glossary" says.
6. Choose the mode:

   | Found | Mode |
   |---|---|
   | no arc42 unit at all | none: hand off to `arc42-setup` and stop |
   | the user asks to add, edit, rename, merge, split or remove a concept | **Update** |
   | chapter 8 Not yet written or holds no concept | **Create** |
   | chapter 8 holds concepts, or is not in plugin form (CR-SET-06) | **Update** (sharpen, when the request is open) |
   | `mode: subsystem` | **Subsystem**, then Create or Update as above |

**Done when** the Why is found, the Open points of chapter 8 were offered (or none exist), the sweep is started in brownfield, the glossary is loaded (or its fallback is planned), every existing `concept-` anchor and alias is noted, and the mode is chosen.

## Create

### 1. Candidate round

Scan the evidence against the checklist (Rules, Selection). Your first content message is one numbered round of candidates, each with its evidence quoted or linked and the criterion it meets, before any open question:

> From your documentation and code I propose these candidates. Keep, drop or change each:
>
> | # | Candidate | Evidence | Criterion |
> |---|---|---|---|
> | 1 | Idempotent payment calls | ADR-05's consequence "the provider retries webhooks"; `services/payment/src/provider-client.ts` and `services/ordering/src/webhook.ts` both send an idempotency key | risky: a double charge |
> | 2 | Order state changes through one state machine | Ordering's *Why refined* names three sources of state changes | specific |
>
> Which matter because they are specific to this system, or risky?

Put each candidate that is a choice among options, with no rule to explain, into the round already marked as a decision ("→ `arc42-decisions`"). With no evidence for any candidate, name the places you looked and ask: "Chapter 5 shows no rule two blocks share, and no ADR consequence binds several blocks. Which rule does a developer of this system follow that a developer elsewhere would not?"

**"The usual concepts."** When the architect asks for topics without evidence ("and security, logging, persistence"), answer each in one line: no evidence for a rule several blocks follow, and the question "Which rule does a developer of this system follow for <topic> that a developer elsewhere would not?". A generic reply ("we use standard logging") is challenged once, as "Generic answers" below says, here in the candidate round. A reply that names a choice ("PostgreSQL for all data") is a decision: the boundary. A topic gets a candidate only from a concrete answer; otherwise it is dropped. Never write a concept for a topic without evidence.

Order the kept candidates: the riskiest first.

**Done when** the user kept, dropped or changed every candidate, each decision candidate is noted for the hand-off, and every topic asked for without evidence was answered or dropped.

### 2. Refine and write one Concept at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`, along the Refinement order above, one stage per message:

> **Why does this system need the order state machine?**
> Concept 2 of 2 · step 4 of 6: Why, then Limits, Code · Cross-cutting Concepts › Order state machine — [docs/08-concepts.md:31](/work/shop/docs/08-concepts.md#L31)
>
> ➡️ Three sources change an order (the customer, the **Payment provider**'s webhook, the **Warehouse**), and their races caused most defects.
>
> Source: 9 of the last 12 order bugs are labelled `race`, [docs/known-issues.md:4-15](/work/shop/docs/known-issues.md#L4); You said: "every double shipment came from two updates at once".
>
> **Yes**, or name the force that makes the rule necessary.

- **Name:** propose the name from the candidate; show the anchor it fixes (`concept-order-state-machine`).
- **Applies to:** propose the blocks from the evidence as links to their `bb-` anchors. One block only: ask whether the rule belongs in that block's entry or is a decision before writing it.
- **Rule:** propose a concrete rule from what you read (the code pattern, the ADR consequence), naming the key, value or call it uses.
- **Why and Limits:** link the ADR, goal, scenario or partner the evidence names, and propose only what it does not already say: the force in this system behind it (a retry, a race, a partner's behaviour), never a sentence of the source reworded. "[ADR-03](…) puts the slot first." plus the new fact, not "ADR-03 chose this so that a member never pays for a slot someone else holds." When the architect says the rule has no Limits and needs no explaining, apply the boundary: the candidate goes to `arc42-decisions`, nothing is written. When the architect does not know the Limits yet ("I don't know yet"), the stage is an Open point.
- **Code:** propose the file the evidence came from as a link. A snippet only when the code shows the rule in a few lines.

After the last stage, go to "Write and verify" for this concept, then start the next. In Update the stage header is "**Concept <name> · <stage>**".

**Generic answers** (`skill-behaviour.md`, Challenge a generic answer once). "We use standard logging", "security best practices" or a Why that fits any system fails the swap test. Ask once what a developer of this system does differently because of it, proposing one concrete rule from what you read; with no evidence for one, ask the open question without a proposal. When the architect confirms, go on. When the architect still has no fact, the stage becomes an Open point; a Name or Rule without a fact means the concept is not written and the candidate is dropped. Never write the generic answer.

**Done when** every kept candidate is written with each stage answered or an Open point, or was handed across the boundary or dropped; every written concept's *Applies to* names known blocks or the whole system.

### 3. Closing pass

One numbered round, each item with your proposal:

- concepts that overlap or should be merged or split (the surviving concept keeps the old anchors as aliases);
- concepts that apply to one block only (CR-CPT-04): move into the block's entry, or a decision;
- grouping, once there are more than about seven concepts (`references/form.md` section 1);
- the domain model, when several blocks share domain objects and none exists yet (section "Domain model").

Then print the hand-off list.

**Done when** every item is answered, its change written, and the hand-off list printed.

## Domain model

Optional, and only when several blocks share domain objects. Propose it in the candidate round or the closing pass, never by default.

1. Ask for the architect's picture first, as `references/companion/sketch-intake.md` says: transcribe the sketch or description into D2, read it back with the run command's `d2 read-back`, and confirm every shape and edge.
2. Every shape's label is a chapter 12 term. A label chapter 12 does not define is a new term for `arc42-glossary` Capture, and the confirmed read-back is its seam: Capture proposes the row there, so it is written before the diagram is. A definition Capture left weak goes to the hand-off for `arc42-glossary`.
3. Draw by `references/companion/d2-practice.md` and the form in `references/form.md` section 4. The rule paragraph says how the terms relate; definitions stay in chapter 12.
4. Then the Why, Limits and *Applies to* stages as for any concept, and "Write and verify".

**Done when** every shape and edge was confirmed by read-back, every label's first line is a chapter 12 term, and the concept is written.

## Update

Read the user's request as one or more operations; when it is open ("review the concepts"), run **sharpen**.

| Operation | Rule |
|---|---|
| add | Create steps 1 and 2 for the new concept. |
| edit | One stage changes; ask again every stage after it. |
| rename, merge, split | On request only. The surviving concept keeps its anchor first; every old anchor stays as an alias (`references/form.md` section 5). |
| remove | An unused concept is deleted, never marked Not applicable. Its anchor moves as an alias to the concept that takes over its role; otherwise the links to it go to their page owners in the hand-off. |
| sharpen | When chapter 8 is not in plugin form, the first write only restructures it (`references/form.md` section 6). Then run the eight questions of `references/companion/no-boilerplate.md` on chapter 8, and refine each concept along the Refinement order, quoting its current text and each sentence a question flagged. End with the closing pass. |

**Anti-patterns** (fix each on its stage, with a proposal):

| Anti-pattern | Fix |
|---|---|
| A topic heading with general advice ("Security: we follow best practices") | Ask for the rule a developer of this system follows; none → removed in the closing pass. |
| A concept per arc42 topic | Keep only those with evidence; merge or drop the rest. |
| Pasted configuration (CR-BP-07) | Link the file; keep only the rule it implements. |
| A domain model that restates chapter 12's definitions | Cut the definitions; keep how the terms relate. |
| A concept with no Limits that is really a decision | Apply the boundary: hand it to `arc42-decisions`. |

Keep what is already right; a rewrite changes the words only where an anti-pattern sits.

**Done when** every requested operation is written, every `concept-` anchor present before the run is still present (as the fixed anchor or an alias), and after a sharpen every concept passes every anti-pattern or the user declined the rewrite.

## Subsystem

Local concepts only (`references/form.md` section 7). A system concept is linked, never restated: a chapter 8 of only link lines (one per system concept, with what is local) is in form, so Sharpen never copies a system concept into it. A deviation from a system concept is a local ADR with *Deviates from*: its draft ADR title goes to the hand-off for `arc42-decisions`. A local concept that looks system-wide goes into the hand-off for the System documentation. When the System documentation cannot be reached, say so and go on with the local concepts.

**Done when** every local concept meets the Create done-conditions, and every deviation and system-wide concept is in the hand-off.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the form of `references/form.md`, for each change to chapter 8: one concept, an edit, a rename, merge, split or removal, the restructure, or a closing-pass change. Your own parts:

- **Draft:** every lead word goes through its Label key too.
- **Diagram:** after writing the domain model's diagram, run the run command's `d2 <page>` and fix every validate error before the check.
- **Check:** CR-CPT-04 is info: take each into the closing pass instead of fixing it at once.

**Done when**, per write, besides the shared conditions: no file other than the chapter 8 page (and `arc42.yml` after detection) changed.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-views`: a block the *Applies to* of a concept needs that chapter 5 lacks; a rule only one block follows, for that block's entry.
- `arc42-concepts` in the System documentation: local concepts that look system-wide, when run in a Subsystem documentation.
- `arc42-decisions`: next by default; candidates that are decisions, as draft ADR titles; deviations from a system concept.
- `arc42-risks`: a Limit with a consequence for a ranked goal and no measure, one line, *cause → consequence, source link*.
- `arc42-glossary`: a domain model term whose definition Capture left weak.
- `arc42-check`: after the hand-offs above are done.
