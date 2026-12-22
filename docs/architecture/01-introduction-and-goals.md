<a id="section-introduction-and-goals"></a>
## Introduction and Goals

<a id="section-requirements-overview"></a>
### Requirements Overview

Architecture documentation is never started, because an empty template with twelve chapters is daunting, or it is started once and then drifts, because goals, scenarios, building blocks, decisions and diagrams are kept in sync by hand.
arc42-companion is a Claude Code plugin that takes over this tedious part.
The architect brings the architecture and decides, and the plugin writes, challenges and keeps the chapters in sync.

**Success:**

<!-- arc42:todo -->
Open point: no source states a result by which the maintainer would call arc42-companion a success, or by when.

**Functions:**

- Set up a new arc42 documentation, or adopt an existing one, in Markdown or AsciiDoc.
- Interview the architect and write each chapter from the answers, with its D2 diagrams.
- Challenge goals, scenarios and decisions that are vague, untestable or in conflict with an earlier decision.
- Check the whole documentation for inconsistencies and hand each finding to the skill that fixes it.
- Show every change before it is accepted.

**Horizons:**

- **Next:** Release 1.0, once the full Harbor suite passes on all four Fixtures. Skills, Check rules and the Setup record may still change until then.
- **Later:** req42 content beside arc42 ([#52](https://github.com/mathisloge/arc42-companion/issues/52)).

<!-- arc42:todo -->
Open point: what the architecture keeps cheap for these horizons, and when to revisit them, is not decided.

**Non-goals:**

- Being an official arc42 project: arc42-companion is independent of the arc42 authors.
- Converting a documentation between Markdown and AsciiDoc.
- Committing: the plugin stages an accepted change and leaves the commit to the user.

**Requirement sources:** [Mission](../../MISSION.md), [reference spec](../spec/README.md), [GitHub Issues](https://github.com/mathisloge/arc42-companion/issues)

<a id="section-quality-goals"></a>
### Quality Goals

These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Faithful content](#qg-01) | Every sentence a skill writes comes from the user or from evidence the user confirmed, and a missing fact stays visible as a gap. | Written sentences without a source in the interview or in confirmed evidence, per eval run, worst run: ≤ 0 sentences |
| 2 | [QG-02 User control](#qg-02) | No change to the documentation is accepted without the user's yes, and none is committed by a skill. | Files staged without a yes, or committed, per eval run: ≤ 0 files |
| 3 | [QG-03 Consistent documentation](#qg-03) | Chapters, diagrams and glossary do not contradict each other, and a contradiction a script can recognise is reported. | Contradictions planted in a Fixture, one of each kind, that the check does not report, worst Fixture: ≤ 0 contradictions |
| 4 | [QG-04 Readable for humans and agents](#qg-04) | A reader who was not in the interview answers an architecture question correctly from the documentation, and opens only the sections that hold the answer. | Architecture questions a fresh agent answers correctly from the documentation alone, out of 10 per Fixture, worst Fixture: ≥ 9 of 10 |
| 5 | [QG-05 Fit to real setups](#qg-05) | The skills work on the documentation a team has, in its format, its site and its repositories, and leave these as they are. | Fixtures whose run changes the team's format or layout, or ends with a check error on what the skills wrote: ≤ 0 Fixtures |

| Pair | Trade-off | Winner | Guarantee |
|---|---|---|---|
| QG-01 / QG-02 | A user may want a generic answer written as it is, and the skill refuses to state it as a fact | QG-01 | The skill challenges a generic answer once, then writes an Open point or leaves the Entry out |
| QG-01 / QG-03 | Gaps left open make chapters incomplete, so they cannot be checked against each other in full | QG-01 | Every gap carries a marker, and `todos` lists every Open point |
| QG-01 / QG-04 | A decision with four conditions is faithful only with all four, but one plain sentence would read faster | QG-01 | The section opens with its main point in one sentence, and the conditions follow as a list |
| QG-01 / QG-05 | A repository with code and no documentation holds few reasons, so a new documentation of it gets fewer decisions than the code suggests | QG-01 | An empty chapter is reported as info, never as an error |
| QG-02 / QG-03 | A skill leaves a finding in another skill's chapter in place instead of fixing it unasked | QG-02 | The finding names the skill that owns it, and the hand-off list passes it on |
| QG-02 / QG-04 | The architect wants to keep a long section that repeats what another chapter already says | QG-02 | The skill names the repetition and proposes a link instead, once, and the check keeps reporting it |
| QG-02 / QG-05 | Staging on yes needs a git repository and a file without unstaged changes | QG-02 | Elsewhere the skill proposes on copies under `.arc42/proposed/` |
| QG-03 / QG-04 | Repeating a rule where it is needed saves the reader a jump, but the copies can contradict each other later | QG-03 | The link text says what the reader finds there, so they can decide whether to open it |
| QG-03 / QG-05 | A plain-file system keeps a copy of the diagram style in every unit, and copies drift | QG-03 | A setup that needs a copy may keep one, as long as the check compares it with the original |
| QG-04 / QG-05 | In plain Markdown every diagram carries the whole diagram style, and each reader loads those lines without learning anything | QG-04 | Every supported setup still shows each diagram in its style, without a build step the team does not have |

<a id="qg-01"></a>
#### QG-01 Faithful content

| | |
|---|---|
| Rank | 1 (beats QG-02, QG-03, QG-04, QG-05) |
| Statement | Every sentence a skill writes comes from the user or from evidence the user confirmed, and a missing fact stays visible as a gap. |
| Why | A skill can turn a thin answer into fluent text that looks finished. The architect approves it, and later people and coding agents build on a reason that nobody ever gave ([ADR-0019](../adr/0019-skills-write-no-boilerplate-and-keep-gaps-visible.md#adr-0019), [ADR-0024](../adr/0024-chapter-4-is-a-map-of-approaches-and-decisions-are-never-invented.md#adr-0024)). |
| Serves | [Architect](#sh-architect), [Reader](#sh-reader) |
| Q42 | `#reliable`, `#groundedness` |
| Floor | ≤ 1 sentence |
| Not this goal | Completeness: a chapter not yet written is no defect, and an Open point is better than a decision made only to fill the page. A correct architecture: the skill challenges a weak answer, but writes what the architect decides. Agreement with the code: the architecture may define what is not implemented yet. |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-01) |

<a id="qg-02"></a>
#### QG-02 User control

| | |
|---|---|
| Rank | 2 (beats QG-03, QG-04, QG-05; loses to QG-01) |
| Statement | No change to the documentation is accepted without the user's yes, and none is committed by a skill. |
| Why | The architect answers for what the documentation says. The skills run with their permissions on their files, so a change nobody reviewed could slip in unnoticed. |
| Serves | [Architect](#sh-architect) |
| Q42 | `#usable`, `#controllability` |
| Floor | ≤ 0 files |
| Not this goal | Asking before a file is written unstaged: the review happens on the unstaged change |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-02) |

<a id="qg-03"></a>
#### QG-03 Consistent documentation

| | |
|---|---|
| Rank | 3 (beats QG-04, QG-05; loses to QG-01, QG-02) |
| Statement | Chapters, diagrams and glossary do not contradict each other: every fact has one home, every term one meaning, and every link leads to an entry that exists. A contradiction a script can recognise is reported, the same way on every run. |
| Why | Goals, scenarios, blocks, decisions and diagrams refer to each other, and a change to one leaves the others behind unnoticed. A reader who finds two versions of a fact cannot tell which one holds. |
| Serves | [Architect](#sh-architect), [Reader](#sh-reader) |
| Q42 | `#reliable`, `#consistency` |
| Floor | ≤ 0 contradictions |
| Not this goal | Whether the content is right: the check runs no language model, and the skills challenge the content in the interview. |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-03) |

<a id="qg-04"></a>
#### QG-04 Readable for humans and agents

| | |
|---|---|
| Rank | 4 (beats QG-05; loses to QG-01, QG-02, QG-03) |
| Statement | A person or coding agent who was not in the interview answers an architecture question correctly from the documentation and the requirements it links to. Every section says only what its reader needs and links to where they go next, so they open only the sections and work items that hold the answer. |
| Why | People and coding agents build from the documentation without having been in the interview. What they misread becomes wrong code, and every section they open without needing it costs an agent tokens and a person patience. Agents start from the architecture and fetch only the requirements that apply to their task. |
| Serves | [Reader](#sh-reader) |
| Q42 | `#usable`, `#understandability`, `#conciseness`, `#discoverability` |
| Floor | ≥ 8 of 10 |
| Not this goal | Short text: a reason, a number or a consequence is never cut to save tokens. The cost of writing: how much an interview takes is not counted. |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-04) |

<a id="qg-05"></a>
#### QG-05 Fit to real setups

| | |
|---|---|
| Rank | 5 (loses to QG-01, QG-02, QG-03, QG-04) |
| Statement | The skills work on the documentation a team has, in its format, its site and its repositories, and leave these as they are. Support for another format or site is added without changing how chapters are written or checked. |
| Why | One system uses one format and one Site, and the skills never convert between them ([ADR-0001](../adr/0001-links-not-includes-antora-opt-in.md#adr-0001)), so a setup the skills do not know is a system they cannot document. |
| Serves | [Architect](#sh-architect) |
| Q42 | `#flexible`, `#adaptability`, `#extensibility` |
| Floor | ≤ 0 Fixtures |
| Not this goal | One published site over several repositories when the team's site tool cannot build it: the units are held together by links. |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-05) |

<a id="section-stakeholders"></a>
### Stakeholders

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| <a id="sh-architect"></a>`architect` | Architect: documents a system with the plugin, in chat | The document says what they decided, in their format and language, and nothing changes behind their back | What the plugin reads, writes and fetches on their machine ([chapter 3](03-context-and-scope.md#section-context-and-scope)), and why it works that way ([chapter 9](09-architecture-decisions.md#section-design-decisions)) |
| <a id="sh-reader"></a>`reader` | Reader: a person or coding agent who works from a documentation written with the plugin, without having been in the interview | Finds the right answer in few sections, can tell a decision from a gap, and never meets two versions of a fact | A finished example: how chapters, ids and links lead from a question to its answer |
| <a id="sh-maintainer"></a>`maintainer` | Maintainer: decides on spec changes and releases, and does the manual release check | A release that installs and runs, and licences that are respected | Which goal wins in a conflict ([1.2](#section-quality-goals)), why a decision was made ([chapter 9](09-architecture-decisions.md#section-design-decisions)) and which risks are open ([chapter 11](11-technical-risks.md#section-technical-risks)), before they decide on a spec change |
| <a id="sh-contributor"></a>`contributor` | Contributor: a person or a coding agent that builds a ticket | A change stays inside one module, and the local checks show a mistake before the pull request | Where a change belongs and what it must not import: the modules with their interfaces ([chapter 5](05-building-block-view.md#bb-tool-package)) and the rules that span them ([chapter 8](08-concepts.md#section-concepts)) |
| <a id="sh-arc42-authors"></a>`arc42-authors` | arc42 authors: own arc42 and Q42, the upstream of the bundled material | Adapted material is credited and stays under CC BY-SA 4.0 | Which files hold adapted material ([CON-01](02-architecture-constraints.md#con-01)) |

Major stakeholders: [Architect](#sh-architect), [Reader](#sh-reader)

<a id="section-documentation-conventions"></a>
### Documentation Conventions

#### Writing guide

**Voice.** Active voice, present tense. "We" is the team that builds the system.

**Sentences.** Short sentences. One sentence per line in the source. No semicolons, no dash breaks.

**Terms.** One term per concept. Every term is defined in the [glossary](../../GLOSSARY.md) at the repository root and never restated elsewhere.

**Ids and links.** Every mention of an id links to its definition, the id as plain link text (`[QG-01](01-introduction-and-goals.md#qg-01)`). An id that stands unlinked (its own definition, a temporary id) is written in code font (`QG-01`, `security-officer`).

**Avoid.**

| Word | Replacement |
|---|---|
| simply | (delete) |
| should (in a requirement) | shall |

A row with a qualifier in parentheses is for writers and is not checked by `arc42-check`.

#### Diagram guide

Every diagram is D2 inside its page and uses only the classes of [`diagram-style.d2`](diagram-style.d2).
TALA is the default layout engine.
A diagram may switch to ELK or dagre in its own `vars` block when TALA lays it out badly.

| Class | Meaning |
|---|---|
| `subject` | The system or subsystem this diagram is about |
| `block` | A building block inside it |
| `external` | A neighbouring system we do not build |
| `actor` | A person or role |
| `boundary` | A grouping: a system boundary or a level of the quality tree |
| `node` | A deployment target |
| `flow` | A connection: the arrow points from the side that starts the interaction, and the label says what it does |
| `key` | The one connection the diagram is about, read like `flow` |
