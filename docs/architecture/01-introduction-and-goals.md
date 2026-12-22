<a id="section-introduction-and-goals"></a>
## Introduction and Goals

<a id="section-requirements-overview"></a>
### Requirements Overview

Architecture documentation is never started, because an empty template with twelve chapters is daunting, or it is started once and then drifts, because goals, scenarios, building blocks, decisions and diagrams are kept in step by hand.
arc42-companion is a Claude Code plugin that takes over this tedious part.
The architect brings the architecture and decides, and the plugin writes, challenges and keeps the chapters in step.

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

<!-- arc42:todo -->
Open point: the maintainer has confirmed neither these four goals nor their ranking. Both are proposed from the mission and the ADRs.

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Faithful content](#qg-01) | Every sentence a skill writes comes from the user or from evidence the user confirmed, and a missing fact stays visible as a gap. | Eval runs per case in which the judge finds no Boilerplate: ≥ 2 of 3 |
| 2 | [QG-02 User control](#qg-02) | No change to the documentation is accepted without the user's yes, and none is committed by a skill. | Files staged without a yes, or committed, per eval run: ≤ 0 files |
| 3 | [QG-03 Fit to real setups](#qg-03) | The skills work on the documentation a team has: one repository or several, Markdown or AsciiDoc, plain files or Antora, new or adopted. | Fixtures on which the full Harbor suite passes: ≥ 4 of 4 |
| 4 | [QG-04 Consistent documentation](#qg-04) | Every inconsistency between ids, links, goals, scenarios, blocks, decisions and diagrams that a Check rule describes is reported, and the same way each time. | Check rules with a good and a bad case: ≥ 100 % |

| Pair | Trade-off | Winner | Guarantee |
|---|---|---|---|
| QG-01 / QG-02 | A user may want a generic answer written as it is, and the skill refuses to state it as a fact | QG-01 | The skill challenges a generic answer once, then writes an Open point or leaves the Entry out |
| QG-01 / QG-03 | A repository with code and no documentation holds few reasons, so a new documentation of it gets fewer decisions than the code suggests | QG-01 | An empty chapter is reported as info, never as an error |
| QG-01 / QG-04 | Gaps left open make chapters incomplete, so they cannot be checked against each other in full | QG-01 | Every gap carries a marker, and `todos` lists every Open point |
| QG-02 / QG-03 | Staging on yes needs a git repository and a file without unstaged changes | QG-02 | Elsewhere the skill proposes on copies under `.arc42/proposed/` |
| QG-02 / QG-04 | A skill leaves a finding in another skill's chapter in place instead of fixing it unasked | QG-02 | The finding names the skill that owns it, and the hand-off list passes it on |
| QG-03 / QG-04 | A plain-file system keeps a copy of the diagram style in every unit, and copies drift | QG-03 | The check reports a copy that differs from the system's style |

<a id="qg-01"></a>
#### QG-01 Faithful content

| | |
|---|---|
| Rank | 1 (beats QG-02, QG-03, QG-04) |
| Statement | Every sentence a skill writes comes from the user or from evidence the user confirmed, and a missing fact stays visible as a gap. |
| Why | A skill that turns thin answers into fluent text produces documentation that looks finished and says nothing ([ADR-0019](../adr/0019-skills-write-no-boilerplate-and-keep-gaps-visible.md#adr-0019)). |
| Serves | [`architect`](#sh-architect) |
| Q42 | `#reliable`, `#groundedness` |
| Floor | ≥ 2 of 3 |
| Not this goal | A complete document: a chapter not yet written is no defect |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-01) |

<a id="qg-02"></a>
#### QG-02 User control

| | |
|---|---|
| Rank | 2 (beats QG-03, QG-04, loses to QG-01) |
| Statement | No change to the documentation is accepted without the user's yes, and none is committed by a skill. |
| Why | Architecture, trade-offs and decisions stay with the human, and the skills run with the user's own permissions on the user's files. |
| Serves | [`architect`](#sh-architect) |
| Q42 | `#usable`, `#controllability` |
| Floor | ≤ 0 files |
| Not this goal | Asking before a file is written unstaged: the review happens on the unstaged change |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-02) |

<a id="qg-03"></a>
#### QG-03 Fit to real setups

| | |
|---|---|
| Rank | 3 (beats QG-04, loses to QG-01, QG-02) |
| Statement | The skills work on the documentation a team has: one repository or several, Markdown or AsciiDoc, plain files or Antora, new or adopted. |
| Why | One system uses one format and one Site, and the skills never convert between them ([ADR-0001](../adr/0001-links-not-includes-antora-opt-in.md#adr-0001)), so a setup the skills do not know is a system they cannot document. |
| Serves | [`architect`](#sh-architect) |
| Q42 | `#flexible`, `#adaptability` |
| Floor | ≥ 4 of 4 |
| Not this goal | Markdown site generators: their setup is left to the user |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-03) |

<a id="qg-04"></a>
#### QG-04 Consistent documentation

| | |
|---|---|
| Rank | 4 (loses to QG-01, QG-02, QG-03) |
| Statement | Every inconsistency between ids, links, goals, scenarios, blocks, decisions and diagrams that a Check rule describes is reported, and the same way each time. |
| Why | A small document that agrees with itself is better than a full one that contradicts itself ([Mission](../../MISSION.md)). |
| Serves | [`architect`](#sh-architect), [`contributor`](#sh-contributor) |
| Q42 | `#reliable`, `#consistency` |
| Floor | ≥ 100 % |
| Not this goal | Judging whether the content is right: the check runs no language model |
| Scenarios | [Quality Requirements](10-quality-requirements.md#scenarios-qg-04) |

<a id="section-stakeholders"></a>
### Stakeholders

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| <a id="sh-architect"></a>`architect` | Architect: documents a system with the plugin, in chat | The document says what they decided, in their format and language, and nothing changes behind their back | <!-- arc42:todo --> Open point: no source states what a user expects from this documentation, beside the README. |
| <a id="sh-maintainer"></a>`maintainer` | Maintainer: decides on spec changes and releases, and does the manual release check | A release that installs and runs, and licences that are respected | <!-- arc42:todo --> Open point: the maintainer has not stated what this documentation has to answer. |
| <a id="sh-contributor"></a>`contributor` | Contributor: a person or a coding agent that builds a ticket | Where a change belongs, what it must not import, and which checks it has to pass | The modules with their interfaces ([chapter 5](05-building-block-view.md#bb-tool-package)) and the rules that span them ([chapter 8](08-concepts.md#section-concepts)) |
| <a id="sh-arc42-authors"></a>`arc42-authors` | arc42 authors: own arc42 and Q42, the upstream of the bundled material | Adapted material is credited and stays under CC BY-SA 4.0 | Which files hold adapted material ([CON-01](02-architecture-constraints.md#con-01)) |

<!-- arc42:todo -->
Open point: Major stakeholders are not named yet, and the maintainer has not confirmed the roles, concerns and expectations above.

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
| `flow` | A connection |
| `key` | The one connection the diagram is about |
