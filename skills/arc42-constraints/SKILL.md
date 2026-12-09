---
name: arc42-constraints
description: Find, write and sharpen the architecture constraints of an arc42 document (chapter 2): fixed restrictions imposed from outside the team, such as mandated hardware, platforms, deadlines, budgets, laws, standards and conventions. Use when the user talks about constraints, restrictions, mandates, given technology or Randbedingungen, wants chapter 2 written, or wants a constraint added, changed or lifted.
---

# arc42-constraints

Finds, writes and maintains the **Architecture constraints** of one Documentation unit in chapter 2: the fixed restrictions imposed on the architecture from outside the team's decision authority, each with who imposed it, why, and what it costs the architecture. It runs before `arc42-quality-goals`, so that no goal is proposed for what a constraint already settles.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking, refine one Entry at a time) bind every step here.

**Files this skill may touch:** the page holding chapter 2; `arc42.yml` when the detection procedure ran; after a *From subsystems* promotion the user accepted, the chapter 2 of each subsystem in reach.

## Rules for every constraint

- **Imposed, not chosen.** A constraint is imposed by law, a customer, the organisation, a partner system or a deadline. A choice the team made and could revisit is an architecture decision: write nothing, and hand it to `arc42-decisions` as a draft ADR title. A belief nobody imposed is an assumption: write nothing, and hand it to `arc42-risks` as a risk to check. Say which in one line, then move on.
- **No consequence, no constraint.** A constraint that changes no decision is not written. Name it once and drop it.
- **Link, don't copy.** A policy, contract or standard is linked from Background, never copied.
- **Categories**, in this order: Technical (hardware, platforms, mandated products and frameworks, partner interfaces), Organisational (process, schedule, budget, team, skills, release and approval gates), Legal and regulatory (law, contracts, data protection, standards, certification), Conventions (coding, naming, versioning, documentation).
- **Ids.** `CON-<n>`, numbered across all categories, anchor `con-01`. Never renamed, never reused while visible: the next free id is the highest CON id present plus one, the Lifted constraints included. Moving a constraint to another category keeps its id.
- **Shapes** lists the ADRs and quality goals the constraint shapes, or `—` until one does. The link is stored only here.

The exact form, both formats, is in `references/form.md`.

## The Entry and its Refinement order

One constraint is one **Entry**. Its stages, one per message:

1. **Constraint**: one short sentence stating the restriction, and its category. Question: "Is this the constraint, and is it <category>?"
2. **Imposed by**, the gate: who imposed it, or did the team choose it; does the team know it, or assume it? A choice or an assumption ends the Entry here (Rules). Question: "Who imposed <constraint> on you, or did the team choose it?"
3. **Background**: why it exists, with a link to its source document where one exists. Question: "Why does <constraint> exist?"
4. **Consequence**: what the architecture cannot do or choose because of it, and what that costs. No answer: propose dropping it (Rules). Question: "What can't you do because of <constraint>?"
5. **Negotiable**: `fixed`, or `negotiable` and with whom. Question: "Could <constraint> be negotiated, and with whom?"
6. **Shapes**: the ADRs of chapter 9 and the goals of 1.2 it shapes, proposed from their text; `—` when none does yet. Question: "Which decisions and goals does <constraint> shape?"

## 0. Orient, without questions

1. Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4).
2. Through the chapter map, read 1.1 (deadlines and budgets in Success, rules named in the Why), 1.3 (restrictions in Concerns), chapter 2, chapter 9 (ADRs and their ids, for Shapes and for decisions posing as constraints), and 1.2 (goal ids). In a Subsystem documentation, also read the System documentation's chapter 2, reached as `skill-behaviour.md` says. In a System documentation, find its subsystems as "From subsystems" step 1 of `skill-behaviour.md` says, and read the chapter 2 of each one in reach.
3. Read 1.1 for the Why gate of step 5 first: when it stops the run, start no sweep. Otherwise start the background repository-evidence sweep: follow `references/companion/evidence-sweep.md`, including its category 7. Continue while it runs.
4. Note the **next free id**, and the hand-offs in the conversation from `arc42-purpose`, `arc42-stakeholders`, `arc42-quality-goals` or `arc42-quality-scenarios` that name constraints.
5. Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop. Then run "Resume first" for chapter 2.
6. Load the glossary as `skill-behaviour.md` "Load the glossary" says.
7. Choose the mode:

   | Found | Mode |
   |---|---|
   | no arc42 unit at all | none: hand off to `arc42-setup` and stop |
   | chapter 2 Not yet written or holds no constraint | **Create** |
   | chapter 2 holds constraints | **Update** |
   | `mode: subsystem` | **Subsystem**, then Create or Update as above |

