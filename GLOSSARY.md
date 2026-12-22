# arc42-companion

A Claude Code plugin whose skills help teams write and maintain arc42 architecture documentation as it grows with the project, starting with quality goals and stakeholders. See `MISSION.md`.

## Documentation modes

**Single-repo documentation**:
A complete arc42 document for a system that lives in one repository, where the repository and the system are the same thing.
_Avoid_: Standalone docs, mono docs

**System documentation**:
The arc42 document for a system as a whole, spread over several repositories. It owns what is shared across them: quality goals, the **Stakeholders** common to the whole system, context and scope, system-wide constraints, the overall solution strategy, the level-1 building blocks, cross-cutting concepts, and decisions that span more than one subsystem.
_Avoid_: Main architecture, umbrella docs, parent docs

**Subsystem documentation**:
A reduced arc42 document in one repository of a multi-repo system. It holds only the chapters that subsystem needs, adds only local content, and refers up to its **System documentation** instead of restating it. It never defines quality goals of its own.
_Avoid_: Child docs, subproject docs, component docs

**Documentation unit**:
One arc42 document: a **Single-repo documentation**, a **System documentation** or a **Subsystem documentation**. Each one sits whole in a single folder of one repository; only its **ADR folder** may sit elsewhere in the same repository.
_Avoid_: arc42 instance, doc set

**Site**:
How a **Documentation unit** is published and joined to the other units of its system: where its pages sit, how a link names another unit, how a **Subsystem documentation** finds its **System documentation**, and how the **Diagram guide**'s style reaches it. Plain (pages are read where they are committed, joined by relative links and forge URLs) or Antora (a site generator builds the units into one site). One system uses one site for all its units.
_Avoid_: Layout, publishing setup, platform

**In reach**:
A **Documentation unit** a skill can read, and on the user's yes write: its folder is in this repository, or in a local checkout of its repository that the user names when asked once. Any other unit is out of reach: it is named, never guessed at.
_Avoid_: Available, accessible, local (alone)

**Brownfield**:
A repository that already holds code beside the documentation, which skills read as evidence and never as the intake.
_Avoid_: Legacy, existing system, brownfield document (for **Adopted documentation**)

**Adopted documentation**:
arc42 content written before the plugin and taken over by `arc42-setup` Adopt: its ids, anchors, headings and page names stay as they are, and skills add the fixed anchors beside them.
_Avoid_: Brownfield document, legacy docs, imported docs

**Not yet written**:
A chapter whose page carries the `arc42:not-yet-written` marker and no content: only its heading, anchors and commented help text. It is a gap the project has not reached yet, not a defect: no **Check rule** about its content applies to it.
_Avoid_: Empty chapter, missing chapter, TODO

**Not applicable**:
A section the team has reached and left empty on purpose. It carries the `arc42:not-applicable` marker and a visible reason that names a fact about this system. Unlike **Not yet written**, it is a decision, not a gap. Optional topics a unit does not need, such as unused chapter 8 concepts, are deleted rather than marked.
_Avoid_: N/A, irrelevant, skipped

**Open point**:
Something in a written chapter that the user cannot decide yet and that must be revisited or continued. It carries the `arc42:todo` marker with a short description of what is left, at the place it concerns, and is shown to readers as open. Every stage a skill leaves `open` is an Open point. Tooling lists all of them, and skills offer to continue them first.
_Avoid_: TODO, TBD, placeholder, gap

**Chapter availability**:
Whether the check can read a chapter of a **Documentation unit**: absent (not mapped or not found), **Not yet written**, written but not in plugin form (its section lacks the fixed elements its strict form is read from), or readable. A **Check rule** about a chapter's content skips it while it is Not yet written or not in plugin form.
_Avoid_: Chapter state, chapter status

**Setup record**:
The committed file in a **Documentation unit**'s folder that states its mode, format, language and layout, as confirmed once by the user. Every skill reads it instead of asking again.
_Avoid_: Config, settings, manifest

