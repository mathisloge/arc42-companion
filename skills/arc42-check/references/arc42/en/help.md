<!--
Source: https://github.com/arc42/arc42-template/tree/b0620339647143e1f15a689a97e36ab7fd886b74/EN/adoc
Adapted from the arc42 template by Gernot Starke, Peter Hruschka and contributors of the arc42 community.
Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ (LICENSE at the root of this reference folder).
Changes: the template's help blocks shortened to Contents, Motivation and Form for each chapter-map key; the requirements overview's help given its own key 1.1; examples, figures, sub-section help and literature references left out; no help for 1.4, which the template does not have.
-->

# arc42 help text, English

The help text a scaffolded chapter page carries as a source comment, one section per chapter-map key except 1.4, whose help is plugin-authored: `references/companion/help-1.4.md`.
Copy the text below a key's heading verbatim, line by line, into that key's comment.
The text never holds a comment terminator, so it fits a Markdown `<!-- -->` comment and AsciiDoc `//` lines alike.

## 1

Introduction and goals: the requirements and driving forces that architects and the
development team must consider: underlying business goals, essential features and functional
requirements, quality goals for the architecture, and the relevant stakeholders and their
expectations.
See https://docs.arc42.org/section-1/ in the arc42 documentation.

## 1.1

Requirements overview: a short description of the functional requirements and driving forces,
or an extract of them: why the system exists and its essential features. Link to existing
requirements documents (with version and location) and keep the excerpt as short as possible.
See https://docs.arc42.org/section-1/ in the arc42 documentation.

## 1.2

Quality goals: the top three (max five) quality goals for the architecture whose fulfillment
is of highest importance to the major stakeholders. These are quality goals for the
architecture, not project goals.
Be very concrete about these qualities and avoid buzzwords: they influence fundamental
architectural decisions.
For an open collection of qualities, definitions and example requirements, see the Q42
quality model at https://quality.arc42.org.

## 1.3

Stakeholders: an explicit overview of the people, roles or organizations that should know
the architecture, have to be convinced of it, have to work with the architecture or the code,
need the documentation for their work, or decide about the system or its development.
Know all parties involved in or affected by the system, or you may get nasty surprises
later. Stakeholders determine the extent and the level of detail of your work.
Form: role names, contacts, and their expectations of the architecture documentation.
Identify their documentation needs here; do not repeat their requirements.

## 2

Architecture constraints: any requirement that constrains architects in their freedom of
design and implementation decisions or decisions about the development process. Some are
valid for whole organizations.
Architects should know exactly where they are free in their design decisions and where they
must adhere to constraints. Constraints must always be dealt with; they may be negotiable.
Form: simple tables of constraints with explanations, if needed subdivided into technical
constraints, organizational and political constraints, and conventions.
See https://docs.arc42.org/section-2/ in the arc42 documentation.

## 3

Context and scope: delimits your system (your scope) from all its communication partners
(neighbouring systems and users, the context of your system), and so specifies the external
interfaces. If necessary, separate the business context (domain-specific inputs and outputs)
from the technical context (channels, protocols, hardware).
The domain and technical interfaces to communication partners are among the most critical
aspects of your system. Make sure you completely understand them.
Form: context diagrams, or lists of communication partners and their interfaces.
See https://docs.arc42.org/section-3/ in the arc42 documentation.

## 4

Solution strategy: a short summary and explanation of the fundamental decisions and
solution strategies that shape the architecture: technology decisions, the top-level
decomposition, how key quality goals are achieved, and relevant organizational decisions.
These decisions are the cornerstones of the architecture and the foundation for many
detailed decisions.
Form: keep the explanations short. Motivate what was decided and why, based on the problem
statement, quality goals and key constraints, and refer to details in later sections.
See https://docs.arc42.org/section-4/ in the arc42 documentation.

## 5

Building block view: the static decomposition of the system into building blocks (modules,
components, subsystems, packages, layers, ...) and their dependencies. This view is
mandatory for every architecture documentation.
It keeps an overview of the source code by making its structure understandable through
abstraction, so you can talk with stakeholders without implementation details.
Form: a hierarchy of white boxes and black boxes. Level 1 is the white box of the overall
system with the black boxes of its building blocks; level 2 zooms into some of them, and so
on. Prefer relevance over completeness.
See https://docs.arc42.org/section-5/ in the arc42 documentation.

## 6

Runtime view: concrete behaviour and interactions of the building blocks, as scenarios:
important use cases or features, interactions at critical external interfaces, operation and
administration (start-up, shutdown), and error and exception scenarios.
Choose scenarios by their architectural relevance: document a representative selection, not
a large number.
Form: numbered lists of steps, activity diagrams or flow charts, sequence diagrams, or state
machines.
See https://docs.arc42.org/section-6/ in the arc42 documentation.

## 7

Deployment view: the technical infrastructure that executes your system (environments,
computers, processors, channels, net topologies) and the mapping of building blocks to it.
Document every relevant environment, such as development, test and production.
Software does not run without hardware, and the infrastructure can influence the system and
its cross-cutting concepts.
Form: deployment diagrams, or any diagram that shows the nodes and channels of the
infrastructure, zooming into the technical context of chapter 3.
See https://docs.arc42.org/section-7/ in the arc42 documentation.

## 8

Cross-cutting concepts: practices, patterns, regulations or solution ideas that concern
several building blocks.
Concepts form the basis of the conceptual integrity (consistency, homogeneity) of the
architecture.
Form: pick only the most-needed topics for your system and give each its own sub-section:
concept papers, example implementations, or model excerpts and scenarios.
See https://docs.arc42.org/section-8/ in the arc42 documentation.

## 9

Architecture decisions: important, expensive, large-scale or risky architecture decisions,
with their rationales. A decision selects one alternative based on given criteria.
Avoid redundancy: refer to chapter 4, which already holds the most important decisions.
Stakeholders should be able to comprehend and retrace your decisions.
Form: an ADR for every important decision, or a list ordered by importance and consequences.
See https://docs.arc42.org/section-9/ in the arc42 documentation.

## 10

Quality requirements: all relevant quality requirements. The most important ones are the
quality goals of 1.2 and are only referenced here; this chapter also holds requirements of
lesser importance.
Quality requirements influence architectural decisions, so know which qualities really
matter to your stakeholders, in a specific and measurable way.
See https://docs.arc42.org/section-10/ in the arc42 documentation, and the Q42 quality model
at https://quality.arc42.org.

## 10.1

Quality requirements overview: an overview or summary of the quality requirements, for
example by categories or topics, or as a quality tree with "quality" at its root.

## 10.2

Quality scenarios: make quality requirements concrete, so you can decide whether they are
met. Keep each scenario specific and measurable.
Usage scenarios describe the runtime reaction to a stimulus, including efficiency and
performance. Change scenarios describe the effect of a modification or extension of the
system or its environment.

## 11

Risks and technical debts: the identified technical risks and technical debts, ordered by
priority.
"Risk management is project management for grown-ups" (Tim Lister, Atlantic Systems Guild).
Management stakeholders need this list for the overall risk analysis.
Form: a list of risks and technical debts, with suggested measures to minimize, mitigate or
avoid the risks or reduce the debts.
See https://docs.arc42.org/section-11/ in the arc42 documentation.

## 12

Glossary: the most important domain and technical terms that your stakeholders use when
discussing the system. It can also serve as the source for translations.
Define your terms clearly, so that all stakeholders understand them the same way and use
no synonyms or homonyms.
Form: a table with the columns Term and Definition.
See https://docs.arc42.org/section-12/ in the arc42 documentation.