**Done when** the Why is found, the Open points of chapter 2 were offered (or none exist), the mode is chosen, the next free id is known, the sweep is started (or its fallback is planned), and the glossary is loaded (or its fallback is planned).

## Create

### 1. Propose a candidate table

Your first message is the candidate table, before any question. One row per candidate, with its proposed category and source: sweep findings, 1.1, 1.3, and the hand-offs. Propose every repository finding as "imposed, or your choice?", never as a fact. Ask: "Keep, drop or change each." The table is a numbered round (`skill-behaviour.md`, Message rules): at most 7 rows per message, each source a link, a longer list split into parts headed "Part <n> of <m>".

> From your repository I propose these candidates. Keep, drop or change each:
>
> | # | Candidate | Category | From |
> |---|---|---|---|
> | 1 | Runs on a Raspberry Pi 4 | Technical | `ci/matrix.yml`, `docs/hardware.md` (imposed, or your choice?) |
> | 2 | CE marking under the Machinery Directive | Legal and regulatory | `CE/checklist.md` |
> | 3 | First sale by the end of 2027 | Organisational | 1.1 Success |

In a System documentation with subsystems in reach, run *From subsystems* (below) right after this step.

**Done when** the user kept, dropped or changed every candidate.

### 2. Catch missing constraints

One numbered round, each item with a proposed answer from the evidence ("none found" is a fine proposal). The unpopular ones (deadline, budget, contracts, law) are rarely volunteered, so ask every item:

1. What must every system in your organisation follow (platform, language, data centre, approval process)?
2. Is there a fixed deadline, budget or team size?
3. Which process, approval or release gates apply?
4. Which law, contract, data protection rule or industry standard applies?
5. Which hosting or operations platform must you use?
6. Which partner interfaces can you not change?
7. What skills do the people who will maintain it have?

**Done when** every item is answered and every constraint it named is kept or dropped.

### 3. Refine and write one constraint at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`, along the Refinement order above. Take fixed constraints with the largest consequence first. After the last stage, go to "Write and verify" for this constraint, then start the next.