**Label**:
Fixed wording the plugin writes into a documentation unit and that changes with the document's language: chapter headings, scenario field names, table column headers, short help text. The user's own content is never a label.
_Avoid_: String, text, caption

**Documentation conventions**:
The part of a **System documentation** (or **Single-repo documentation**) that tells readers and writers how the documentation itself is written and drawn. It holds the **Writing guide** and the **Diagram guide**.
_Avoid_: Style guide, docs config, meta page

**Writing guide**:
The rules all prose of a system follows: voice, sentence rules, words to avoid, and how ids and links are written. Terms are not restated here; they live in the glossary.
_Avoid_: Style guide, writing style, conventions

**Boilerplate**:
Text that carries no fact about this system, or that repeats a fact whose home is elsewhere: the code, the config, another chapter or a diagram. Skills never write it, and the check reports the forms a script can recognise. Short text is not boilerplate when every sentence carries a needed fact.
_Avoid_: Filler, fluff, noise

**Diagram guide**:
The one diagram style of a system: the shared D2 classes, layout engine and themes, and the legend that shows what each class means.
_Avoid_: Diagram conventions, theme, style guide

**Diagram bridge**:
A committed rendered image that stands in for a diagram's D2 source where the host cannot render D2. It is deleted once the host can, and the source stays.
_Avoid_: Fallback image, preview, export

**Presentation role**:
A class written on an AsciiDoc block, table or value so a stylesheet can style it; it never changes the visible text. `arc42-` roles belong to the plugin.
_Avoid_: Style class, CSS class

## Purpose and constraints

**Purpose**:
Why a system exists, written in section 1.1: the problem it solves and for whom, the **Success** it serves, its main functions, its **Horizons**, its **Non-goals**, and where its requirements live.
_Avoid_: Mission statement, vision, product description

**Success**:
The business goal a system serves, measurable and with a horizon: "300 regular customers by the end of 2027". A business result, never a product quality; that is a **Quality goal**.
_Avoid_: Business case, KPI, objective

**Horizon**:
How far ahead a part of the **Purpose** looks, with less certainty the further it reaches. Now is what the system does today; Next is a goal it grows into, which the architecture keeps cheap to change for; Later is a possibility it is deliberately not designed for. Milestones are project management and stay in the tracker.
_Avoid_: Roadmap, vision, short-term / long-term goals

**Non-goal**:
Something that could reasonably be a goal of the system but is deliberately not one. It drops a function or an aim; where the system ends towards its **Communication partners** is chapter 3's context, not a non-goal.
_Avoid_: Out of scope, exclusion

**Architecture constraint**:
A fixed restriction on the architecture or on how it is built, imposed from outside the team's decision authority: by law, a customer, the organisation, a partner system or a deadline. A choice the team made and could revisit is an architecture decision, not a constraint; a belief nobody imposed is an assumption.
_Avoid_: Requirement, limitation, boundary condition, Randbedingung (in English text)

## Quality

**Q42**:
arc42's own quality model (quality.arc42.org): nine **Quality dimensions** refined into quality characteristics. It is the only quality model this plugin uses.
_Avoid_: ISO 25010

**Quality dimension**:
One of the nine top-level groups of **Q42**: reliable, flexible, maintainable, efficient, usable, operable, suitable, secure, safe.
_Avoid_: Quality property, quality characteristic (that is the level below), quality attribute

**Q42 tag**:
The `#adjective` that names a **Quality dimension** or a quality characteristic, such as `#safe` or `#secure`. English by default; a documentation unit may use translated tags chosen by its users, each standing for exactly one Q42 tag and recorded in the glossary of its **System documentation** (or **Single-repo documentation**).
_Avoid_: Label, category, quality tag

**Quality goal**:
One of the three to five qualities that matter most to the **Major stakeholders** of a system, each with its own rank: when two conflict, the higher-ranked one wins. Identified by a QG id that is never reused, also after the goal is demoted out of the top or withdrawn.
_Avoid_: Quality requirement (any requirement, top or not), project goal (deadline, budget)

**Headline measure**:
The one number that says whether a **Quality goal** is met, shown next to its statement.
_Avoid_: KPI, metric

