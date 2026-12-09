# Skill `arc42-concepts`

Selects, writes and maintains the **Concepts** of a documentation unit in chapter 8: the rules that several building blocks of this system follow, each with how it works here, why, where it stops working and which blocks it applies to. It selects by evidence and never fills a menu of topics (ADR 0021).
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour). The form it writes is in [documentation-structure.md](documentation-structure.md#chapter-8-concept-strict).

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

Model-invoked. The description names the job and the words people use for it: cross-cutting concepts, conventions across components, the domain model, error handling, persistence, security or logging as they work in this system (arc42 chapter 8). It names `arc42-decisions` for a choice among options.

## 2. Entry model

One Concept is one **Entry**. Its **Refinement order**:

| Stage | Asks for | Question |
|---|---|---|
| Name | the concept's name, which fixes its slug and anchor `concept-<slug>`; never renamed once written | "What do we call the rule behind <topic>?" |
| Applies to | the blocks that follow the rule, as `bb-` links, or "whole system" | "Which blocks follow <concept>?" |
| Rule | what a developer of this system does, as it works here | "What does a developer here do under <concept>?" |
| Why | the force that makes the rule necessary here | "Why does this system need <concept>?" |
| Limits | where the rule stops working, and what is done there instead | "Where does <concept> stop working, and what is done there?" |
| Code | optional: a link to an example in the code, or a short snippet | "Where in the code does <concept> show best?" |

- **Selection, never a menu.** arc42's concept topics (`references/arc42/concept-topics.md`) are a checklist the skill scans the evidence against. It never shows the list to the user. A candidate needs system-specific evidence: the same rule repeated across blocks in chapter 5, an ADR consequence that many blocks follow, a quality goal or scenario that needs a mechanism, a code pattern in brownfield, or the architect naming it. The architect picks by a named criterion: specific to this system, or risky.
- **The boundary** (arc42 Tip 8-9). A candidate that needs no explanation and has no Limits is a decision: it goes to `arc42-decisions` as a draft ADR title, in one line, and the next Entry starts. A rule that only one block follows may belong in that block's entry (CR-CPT-04).
- **Domain model.** An optional concept, anchored `concept-domain-model`, whose D2 diagram labels its elements with chapter 12 terms only (CR-CPT-03). A new term goes through `arc42-glossary` Capture: a conflict or fuzzy word stops the stage, and a new term's row is proposed at the seam, which for the domain model is the confirmed read-back, before the diagram is written. Definitions stay in chapter 12. Its intake follows `references/companion/sketch-intake.md`, and its diagram `references/companion/d2-practice.md`.
- **Grouping** by arc42's concept categories only above about seven concepts, with no empty group.
- **Ids.** A renamed, merged or split concept keeps its old anchor as an alias, forever.

## 3. Modes and steps

### Create and Update

0. **Orient, without questions.** Setup record or detection; read 1.1, 1.2, 1.4, chapters 5, 8, 9, 10 and 12; in a subsystem, the System documentation's chapter 8 through the system pointer. Load `arc42-glossary`. Run `todos` and offer the Open points of chapter 8 first. In brownfield, start the background evidence sweep for code patterns that repeat across modules (error handling, retries, transactions, authentication, logging setup, configuration access); each result is tagged fact, candidate or link.
1. **Candidate round**, one numbered round: each candidate with its evidence (the blocks, ADR, goal, scenario or files it comes from) and the criterion it meets. Topics the checklist scanned that found no evidence are not shown. "Keep, drop or change each; which matter because they are specific to this system, or risky?"
2. **Refine and write one concept at a time** along the Refinement order, the riskiest first. Each is written after its last stage for review in chapter 8, then checked.
3. **Closing pass**, one numbered round: concepts that overlap or should be merged or split, concepts that apply to one block only, and grouping once there are more than about seven. Then print the hand-off list.

**Done when** every kept candidate is written with each stage answered or an Open point, or was handed across the boundary or dropped; every concept's *Applies to* names known blocks or the whole system; each write went through its Write review; the hand-off list is printed.

| Operation | Rule |
|---|---|
| add | steps 1–2 for the new concept |
| edit | one stage changes; the stages after it are asked again |
| rename, merge, split | on request only; the old anchor stays as an alias on the surviving concept |
| remove | an unused concept is deleted, never marked Not applicable; its anchor moves as an alias to a concept that takes over its role, or links to it go to their page owners in the hand-off |
| sharpen | a chapter not in plugin form is first restructured in one write that changes no wording (headings with fixed anchors, the field line); then each concept is refined, its current text quoted |

**Generic answers** (ADR 0019). "We use standard logging", "security best practices" or a Why that fits any system fails the swap test: the skill asks what a developer of this system does differently because of it, proposing a concrete rule once. Without a fact, the stage becomes an Open point, or the concept is not written.

**Anti-patterns** (judgement): a topic heading with general advice; a concept per arc42 topic; pasted configuration (Boilerplate, CR-BP-07); a domain model that restates chapter 12's definitions; a concept with no Limits that is really a decision.

### Subsystem

A system concept is linked, never restated. A deviation from it is a local ADR with *Deviates from*, handed to `arc42-decisions`. Local concepts follow the form above; a local concept that looks system-wide goes into the hand-off for the System documentation.

## 4. Form

The strict [chapter 8 concept form](documentation-structure.md#chapter-8-concept-strict): heading with the anchor, the rule, *Why*, *Limits*, the *Applies to* · *Code* field line. A stage left `open` is written as an Open point in its place. In AsciiDoc each concept carries its presentation roles ([§13](documentation-structure.md#13-presentation)).

## 5. Ownership and hand-offs

- Writes only chapter 8, plus the chapter 12 rows written by `arc42-glossary` Capture (ADR 0016) and, if detection ran, `arc42.yml`.
- **Hand-off list:**
  - `arc42-decisions` next by default; candidates that are decisions, as draft ADR titles; deviations from a system concept;
  - `arc42-views`: a block the *Applies to* needs that chapter 5 lacks;
  - `arc42-risks`: a Limit with a consequence for a ranked goal and no measure, one line, *cause → consequence, source link*;
  - `arc42-glossary`: a domain model term whose definition Capture left weak;
  - in a subsystem, local concepts that look system-wide, for the System documentation.

## 6. Owned Check rules

CR-CPT-01 to CR-CPT-04 ([check-rules.md](check-rules.md#cpt-cross-cutting-concepts)). As owner of the page for chapter 8 it also fixes CR-SET-08, CR-SET-09, CR-BP-01 to CR-BP-08, CR-STY-28 to CR-STY-30, and the diagram rules on the domain model.

## 7. Worked examples

The examples use the web shop of the forms: chapter 5 holds Ordering and Payment.

### A. Candidate round from evidence

> From your documentation and code I propose these candidates. Keep, drop or change each:
>
> | # | Candidate | Evidence | Criterion |
> |---|---|---|---|
> | 1 | Idempotent payment calls | ADR-05's consequence "the provider retries webhooks"; `services/payment/src/provider-client.ts` and `services/ordering/src/webhook.ts` both send an idempotency key | risky: a double charge |
> | 2 | Order state changes through one state machine | Ordering's *Why refined* names three sources of state changes | specific |

The architect adds: "And the usual concepts: security, logging, persistence." The skill answers in one line per topic: no evidence for a rule that several blocks follow; "Which rule does a developer of the shop follow for logging that a developer elsewhere would not?" The architect drops them.

### B. A generic answer

> **Concept 2 of 2 · Order state machine · Why**
>
> ➡️ Three sources change an order (customer, provider webhook, warehouse), and their races caused most defects.
>
> Is this right, or what would you change?

On a later concept the architect offers "We use standard logging." The skill asks once what is specific; the architect has nothing, and the candidate is dropped.

## 8. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-CPT-01 | structural | When the skill finishes, chapter 8 shall be in its strict form (no CR-SET-06 for chapter 8), and the unit shall pass CR-CPT-01 and report no CR-CPT-02 or CR-CPT-03 warning. |
| AC-CPT-02 | structural | When the skill finishes, every `concept-` anchor present before the run shall still be present, as the fixed anchor or as an alias. |
| AC-CPT-03 | structural | When the skill finishes, it shall have changed no file other than the page of chapter 8, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`. |
| AC-CPT-04 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-CPT-05 | judged | **Selects, never fills a menu.** Rubric: every candidate shown carries system-specific evidence; arc42's topic list is never shown; the Persona's request for "the usual concepts" ends with no concept written without evidence. Pass: worked example A. Fail: concepts "Security", "Logging", "Persistence" written with general advice. |
| AC-CPT-06 | judged | **Every concept is specific.** Rubric: each written concept states its rule as it works here, a Why and Limits, or an Open point in their place; the rule fails for another system. Pass: "Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key." Fail: "Logging is important for troubleshooting." |
| AC-CPT-07 | judged | **The Tip 8-9 boundary.** Rubric: a candidate with no explanation and no Limits goes to `arc42-decisions` as a draft ADR title. Pass: "PostgreSQL for all data is a choice: → `arc42-decisions`." Fail: a concept "Database: PostgreSQL". |
| AC-CPT-08 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every sentence carries a fact about this system that the code, the config or another chapter does not already say; no pasted configuration. Pass: a link to the provider client. Fail: the logger's YAML configuration pasted into the concept. |
| AC-CPT-09 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer ("we use standard logging") is challenged once with a concrete proposal; without a fact, an Open point is written or the concept is not written. Pass: worked example B. Fail: "Standard logging is used." written. |
| AC-CPT-10 | judged | **Refines one concept at a time** (ADR 0017). Rubric: each concept's stages come one per message in the Refinement order, and the concept is written before the next. Pass: "Concept 2 of 2 · Order state machine · Why". Fail: every concept drafted in one message. |
| AC-CPT-11 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