> **Who imposed the Raspberry Pi 4 on you, or did the team choose it?**
> Constraint 1 of 4 · step 2 of 6: Imposed by, then Background, Consequence, Negotiable, Shapes · Architecture Constraints › Technical constraints › Raspberry Pi 4 — [docs/02-architecture-constraints.md:14](/work/cocktail/docs/02-architecture-constraints.md#L14)
>
> ➡️ Imposed by the product owner: the Pods' mechanics are built around the Pi 4's GPIO layout.
>
> Source: the CI matrix builds only for the Pi 4, [ci/matrix.yml:3-8](/work/cocktail/ci/matrix.yml#L3); the hardware notes fix its GPIO pins, [docs/hardware.md:21](/work/cocktail/docs/hardware.md#L21).
>
> **Yes**, or tell me the team chose it.

**Generic answers.** A Consequence such as "we have to be careful with data" or a Background such as "company policy" rules nothing out and fits any system. Challenge it once, as `skill-behaviour.md` says, naming what is missing (what the architecture cannot do or choose; which policy, with its link) with a concrete proposal: "'Careful with data' rules nothing out. What can't the shop do because of GDPR? I propose: personal data stays in EU data centres." When the user still has no fact, Background or Negotiable becomes an Open point; a constraint whose Consequence stays unknown is not written (no consequence, no constraint).

**Done when** every kept candidate passed the gate and was written with all its stages (each as text or an Open point, the Consequence always as text), or went to the hand-off, or was dropped.

### 4. Closing pass

One numbered round: constraints that overlap, contradict each other, or turn out to be one; ADRs of chapter 9 that look shaped by a constraint but are not in its Shapes. Then print the hand-off list.

**Done when** every item is answered and its change written.

## Update

Read the user's request as one or more operations; when it is open ("review the constraints"), run **sharpen**. In a System documentation with subsystems in reach, run *From subsystems* (below) before the first operation.

| Operation | Rule |
|---|---|
| add | Create steps 1–3 for the new constraint, with the next free id. |
| edit | One stage changes; the id stays; ask again every stage after it. |
| lift | A constraint that no longer holds moves to the Lifted constraints list, with the date and a one-line reason; its id stays. ADRs in its Shapes go to `arc42-decisions` for review. |
| sharpen | When chapter 2 is not in the strict form, the first write only restructures it (rows into category sections, ids added, no wording changed). Then run the eight questions of `references/companion/no-boilerplate.md` on chapter 2, and refine each constraint along the Refinement order, quoting its current text and each sentence a question flagged on every stage, with a proposed rewrite where an anti-pattern sits. End with the closing pass. |

**Anti-patterns** (fix each on its stage, with a proposal):

| Anti-pattern | Fix |
|---|---|
| A team decision posing as a constraint ("We use PostgreSQL") | Ask the gate; if chosen, hand it to `arc42-decisions` as a draft ADR title. |
| No consequence | Ask what it rules out; with no answer, propose dropping it. |
| Vague ("must be secure", "modern technology") | Ask what exactly is imposed and by whom; a quality wish goes to `arc42-quality-goals`. |
| A copied policy or standard | Replace it with one sentence and a link. |
| An assumption ("the customer will provide the data") | Hand it to `arc42-risks` as a risk. |
| No Imposed by, or no `fixed` / `negotiable` | Ask who imposed it, and whether it can be negotiated. |

Keep what is already right; a rewrite changes the words only where an anti-pattern sits.

**Done when** every requested operation is written, and after a sharpen every constraint passes every anti-pattern or the user declined the rewrite.

## Subsystem

Chapter 2 of a Subsystem documentation opens with the line that inherits the System documentation's constraints, then holds only local constraints with ids of their own (`references/form.md` section 3). Never copy a system constraint.

- A constraint that looks system-wide goes into the hand-off for the System documentation; write it here only if the user wants it now.
- Knowingly deviating from a system constraint is a local ADR with *Deviates from*: hand it to `arc42-decisions`.
- When the System documentation cannot be reached, ask the user for the link and say it stays unverified (CR-LNK-08).

**Done when** the inherit line is set and every local constraint meets the Create done-conditions.

## From subsystems (System documentation)

Follow "From subsystems" in `skill-behaviour.md` (ADR 0022). Run in a System documentation with subsystems in reach:

- **Candidates:** each restriction that two or more subsystems state as their own local constraint, quoting each with its id and source (unit, page, line), and naming where Imposed by, Background or Consequence differ. The same restriction in other words counts. A restriction the system's chapter 2 already holds, while a subsystem in reach still states its own, is a candidate for the lift only.
- **Promote:** the restriction is refined along the Refinement order above, gate included, and written in the system's chapter 2 with the system's next free id.
- **Lift each copy, in the same write:** in each subsystem in reach that stated it, move its constraint to that subsystem's Lifted constraints list, with today's date and the reason "now system-wide: <link to the system constraint>". Its CON id and anchor stay visible and are never reused; the subsystem's other ids do not change. ADRs in the lifted constraint's Shapes go to `arc42-decisions` in that subsystem, to cite the system constraint.
- Each subsystem out of reach, with the promoted constraint, goes into the hand-off.

> 1. Both Ordering (`docs/ordering/02-architecture-constraints.md:14`, CON-02: "Personal data stays in EU data centres") and Payment (`docs/payment/02-architecture-constraints.md:11`, CON-01: "Hosting only in the EU") state it. Ordering names GDPR, Payment the card scheme contract. Promote it?

**Done when** the *From subsystems* round of `skill-behaviour.md` is done, and every subsystem copy of a promoted constraint is lifted with its id visible, or was declined, or its subsystem is in the hand-off.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the strict form of `references/form.md`, for each change to chapter 2: one constraint, a lift, the restructure, or a closing-pass change. Your own part:

- **Check:** also for each subsystem a *From subsystems* lift changed.

**Done when**, per write, besides the shared conditions: no CR-CON finding of any severity is left.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-constraints` in the System documentation: constraints that look system-wide, when run in a Subsystem documentation.
- `arc42-constraints` in <subsystem>: for each subsystem out of reach, or whose lift the user declined, the promoted constraints to lift there with the reason "now system-wide: <link>", when run in the System documentation.
- `arc42-quality-goals`: next, when 1.2 is Not yet written; quality wishes found among the candidates; goals a new constraint settles or narrows, with the `CON-` id.
- `arc42-quality-scenarios`: constraints that set the Environment of a scenario ("CON-01: at most 4 GB RAM").
- `arc42-decisions`: team choices found at the gate, each as a draft ADR title ("Release with commitizen"); ADRs in the Shapes of a lifted constraint, for review; a subsystem's deviation from a system constraint.
- `arc42-risks`: assumptions found at the gate, one line each, *cause → consequence, source link*.