**Target**:
The value a measure should reach, for a **Headline measure** or a **Quality scenario**. Missing it is a shortfall, not a failure.
_Avoid_: Goal value, threshold, KPI

**Floor**:
The worst value of a **Headline measure** or a **Quality scenario**'s measure that is still acceptable; beyond it the goal or scenario counts as failed.
_Avoid_: Guarantee, minimum, threshold

**Guarantee**:
What the lower-ranked **Quality goal** keeps when it loses a conflict with a higher-ranked one, settled for each pair of goals.
_Avoid_: Floor, compromise

**Further quality goal**:
A quality that matters but is not among the ranked **Quality goals**. It has a QG id from the same never-reused sequence, loses every conflict with a ranked goal, and is not ranked against other further goals.
_Avoid_: Secondary goal, other quality requirement, nice-to-have

**Quality scenario**:
A concrete, refutable situation that shows whether one **Quality goal** or **Further quality goal** is met: who or what triggers it, under which conditions, what the system does, and the measure with its **Target** and optional **Floor**. It belongs to exactly one goal and is identified by a QS id that is never reused.
_Avoid_: Quality requirement (the broader term), test case, use case

**Fitness function**:
A repeatable check that measures one or more **Quality scenarios**, together with when it runs and what happens when a scenario misses its **Target** or breaches its **Floor**.
_Avoid_: Check (the name of a skill), test, monitor

**Approach**:
One fundamental way the system meets its quality goals or constraints, in chapter 4. It names the mechanism in one sentence, the goals or constraints it serves, and where its detail lives (an ADR, a concept or a building block). It never holds the detail itself.
_Avoid_: Strategy item, principle, tactic

**ADR page**:
One architecture decision record kept as a page of its own in the **ADR folder**, its title the ADR's id and decision. The chapter 9 page is then the index that links every ADR page.
_Avoid_: ADR file, decision document

**ADR folder**:
The folder (under Antora, a module or a folder inside one) that holds a unit's **ADR pages**, named by `adr_pages` in the **Setup record**. Without it, every ADR is a sub-heading of the chapter 9 page.
_Avoid_: ADR directory, decision log

**Concept**:
A rule that several building blocks of this system follow, in chapter 8: how it works here, why, where it stops working, and which blocks it applies to. A choice among options that needs no such explanation is a decision, not a concept.
_Avoid_: Cross-cutting topic, pattern, practice, guideline

