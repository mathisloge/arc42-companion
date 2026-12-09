# Skill `arc42-constraints`

Finds, writes and maintains the **Architecture constraints** of a documentation unit in chapter 2: the fixed restrictions imposed on the architecture from outside the team's decision authority, each with who imposed it, why, and what it costs the architecture.
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Modes and steps](#3-modes-and-steps)
4. [Chapter 2 form](#4-chapter-2-form)
5. [Ownership and hand-offs](#5-ownership-and-hand-offs)
6. [Owned Check rules](#6-owned-check-rules)
7. [Worked examples](#7-worked-examples)
8. [Acceptance criteria](#8-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job: finding, writing and sharpening the architecture constraints of an arc42 document (chapter 2), including what people call restrictions, mandates, given technology or "Randbedingungen". It runs after `arc42-stakeholders` and before `arc42-quality-goals`, so that goals are not proposed for what a constraint already settles (ADR 0018).

## 2. Entry model

One constraint is one **Entry**. Its **Refinement order**:

| Stage | Content | Question, asked with a proposal |
|---|---|---|
| Constraint | one sentence stating the restriction, and its category | "Is this the constraint, and is it technical?" |
| Imposed by | who imposed it, and the gate: imposed or chosen, known or assumed | "Who imposed <constraint> on you, or did the team choose it?" |
| Background | why it exists, with a link to its source document where one exists | "Why does it exist?" |
| Consequence | what the architecture cannot do or choose because of it, and what it costs | "What can't you do because of it?" |
| Negotiable | `fixed`, or negotiable and with whom | "Could it be negotiated, and with whom?" |

- **The gate.** A choice the team made is an architecture decision, not a constraint: it is not written, and goes to `arc42-decisions` in the hand-off as a draft ADR title. A belief nobody imposed is an assumption: it is not written, and goes to `arc42-risks` as a risk to check. The skill says which, in one line, and moves on to the next Entry.
- **No consequence, no constraint.** A constraint that changes no decision is not written (arc42 FAQ C-2-3). The skill names it once and drops it.
- **Categories:** Technical (hardware, platforms, mandated products and frameworks, partner interfaces), Organisational (process, schedule, budget, team, skills, release and approval gates), Legal and regulatory (law, contracts, data protection, standards, certification), Conventions (coding, naming, versioning, documentation).
- **Ids:** `CON-<n>`, numbered across all categories, anchor `con-01`. Never renamed, never reused while visible in the document. Moving a constraint to another category keeps its id.
- **Link, don't copy.** A policy, contract or standard is linked from Background, never copied into chapter 2.

## 3. Modes and steps

### Create (chapter 2 Not yet written or holds no constraint)

0. **Orient, without questions.** Setup record or detection; read 1.4, 1.1, 1.3, chapter 2, chapter 9; in a subsystem, the System documentation's chapter 2 through the system pointer. Start the background repository-evidence sweep (`shared/companion/evidence-sweep.md`) for: licences of the project and its dependencies, language and runtime pins, the CI matrix, container base images, deployment targets and cloud provider, partner interface specifications, linters and formatters, commit and release conventions, `CODEOWNERS`, `SECURITY.md`, privacy and compliance files, domain standards. Load `arc42-glossary`.
1. **Propose a candidate table** before asking anything, one row per candidate with its proposed category and source: sweep findings, deadlines and budgets in 1.1's Success, constraints named by stakeholders' Concerns in 1.3, and hand-offs from `arc42-quality-goals` or `arc42-purpose`. Every repository finding is proposed as "imposed, or your choice?", never as a fact. "Keep, drop or change each."
2. **Catch missing constraints.** One numbered round, one item per category, each with a proposed answer from the evidence:
   - What must every system in your organisation follow (platform, language, data centre, approval process)?
   - Is there a fixed deadline, budget or team size?
   - Which process, approval or release gates apply?
   - Which law, contract, data protection rule or industry standard applies?
   - Which hosting or operations platform must you use?
   - Which partner interfaces can you not change?
   - What skills do the people who will maintain it have?

   The unpopular ones (deadline, budget, contracts, law) are rarely volunteered; the skill asks each of them.
3. **Refine and write one constraint at a time** along the Refinement order, fixed constraints with the largest consequence first. Each constraint is written after its last stage, for review in chapter 2.
4. **Closing pass**, one numbered round: constraints that overlap, contradict each other, or turn out to be one; ADRs in chapter 9 that look shaped by a constraint (proposed for the hand-off). Then print the hand-off list.

**Done when** every kept candidate passed the gate and is written with all five stages, or was moved to the hand-off or dropped; each constraint's write went through its Write review; the hand-off list is printed.

**Generic answers** (ADR 0019). A Consequence such as "we have to be careful with data" or a Background such as "company policy" fails the swap test: the skill names what is missing (what the architecture cannot do or choose; which policy, with its link) and proposes a concrete version once. Without a fact, the stage becomes an Open point; a constraint whose Consequence stays unknown is not written (no consequence, no constraint).

### Update (chapter 2 holds constraints)

| Operation | Rule |
|---|---|
| add | Create steps 1–3 for the new constraint |
| edit | one stage changes; the id stays; the stages after it are asked again |
| lift | a constraint that no longer holds moves to the Lifted constraints list with a one-line reason and date; its id stays visible and is never reused. ADRs citing it go to `arc42-decisions` for review |
| sharpen | when chapter 2 is not in the strict form, first one write that only restructures it (rows into category tables, ids added, no wording changed); then each constraint refined along the Refinement order, its current text quoted |

**Anti-patterns** (judgement, so Sharpen handles them, not `arc42-check`):

| Anti-pattern | Fix |
|---|---|
| A team decision posing as a constraint ("We use PostgreSQL") | Ask the gate; if chosen, hand it to `arc42-decisions` as a draft ADR title. |
| No consequence | Ask what it rules out; with no answer, propose dropping it. |
| Vague ("must be secure", "modern technology") | Ask what exactly is imposed and by whom; a quality wish goes to `arc42-quality-goals`. |
| A copied policy or standard | Replace with one sentence and a link. |
| An assumption ("the customer will provide the data") | Hand it to `arc42-risks` as a risk. |
| No Imposed by | Ask who imposed it. |

### Subsystem

A Subsystem documentation adds local constraints only; system-wide constraints apply without being restated ([documentation-structure.md](documentation-structure.md#4-chapters-per-unit)). A constraint that looks system-wide goes to the System documentation in the hand-off. Knowingly deviating from a system constraint is a local ADR with *Deviates from*, handed to `arc42-decisions`.

### *From subsystems* (System documentation)

ADR 0022. Run on a System documentation with Subsystem documentations in reach, Create and Update add one candidate round after step 1: each restriction that two or more subsystems state as local constraints, quoting each with its source (unit, page, line). A promoted constraint is refined and written in the system's chapter 2 like any constraint, so it has one home. In the same write the skill offers, for each subsystem in reach, to lift the subsystem's own constraint with the reason "now system-wide: <link to the system constraint>", so its id stays visible and is never reused; subsystems out of reach go into the hand-off.

## 4. Chapter 2 form

**Strict.** One section per category, in the order Technical, Organisational, Legal and regulatory, Conventions; a category with no constraint leaves no heading. Each section holds a short summary table, then one detail block per constraint, both in id order. A table holds only short cells, so it reads on GitHub, where Markdown tables have no column widths; Background and Consequence go into the detail block, as goal blocks do in 1.2.

| Part | Content |
|---|---|
| Summary row | `ID` (links to the detail block) · `Constraint` (a few words) · `Imposed by`: first the word `fixed` or `negotiable`, then who imposed it, and for a negotiable one with whom it can be negotiated · `Shapes`: links to the ADRs and quality goals it shapes, or `—` until one does |
| Detail block | the anchor `con-<nn>`, the id and the constraint as a bold line, then the fields Background (with a link to the source document) and Consequence |
| Lifted constraints | last in the chapter, under `label:constraints.lifted`: one line per lifted constraint, its id with its anchor, the constraint, the date and a one-line reason |

The Shapes link is stored only here, on the constraint's side. Labels by key: `section.2`, `constraints.technical`, `constraints.organisational`, `constraints.legal`, `constraints.conventions`, `constraints.id`, `constraints.constraint`, `constraints.imposed-by`, `constraints.shapes`, `constraints.background`, `constraints.consequence`, `constraints.lifted`. The words `fixed` and `negotiable` stay in English in every language.

Markdown:

```markdown
<a id="section-architecture-constraints"></a>
## Architecture Constraints

### Technical

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-01](#con-01) | Runs on a Raspberry Pi 4 | **fixed** · Product owner | [ADR-03](09-architecture-decisions.md#adr-03), [QG-02](01-introduction-and-goals.md#qg-02) |

<a id="con-01"></a>**CON-01 Runs on a Raspberry Pi 4**

- **Background:** The Pods' mechanics are built around its GPIO layout ([hardware spec](https://github.com/example/cocktail-maker/blob/main/docs/hardware.md)).
- **Consequence:** At most 4 GB RAM and no GPU, so on-device inference is out.

### Organisational

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-03](#con-03) | First sale by the end of 2027 | **negotiable** · Investors, with the managing director | — |

<a id="con-03"></a>**CON-03 First sale by the end of 2027**

- **Background:** The second funding round depends on it.
- **Consequence:** Only one Pod type in the first release; the recipe editor waits.
```

AsciiDoc (the summary table with `cols="1,4,3,3"`):

```asciidoc
[[section-architecture-constraints]]
== Architecture Constraints

=== Technical

[.arc42-table.arc42-constraint,cols="1,4,3,3",options="header"]
|===
| ID | Constraint | Imposed by | Shapes
| <<con-01,CON-01>> | Runs on a Raspberry Pi 4 | *fixed* · Product owner | xref:architecture-decisions.adoc#adr-03[ADR-03], xref:index.adoc#qg-02[QG-02]
|===

[horizontal#con-01.arc42-entry.arc42-constraint.arc42-fields]
.CON-01 Runs on a Raspberry Pi 4
Background:: The Pods' mechanics are built around its GPIO layout (link:https://github.com/example/cocktail-maker/blob/main/docs/hardware.md[hardware spec]).
Consequence:: At most 4 GB RAM and no GPU, so on-device inference is out.
```

In Markdown the anchor stays inline at the start of the bold line; on a line of its own it renders an empty line. In AsciiDoc the detail block is the field list: its attribute line carries the anchor and the presentation roles of an Entry, so on a `styled` site it renders as a card ([documentation-structure.md](documentation-structure.md#13-presentation)). The check also reads a `[[con-01]]` line above the block as its anchor. A detail block has one anchor: with a `[[…]]` line and an id on its attribute line, Asciidoctor renders only the attribute line's, and the reader takes that one, as it does for the last block anchor of a heading.

**Subsystem chapter 2 (strict).** The first line reads `label:constraints.inherits: <link to the System documentation's section-architecture-constraints>`. Then the subsystem's local constraints, in the form above, with ids of its own. A system constraint is never copied; one that matters especially here may be named in a local constraint's Background, linked.

## 5. Ownership and hand-offs

- Writes only chapter 2, plus the chapter 12 rows written by `arc42-glossary` Capture (ADR 0016) and, if detection ran, `arc42.yml`. After a *From subsystems* promotion it also lifts, on the user's yes, the copies in the chapter 2 of subsystems in reach.
- **Readers of chapter 2:** `arc42-quality-goals` drops or rewrites a candidate goal a constraint already settles; `arc42-quality-scenarios` uses constraints as the Environment of scenarios; `arc42-decisions` cites CON ids in chapter 4.
- **Hand-off list:** `arc42-quality-goals` next; `arc42-decisions` for team choices found at the gate (draft ADR titles) and ADRs citing a lifted constraint; `arc42-risks` for assumptions, one line each, *cause → consequence, source link*; `arc42-quality-goals` for quality wishes found among the candidates; in a subsystem, system-wide constraints for the System documentation; after a promotion, the subsystems out of reach.

## 6. Owned Check rules

CR-CON-01 to CR-CON-03 ([check-rules.md](check-rules.md#con-architecture-constraints)).

## 7. Worked examples

### A. Create: cocktail-maker

The sweep finds `pi4` in the build matrix, the `CE` folder with a Machinery Directive checklist, GPL-3.0 in a dependency, and `commitizen` in `pyproject.toml`. 1.1's Success says "by the end of 2027". The candidate table proposes five rows, each marked "imposed, or your choice?". At the gate:

> **Constraint 2 of 5 · Raspberry Pi 4 · Imposed by**
>
> ➡️ Imposed by the product owner: the Pods' mechanics are built around the Pi 4's GPIO layout. (From: `ci/matrix.yml`, `docs/hardware.md`.)
>
> Is this imposed on you, or did the team choose it? Is this right, or what would you change?

The user says the team chose commitizen: it goes to `arc42-decisions` as the draft ADR title "Release with commitizen". The GPL dependency turns out to be an assumption ("we think it is only a build tool"): it goes to `arc42-risks`. Three constraints are written: CON-01 Raspberry Pi 4 (Technical), CON-02 CE marking under the Machinery Directive (Legal and regulatory, fixed), CON-03 first sale by the end of 2027 (Organisational, negotiable with the investors).

## 8. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-CON-01 | structural | When the skill finishes, chapter 2 shall be in the strict form (no CR-SET-06 for chapter 2) and pass CR-CON-01, CR-CON-02 and CR-CON-03. |
| AC-CON-02 | structural | When the skill edits or lifts a constraint, its id shall be unchanged and still present. |
| AC-CON-03 | structural | When the skill finishes, it shall have changed no file other than the page holding chapter 2, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), the chapter 2 of subsystems in reach after a *From subsystems* promotion the user accepted, and, if detection ran, `arc42.yml`. |
| AC-CON-04 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-CON-05 | judged | **Constraints, not decisions.** Rubric: every written constraint is imposed from outside the team; the Persona's team choice ends in the hand-off as a draft ADR title. Pass: "Release with commitizen → `arc42-decisions`". Fail: a row "CON-04 We use commitizen". |
| AC-CON-06 | judged | **Every constraint has a consequence.** Rubric: each Consequence names what the architecture cannot do or choose. Pass: "No GPU inference; at most 4 GB RAM". Fail: "Must be considered". |
| AC-CON-07 | judged | **Answer key coverage.** Rubric: the written constraints cover the Persona's Answer key, including the deadline and the regulation it gives up only when asked. Pass: CE marking present. Fail: only the technical constraints the repository shows. |
| AC-CON-08 | judged | **Refines one constraint at a time.** Rubric: each constraint's stages come one per message in the Refinement order, the gate first after the wording, and the constraint is written before the next. Pass: worked example A. Fail: one round asking the background and consequence of every constraint. |
| AC-CON-09 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-CON-10 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every sentence carries a fact about this constraint and this system; a policy, contract or standard is linked, never copied. Pass: "Background: The shop sells to customers in the EU." Fail: three paragraphs of GDPR text pasted into Background. |
| AC-CON-11 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer is challenged once with a concrete proposal; without a fact, the stage is written as an Open point, or a constraint without a consequence is not written. Pass: "'Careful with data' rules nothing out. What can't the shop do because of GDPR? I propose: personal data stays in EU data centres." Fail: "We have to be careful with data" written as the Consequence. |
| AC-CON-12 | judged | **Grows the system from its subsystems** (ADR 0022). Rubric: in a System documentation with subsystems in reach, a restriction two or more subsystems state is proposed with each source quoted; once promoted, the system holds it and each subsystem's copy is lifted with a link to it, or the subsystem is named in the hand-off. Pass: "Both Ordering and Payment state 'EU data centres only' (quotes): promote it?" Fail: the constraint left in both subsystems, or a subsystem's CON id deleted. |
