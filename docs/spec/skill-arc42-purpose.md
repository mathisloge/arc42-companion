# Skill `arc42-purpose`

Finds, writes and maintains the **Purpose** of a documentation unit in section 1.1 (arc42's Requirements Overview): why the system exists, what success looks like, what it does now and grows into next, what it deliberately does not do, and where its requirements live.
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Modes and steps](#3-modes-and-steps)
4. [Section 1.1 form](#4-section-11-form)
5. [Ownership and hand-offs](#5-ownership-and-hand-offs)
6. [Owned Check rules](#6-owned-check-rules)
7. [Worked examples](#7-worked-examples)
8. [Acceptance criteria](#8-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job and the words people use for it: the purpose, mission, vision or requirements overview of the system (arc42 section 1.1). It runs first after `arc42-setup`: every later skill reads 1.1 to make its proposals fit the system (ADR 0018).

## 2. Entry model

1.1 is one **Entry**. Its **Refinement order** has six stages, in this order, because each one is easier to answer once the one before is settled: the business goal decides which functions count as main, the horizons grow out of the functions, and non-goals are drawn against both.

| Stage | Status | Content | Question |
|---|---|---|---|
| Why | required | One to three sentences: the problem the system solves, for whom, and what it replaces. The first text of 1.1. | "Why does <system> exist, and for whom?" |
| Success | required in a System or Single-repo documentation | The business goal the system serves, measurable, with its horizon: "Ten partner shops sell through it by the end of 2027." A business goal, never a quality goal (arc42 keeps the two apart). | "Which business goal does <system> serve, and by when?" |
| Functions | required | Three to five fundamental functions or use cases, one line each; in a Subsystem documentation one to three, its own. They are the **Now** horizon. | "What are the main functions of <system> today?" |
| Horizons | optional | **Next:** one to three goals the system grows into, each with what the architecture keeps cheap to change for it, a coarse timeframe at most, and a link to its milestone in the tracker where one exists. **Later:** one to three themes, phrased as a problem or a possibility, each marked "not designed for" with what would trigger a revisit; no dates, no solutions. Nothing beyond Later. | "What does <system> grow into next, and later?" |
| Non-goals | optional | What could reasonably be a goal but is deliberately not: "A high level of chess ability is not the goal." Functions or aims dropped on purpose; the system boundary towards neighbours belongs to chapter 3. | "What is <system> deliberately not meant to do?" |
| Requirement sources | optional | Links to where the requirements live (backlog, specification, tickets, milestones), linked, never copied. Milestones are project management: a link to the tracker's milestones, never a copy of their names, done-criteria or which one is active. | "Where do the requirements of <system> live?" |

- Each stage is proposed from evidence before it is asked: the README, the repository description, package metadata, an existing 1.1, issue tracker links.
- The whole of 1.1 stays under one page.
- Users and the current state are part of Why, never stages of their own. The time horizon of the business goal is part of Success.
- **Horizons feed later chapters.** Design keeps Next cheap to change and builds nothing for Later. Each Next item goes to `arc42-quality-scenarios` as a change scenario; each Later item goes to `arc42-risks` as an open option.
- **Subsystem:** Why and Functions for the subsystem, plus a link to the System documentation's 1.1. No Success: the business goal is the system's. Its Functions are the one to three that this subsystem contributes to the system's Functions; the system's 1.1, linked, holds the rest, and the subsystem never restates them.

## 3. Modes and steps

### Create (1.1 Not yet written or empty)

0. **Orient, without questions.** Setup record or detection; read 1.4, chapter 1, the README and package metadata; in a subsystem, the System documentation's 1.1 through the system pointer. With no unit and nothing recognisable as arc42, hand off to `arc42-setup` and stop. Load `arc42-glossary`: the purpose is often where the core domain terms first appear, and Capture settles them before 1.1 is written.
1. **Refine 1.1** along its Refinement order, one stage per message, each with a proposal drawn from the evidence and its source.
2. **Write** after the last stage: write 1.1 and take it through its Write review, run the check. Then print the hand-off list.

**The Why gate.** The Why is the only content prerequisite of the other writing skills ([README.md](README.md#shared-skill-behaviour)), so the skill writes 1.1 as soon as the Why is settled, with every later stage the user cannot answer yet as an Open point. When the user cannot say the Why either, 1.1 stays Not yet written, and the other writing skills hand back here.

**Generic answers** (ADR 0019). A Why such as "to help our customers", a Success such as "be the market leader" or a Non-goal that nobody would expect anyway fails the swap test: the skill names what is missing and proposes a concrete version once, from the evidence. Without a fact, the stage becomes an Open point; for the Why, 1.1 stays Not yet written.

**Done when** Why and Functions are written (and Success, outside a subsystem), each as text or, for Functions and Success, as an Open point; each stage was answered or skipped; the write went through its Write review; and the hand-off list is printed.

### Update (1.1 holds content)

| Operation | Rule |
|---|---|
| edit | one stage changes; the stages after it are asked again (README, reopening) |
| sharpen | when 1.1 is not in the strict form, first one write that only restructures it, with no wording changed; then each stage refined, its current text quoted, with a proposed rewrite where an anti-pattern sits. Purpose text found outside 1.1 (chapter 1's lead paragraph, or a sub-section of chapter 1 without a chapter-map key, such as "Project Vision" or "Milestones") is quoted as the current text of the stage it fits. The skill never edits it: once 1.1 holds its content, the hand-off names it for the user to delete |

**Anti-patterns** (judgement, so Sharpen handles them, not `arc42-check`):

| Anti-pattern | Fix |
|---|---|
| A solution description as the purpose ("A microservice that…") | Ask the problem and for whom; the solution goes to `arc42-decisions` (chapter 4) in the hand-off. |
| Feature dump or copied user stories | Keep three to five fundamental functions (one to three in a subsystem); link the rest under Requirement sources. |
| Marketing language ("best-in-class", "seamless") | Propose a plain sentence that a test or a person could disagree with. |
| Success restated as a quality goal ("fast and reliable") | Propose the business goal it serves; the quality goes to `arc42-quality-goals` in the hand-off. |
| Success with no measure or horizon | Propose a number and a date. |
| A copy of the requirements | Replace it with a link under Requirement sources. |
| A copied milestone table (names, done-criteria, the active milestone) | Link the tracker's milestones under Requirement sources; what the milestones lead to goes into Next and Later. |
| False precision in Later (dates, chosen technologies, step plans) | Keep the theme and its revisit trigger; drop the rest, or move a concrete part to Next. |
| More than two horizons after Now ("long-term", "very long-term", …) | Fold them into Next and Later: what the architecture must keep cheap is Next, the rest is Later. |
| Longer than a page | Propose what to cut or link. |

**Done when** every requested operation is written, and after a sharpen every stage passes every anti-pattern or the user declined the rewrite.

## 4. Section 1.1 form

**Strict.** Under the 1.1 heading, in this order: the Why paragraph, then each further stage under its Label. An optional stage that is not written leaves no Label. Labels by key: `section.1.1`, `purpose.success`, `purpose.functions`, `purpose.horizons`, `purpose.next`, `purpose.later`, `purpose.non-goals`, `purpose.sources`. Horizons hold one sentence per source line: a further sentence of a Next or Later item is a continuation line of the item. Each Later item is written as "Not designed for." followed by "Revisit when …" on its own line. In AsciiDoc the `purpose.sources` line is always directly preceded by an empty `//` line comment, after the blank line, whichever block comes before it: without it, Asciidoctor nests the description list into the last item of a list before it. Markdown needs no such line.

Markdown:

```markdown
<a id="section-requirements-overview"></a>
### Requirements Overview

The cocktail maker mixes drinks at private events, so that a host can serve guests without a bartender. It replaces hand-mixing from a printed recipe card.

**Success:** Fifty machines in use at events by the end of 2027, each serving an evening without a call to the maker.

**Functions:**

- Mix a drink from a recipe chosen on the touch screen.
- Hold up to four bottles per Pod and track their fill level.
- Guide the Operator through refilling, cleaning and calibration.

**Horizons:**

- **Next:** Recipes shared between machines, by mid-2027.
  Kept cheap: a second source of recipes besides the touch screen ([milestone](https://github.com/example/cocktail-maker/milestone/4)).
- **Later:** Perhaps machines rented out per event. Not designed for.
  Revisit when a rental partner asks.

**Non-goals:**

- Selling drinks: the machine takes no payment.

**Requirement sources:** [Issue tracker](https://github.com/example/cocktail-maker/issues), [milestones](https://github.com/example/cocktail-maker/milestones)
```

AsciiDoc:

```asciidoc
[[section-requirements-overview]]
=== Requirements Overview

The cocktail maker mixes drinks at private events, …

Success:: Fifty machines in use at events by the end of 2027, …

.Functions
* Mix a drink from a recipe chosen on the touch screen.
* …

.Horizons
Next:: Recipes shared between machines, by mid-2027.
Kept cheap: a second source of recipes besides the touch screen (https://github.com/example/cocktail-maker/milestone/4[milestone]).
Later:: Perhaps machines rented out per event. Not designed for.
Revisit when a rental partner asks.

.Non-goals
* Selling drinks: the machine takes no payment.

//
Requirement sources:: https://github.com/example/cocktail-maker/issues[Issue tracker], https://github.com/example/cocktail-maker/milestones[milestones]
```

**Subsystem 1.1 (strict).** The Why paragraph, the Functions list, and a last line `label:purpose.system: <link to the system's section-requirements-overview>`. Horizons and Non-goals may follow the Functions; Success never appears.

## 5. Ownership and hand-offs

- Writes only 1.1, plus the chapter 12 rows written by `arc42-glossary` Capture (ADR 0016) and, if detection ran, `arc42.yml`.
- **Readers of 1.1:** `arc42-stakeholders` (who has the problem, who benefits), `arc42-constraints` (deadlines and budgets in Success, mandated sources), `arc42-quality-goals` (Functions and Success as the ground for candidate goals; Success itself is never copied as a goal), `arc42-quality-scenarios` (Functions as the ground for scenarios, Next as the ground for change scenarios).
- **Hand-off list:** the next skill named by what is missing: `arc42-stakeholders` by default, or when the Why names a group 1.3 lacks; `arc42-views` when the architect wants to start from a sketch (design-first, ADR 0021); `arc42-constraints` for a deadline, budget or mandated technology that came up; `arc42-quality-goals` for a quality that came up as Success; `arc42-quality-scenarios` for each Next item, as a change scenario; `arc42-risks` for each Later item, as an open option; `arc42-decisions` for solution text moved out of 1.1, as chapter 4 candidates; `user (chapter 1)` for purpose text outside 1.1 that 1.1 now holds, to delete, and for personal email addresses found in chapter 1 outside 1.3; in a subsystem, a purpose that reads system-wide, for the System documentation.
- **The system's Why** (ADR 0022). Run in a Subsystem documentation whose System documentation is reachable and whose 1.1 is Not yet written or holds no Why, the hand-off offers once (an unreachable system gets no offer: nothing says its Why is missing): "`arc42-purpose` in the System documentation: write the system's Why." It is never asked as a stage and never a gate for the subsystem.

## 6. Owned Check rules

None of its own. 1.1 not in the strict form is CR-SET-06, as for every mapped section.

## 7. Worked examples

### A. Create: greenfield web shop

The README says "A web shop for the regional farmers' cooperative". The first message:

> **Purpose · Why**
>
> ➡️ *Farmers of the regional cooperative sell their produce to local customers online, without a marketplace taking a cut. It replaces orders by phone and e-mail.* (From: `README.md`, "for the regional farmers' cooperative"; "replaces phone orders" is my guess.)
>
> Is this right, or what would you change?

The user corrects "e-mail" to "a shared spreadsheet". Success is proposed as "200 regular customers by the end of 2027"; the user changes it to 300. Functions are proposed from the routes in `src/routes/` (browse, order, pay, pick-up slot); the user drops "pay": payment happens at pick-up. Non-goals: "Delivery: customers collect their orders." Requirement sources: the GitHub issues, from the repository URL. 1.1 is written; hand-off: `arc42-stakeholders` next; `arc42-constraints`: "payment at pick-up is the cooperative's rule".

### B. Sharpen: cocktail-maker (before case)

*Before:* 1.1 reads "A modular, IoT-enabled cocktail machine with best-in-class reliability and a seamless app experience", then a copy of 23 user stories. The first write only restructures (the user stories move under Functions, unchanged). Then Why is sharpened from the solution description to the host's problem, "best-in-class reliability" goes to `arc42-quality-goals` in the hand-off, the 23 stories shrink to three Functions with a link to the issue tracker, and a Success with a number and a year is proposed.

### C. Sharpen: a demonstrator whose vision lives outside 1.1

*Before:* chapter 1 opens with a lead paragraph (a model tractor shown at exhibitions, to customers and applicants), then a sub-section "Project Vision" with short-term, long-term and very-long-term goals, a sub-section "Milestones" with a table of six milestones and their done-criteria, each linked to the tracker, and 1.1 reading "TBD". The skill quotes the lead paragraph as the current text of Why, and the vision as the current text of Functions and Horizons:

> **Purpose · Horizons**
>
> Now: "*Long-term:* The current platform will be replaced by a larger, more realistic model tractor … *Very long-term:* Future use cases may include autonomous functionalities." (From: chapter 1, "Project Vision")
>
> ➡️ **Next:** A larger, realistic model tractor with an implement, operated from a terminal at the stand and a web app for historical data. Kept cheap: a second client for the telemetry. **Later:** Perhaps autonomous field work. Not designed for. Revisit when a customer use case needs it.
>
> Is this right, or what would you change?

The short-term goals become the Functions. The milestone table becomes one link under Requirement sources, and the Next item links its milestone. 1.1 is written. Hand-off: the Next item → `arc42-quality-scenarios` as a change scenario; autonomy → `arc42-risks` as an open option; `user (chapter 1)`: delete "Project Vision" and "Milestones", now held by 1.1; the personal email addresses in "Maintainers".

## 8. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-PUR-01 | structural | When the skill finishes in a System or Single-repo documentation, 1.1 shall hold the Why paragraph, a Success line and a Functions list of three to five items, each of the last two possibly an Open point under its Label, in the strict form (no CR-SET-06 for 1.1). |
| AC-PUR-02 | structural | When the skill finishes in a Subsystem documentation, 1.1 shall hold no Success line, a Functions list of one to three items (or an Open point under its Label), and shall link the System documentation's 1.1. |
| AC-PUR-03 | structural | When the skill finishes, it shall have changed no file other than the page holding 1.1, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`. |
| AC-PUR-04 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-PUR-05 | judged | **Purpose, not solution.** Rubric: Why states a problem and who has it; no technology or architecture appears in it. Pass: "Farmers sell their produce to local customers online, without a marketplace taking a cut." Fail: "A React and Node web shop on Kubernetes." |
| AC-PUR-06 | judged | **Success is a business goal.** Rubric: Success is measurable, has a horizon, and is no product quality. Pass: "300 regular customers by the end of 2027." Fail: "The shop is fast and always available." |
| AC-PUR-07 | judged | **Refines one stage at a time.** Rubric: each stage comes in its own message with a proposal and its source, in the order Why, Success, Functions, Horizons, Non-goals, Requirement sources. Pass: worked example A. Fail: "Tell me the purpose, goals and main features of your system." |
| AC-PUR-08 | judged | **Better than the before case.** Rubric: on the cocktail-maker Fixture, every anti-pattern of the before 1.1 is fixed or named. Pass: worked example B. Fail: the marketing sentence kept and the user stories left in place. |
| AC-PUR-10 | judged | **Horizons without false precision.** Rubric: each Next item names what the architecture keeps cheap; each Later item is marked not designed for, with a revisit trigger, and holds no date, technology or plan; milestones are linked, never copied. Pass: "Later: Perhaps autonomous field work. Not designed for. Revisit when a customer use case needs it." Fail: "Very long-term: autonomous navigation with ROS 2 Nav2 by Q3 2028", or the milestone table copied into 1.1. |
| AC-PUR-09 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-PUR-11 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every sentence of 1.1 carries a fact about this system that a 1.3 reader needs and another chapter does not already say; requirements and milestones are linked, never copied. Pass: worked example A's 1.1. Fail: "This section describes the requirements of the system." |
| AC-PUR-12 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer (a Success or Horizon that fits any system) is challenged once with a concrete proposal; without a fact, the stage is written as an Open point. Pass: "'Be the best shop in the region' fits any shop. How many orders a month, by when? I propose 2,000 by the end of 2027." Fail: "Be the best outdoor shop in the region" written as Success, or asked three times. |
| AC-PUR-13 | judged | **Offers the system's Why once** (ADR 0022). Rubric: in a Subsystem documentation whose System documentation's 1.1 is Not yet written, the hand-off offers the system's Why exactly once and the subsystem's 1.1 is written without waiting for it. Pass: "`arc42-purpose` in the System documentation: write the system's Why." Fail: the subsystem's session blocked on the system's Why, or no offer. |