**Risk item**:
An entry of chapter 11: a risk (something that might become a problem) or technical debt (a known problem), with its system-specific cause, its consequence, a measure with an owner, a priority and a status. A risk item is never deleted; a closed one stays so its id is not reused.
_Avoid_: Issue, problem, ticket, concern (a stakeholder's concern is a different thing)

## Stakeholders

**Stakeholder**:
A role, team or organisation that cares about the architecture of one documentation unit. Identified by a readable, never-renamed slug; a named person is at most an attribute of the role.
_Avoid_: Person, contact, user (a user is one kind of stakeholder)

**Concern**:
What a **Stakeholder** wants from the system itself. Concerns are where **Quality goals** come from.
_Avoid_: Requirement, wish, expectation

**Expectation**:
What a **Stakeholder** needs from the architecture documentation: which content, in what form, at what level of detail.
_Avoid_: Concern, requirement, interest

**Major stakeholder**:
A **Stakeholder** whose approval matters most; each one is served by at least one **Quality goal** or carries a stated reason why not.
_Avoid_: Key stakeholder, VIP

## Skill conversation

**Entry**:
One row or block of the document that a skill refines and writes as a whole: a **Stakeholder**, a **Quality goal**, a glossary term, a **Quality scenario**.
_Avoid_: Item, record, row (when the whole unit of refinement is meant)

**Refinement order**:
The stages of one kind of **Entry** in the order a skill settles them, each stage depending on the ones before it. A stage is one question to the user: usually one field of the Entry, sometimes a check on it, such as a pairwise comparison of two **Quality goals**. For a **Stakeholder**: name, description, the people who fill the role, **Concerns**, **Expectations**.
_Avoid_: Ladder, rung, step (a numbered step of a skill is a different thing), round

**View chapter**:
One of the chapters that show the system's structure from one angle: 3 (context and scope), 5 (building blocks), 6 (runtime) and 7 (deployment). They share element keys and are written by one skill.
_Avoid_: View (alone, for a chapter), diagram chapter

**Communication partner**:
A person, role or system outside the system that exchanges data with it, shown in chapter 3. The system is one black box in the middle, and its communication partners surround it.
_Avoid_: Neighbour, actor, external system (for people), peer system

**Interface**:
One purpose or contract for which the system and one **Communication partner**, or two building blocks, exchange data, in both directions. It is named after that purpose and is started by one side. A diagram draws it as a port, with the same name in every view.
_Avoid_: Port (for the interface itself), channel, data flow, connection

**Shared element**:
An element of a **View chapter** that more than one **Documentation unit** shows: a subsystem, an external **Communication partner**, an interface between them, or a shared deployment node. Its home is the **System documentation**; every other unit uses the same key and the same name and links to the home. It is renamed only at its home.
_Avoid_: Common element, global element, reused element

**Structure round**:
The step in which a view chapter (3, 5, 6 or 7) settles the structure of the scope the architect names (the whole, or one part with its boundary and **Communication partners**) before any **Entry** in it is refined. The architect's sketch or description comes first; the skill reads it back with counts, names what it is unsure of, and invents nothing. Its questions come as up to four messages, and the settled structure is accepted in one **Write review**.
_Avoid_: Overview step, draft, skeleton

**Write review**:
The user's look at a change the skill has written into a page but the user has not yet accepted. Yes accepts the change, no undoes it. Every Entry and every structure is accepted through one.
_Avoid_: Diff, preview, approval (alone)

**Change summary**:
What one write changed, in words: grouped by **Entry**, each child Entry under its parent, renames and changed fields shown as such, each Entry with its place in the page, names instead of markup. A **Write review** shows it in place of the source: in chat, and also in the review pane or a **Review page**.
_Avoid_: Diff, changelog, change list

**Review page**:
A self-contained page in the browser that shows one write's **Change summary** in full, with the before and after of its changed diagrams. The tool opens it for a large write outside VS Code. It only displays: the user answers the **Write review** in chat.
_Avoid_: Web viewer, browser review, preview (that is a diagram's sketch)

## Consistency

**Check rule**:
One condition that a script can decide about one or more **Documentation units**, such as "every QG id a scenario cites exists". It has a stable id, a fixed severity (error, warning or info) and the skill that owns its fix; an info rule that only reports has no owner. Conditions that need judgement are not check rules.
_Avoid_: Lint, test, validation, fitness function

**Finding**:
One place where a **Documentation unit** breaks a **Check rule**, reported with its location and the skill that fixes it. An error means the document contradicts itself or a decided rule; a warning means something already started is incomplete or drifting; a gap not reached yet is never more than info. Errors cannot be suppressed. A warning or info finding can be suppressed only with a stated reason.
_Avoid_: Issue, violation, error (that is one severity)

## Evaluation

**Acceptance criterion**:
One condition a skill's result must meet, stated in the skill's spec. Either **structural** (a script decides it without judgement, e.g. every goal has a scenario) or **judged** (a grader decides it against a written rubric, e.g. stakeholders are roles, not people).
_Avoid_: Test, assertion, done-when (the done-when is the list of a skill's acceptance criteria)

**Fixture**:
A frozen repository, with or without an arc42 document, that a skill is run against when it is evaluated.
_Avoid_: Sample repo, test project

**Persona**:
The written stand-in for the human in an evaluation of an interview-led skill: who the user is, their **Answer key**, and one trap. The skill under evaluation never sees it.
_Avoid_: Mock user, test user

**Answer key**:
The facts a **Persona** knows and gives up only when asked well. The result of the interview is checked against it.
_Avoid_: Expected output, golden answers
