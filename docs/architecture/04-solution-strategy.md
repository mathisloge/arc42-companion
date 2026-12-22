<a id="section-solution-strategy"></a>
## Solution Strategy

<a id="sa-01"></a>
### SA-01 Interview, then write only what was said

A skill refines one Entry at a time in questions, and a question without an answer becomes a visible Open point, so no sentence has to be made up to finish a chapter.

*Serves*: [QG-01](01-introduction-and-goals.md#qg-01) · *Details*: [ADR-0017](../adr/0017-skills-refine-one-entry-at-a-time.md#adr-0017), [ADR-0019](../adr/0019-skills-write-no-boilerplate-and-keep-gaps-visible.md#adr-0019), [ADR-0024](../adr/0024-chapter-4-is-a-map-of-approaches-and-decisions-are-never-invented.md#adr-0024)

<a id="sa-02"></a>
### SA-02 Test the interviews on simulated users

A simulated user knows facts the skill has to ask for, which shows whether a skill probes or invents.

*Serves*: [QG-01](01-introduction-and-goals.md#qg-01) · *Details*: [ADR-0005](../adr/0005-harbor-evals-with-simulated-users.md#adr-0005), [Evaluation data](05-building-block-view.md#bb-evaluation)

<a id="sa-03"></a>
### SA-03 Let git hold the proposal

The working tree carries the proposal and the index carries what the user accepted, so accepting and undoing are plain git operations that need no store of our own.

*Serves*: [QG-02](01-introduction-and-goals.md#qg-02) · *Details*: [Write review](08-concepts.md#concept-write-review), [ADR-0026](../adr/0026-skills-present-through-text-rules-and-the-cli-a-write-is-reviewed-unstaged.md#adr-0026)

<a id="sa-04"></a>
### SA-04 Put format and Site behind adapters

Markdown, AsciiDoc, plain files and Antora differ only inside their adapter, so every skill and Check rule serves all of them.

*Serves*: [QG-03](01-introduction-and-goals.md#qg-03) · *Details*: [Adapters where something varies](08-concepts.md#concept-adapters), [ADR-0001](../adr/0001-links-not-includes-antora-opt-in.md#adr-0001)

<a id="sa-05"></a>
### SA-05 Keep the skills free of the tool

The instructions are files inside each skill and never come from the command-line tool, so a machine without Node still gets the interview and the written chapter.

*Serves*: [QG-03](01-introduction-and-goals.md#qg-03) · *Details*: [Repository layout](../spec/packaging-and-releases.md#1-repository-layout), [Skills](05-building-block-view.md#bb-skills)

<a id="sa-06"></a>
### SA-06 Decide consistency by script

Stable ids tie the chapters together, and one tool compares them without a language model, so the same documentation always gets the same findings.

*Serves*: [QG-04](01-introduction-and-goals.md#qg-04) · *Details*: [Deterministic output](08-concepts.md#concept-deterministic-output), [ADR-0023](../adr/0023-shared-elements-have-one-home.md#adr-0023), [Tool package](05-building-block-view.md#bb-tool-package)
