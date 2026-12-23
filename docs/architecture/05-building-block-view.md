<a id="section-building-block-view"></a>
## Building Block View

```d2
# arc42:style begin
vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
    theme-overrides: {N1: "#172033"; N2: "#475569"; N3: "#94a3b8"; N4: "#cbd5e1"; N5: "#e2e8f0"; N6: "#f1f5f9"; N7: "#ffffff"; B1: "#51617a"; B2: "#51617a"; B3: "#dbe4f0"; B4: "#eaf0f8"; B5: "#f3f6fb"; B6: "#ffffff"; AA2: "#51617a"; AA4: "#dbe4f0"; AA5: "#eaf0f8"; AB4: "#dbe4f0"; AB5: "#eaf0f8"}
    dark-theme-overrides: {N1: "#e8edf5"; N2: "#b3bfd0"; N3: "#64748b"; N4: "#475569"; N5: "#334155"; N6: "#1b2536"; N7: "#0d1422"; B1: "#8fa1ba"; B2: "#8fa1ba"; B3: "#2a3850"; B4: "#141e30"; B5: "#1a263b"; B6: "#223049"; AA2: "#8fa1ba"; AA4: "#2a3850"; AA5: "#1a263b"; AB4: "#2a3850"; AB5: "#1a263b"}
  }
}
classes: {
  subject: {shape: rectangle; style: {fill: "#0f766e"; stroke: "#0d9488"; font-color: "#ffffff"; stroke-width: 3; border-radius: 10}}
  block: {shape: rectangle; style: {border-radius: 10}}
  external: {shape: rectangle; style: {fill: transparent; stroke-dash: 4; border-radius: 10}}
  actor: {shape: person; label.near: outside-top-center; style: {fill: "#5b6b82"; stroke: "#8291a8"}}
  boundary: {shape: rectangle; style: {stroke: "#0d9488"; stroke-width: 1.5; stroke-dash: 2; border-radius: 14; font-size: 20}}
  node: {shape: rectangle; style: {3d: true; border-radius: 0}}
  flow: {style: {stroke-width: 1.5}}
  key: {style: {stroke: "#0d9488"; stroke-width: 3; bold: true}}
}
# arc42:style end
vars: {d2-config: {layout-engine: elk}}
direction: right
arc42-companion: "arc42-companion\nwrites arc42 chapters" {
  class: boundary
  if-interview: "Interview" {shape: port}
  if-plugin: "Plugin" {shape: port}
  if-working-tree: "Working tree" {shape: port}
  if-system-link: "System link" {shape: port}
  if-installation: "Installation" {shape: port}
  if-documentation-site: "Documentation site" {shape: port}
  if-publishing: "Publishing" {shape: port}
  if-ci: "CI" {shape: port}
  if-releases: "Releases" {shape: port}
  if-editor-view: "Editor view" {shape: port}
  if-review-page: "Review page" {shape: port}
  skills: "Skills\ninterview the architect and write chapters" {class: block}
  shared-reference: "Shared reference\nholds what several skills follow" {class: block}
  tool-package: "Tool package\nruns every deterministic step" {class: block}
  review-pane: "Review pane\nshows a write beside the chat" {class: block}
  evaluation: "Evaluation data\nholds Fixtures, Personas and judges" {class: block}
  ci-scripts: "CI and release\nchecks and releases the plugin" {class: block}
  review-pane -> if-working-tree: {class: flow}
  if-interview -> skills: {class: key}
  if-plugin -> skills: {class: flow}
  if-plugin -> review-pane: {class: flow}
  skills -> if-working-tree: {class: flow}
  tool-package -> if-working-tree: {class: flow}
  skills -> if-system-link: {class: flow}
  tool-package -> if-system-link: {class: flow}
  skills -> if-installation: {class: flow}
  ci-scripts -> if-documentation-site: {class: flow}
  ci-scripts -> if-publishing: {class: flow}
  if-ci -> ci-scripts: {class: flow}
  ci-scripts -> if-releases: {class: flow}
  tool-package -> if-editor-view: {class: flow}
  tool-package -> if-review-page: {class: flow}
  skills -> tool-package: "runs a subcommand via Run command (npx)" {class: flow}
  skills -> review-pane: "hands over a write via review_write" {class: flow}
  review-pane -> tool-package: "asks for the laid-out write via Review view (JSON)" {class: flow}
  shared-reference -> skills: "is copied into" {class: flow}
  evaluation -> skills: "sets test cases for" {class: flow}
  ci-scripts -> tool-package: "tests, versions and packs" {class: flow}
}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** The skills hold only instructions, so that they stay portable and still work when the tool cannot start, and every step a script decides sits in the tool package, where it is tested without a language model ([Repository layout](../spec/packaging-and-releases.md#1-repository-layout)).
The review pane is separate because it needs Claude Code's mod runtime, and nothing depends on it ([ADR-0026](../adr/0026-skills-present-through-text-rules-and-the-cli-a-write-is-reviewed-unstaged.md#adr-0026)).

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-run-command"></a>Run command | [skills](#bb-skills) | [tool-package](#bb-tool-package) | a subcommand with its files and flags, answered by text and an exit code |
| <a id="if-review-write"></a>review_write | [skills](#bb-skills) | [review-pane](#bb-review-pane) | the paths of the files of one write |
| <a id="if-review-view"></a>Review view | [review-pane](#bb-review-pane) | [tool-package](#bb-tool-package) | the blocks of one write in order, each sketch's SVG text, and the number of the view's `format` |

<a id="bb-skills"></a>
### Skills

| | |
|---|---|
| Responsibility | Twelve instruction sets that interview the architect, write the chapters they own, and hand findings to each other through hand-off lists. |
| Interfaces | [Interview](03-context-and-scope.md#if-interview), [Plugin](03-context-and-scope.md#if-plugin), [Working tree](03-context-and-scope.md#if-working-tree), [System link](03-context-and-scope.md#if-system-link), [Installation](03-context-and-scope.md#if-installation), [Run command](#if-run-command), [review_write](#if-review-write) |
| Code | `skills/` |

<a id="bb-shared-reference"></a>
### Shared reference

| | |
|---|---|
| Responsibility | The one source of what several skills follow: shared behaviour, forms, the run command, the default conventions, and the material adapted from arc42 and Q42. |
| Code | `shared/` |

<a id="bb-review-pane"></a>
### Review pane

| | |
|---|---|
| Responsibility | Draws the review view of one write beside the chat and turns a click on Yes or No into staging or undoing it. |
| Interfaces | [Plugin](03-context-and-scope.md#if-plugin), [Working tree](03-context-and-scope.md#if-working-tree), [review_write](#if-review-write), [Review view](#if-review-view) |
| Code | `hooks/` |

The review pane is a module of the plugin, not of the tool package ([packaging and releases](../spec/packaging-and-releases.md#1-repository-layout)).
It reaches the tool package in two ways only, and CI fails on any other import:

- it runs the CLI: a `--version` probe to choose it, then one `changes <file>… --json --preview` per write;
- `draw-view.ts` alone imports the types of the review view from `ts/commands/review-view.ts`, as types only.

It hides which CLI runs, how each block of the view is drawn, and what Yes and No do in git.

**Where to read next:** [the tool, the pane and its buttons](../../hooks/register.tsx), [drawing the view and checking its format](../../hooks/draw-view.ts), [which CLI runs](../../hooks/choose-cli.ts).

**Rejected.** Laying the write out in the pane: the pane and the Review page would each hold a layout, and the two would drift ([ADR-0028](../adr/0028-the-pane-and-the-review-page-draw-one-review-view.md#adr-0028)).

<a id="bb-evaluation"></a>
### Evaluation data

| | |
|---|---|
| Responsibility | The frozen inputs that show whether a skill does its job: Fixtures, Personas with their hidden Answer keys, and the judges' rubrics. |
| Code | `evals/` |

<a id="bb-ci-scripts"></a>
### CI and release

| | |
|---|---|
| Responsibility | Decides whether a pull request may merge, copies the shared reference into the skills, cuts every release with one version for plugin and tool, and publishes the documentation site. |
| Interfaces | [Publishing](03-context-and-scope.md#if-publishing), [CI](03-context-and-scope.md#if-ci), [Releases](03-context-and-scope.md#if-releases), [Documentation site](03-context-and-scope.md#if-documentation-site) |
| Code | `scripts/`, `docs-site/` |

The workflows that call these scripts are in `.github/workflows/`.

<a id="bb-tool-package"></a>
### Tool package

| | |
|---|---|
| Responsibility | Runs every step a script can decide: the check, the diagrams, the quality tree, the Change summary and the Review page. |
| Interfaces | [Working tree](03-context-and-scope.md#if-working-tree), [System link](03-context-and-scope.md#if-system-link), [Editor view](03-context-and-scope.md#if-editor-view), [Review page](03-context-and-scope.md#if-review-page), [Run command](#if-run-command), [Review view](#if-review-view) |
| Code | `ts/` |
| Why refined | [Contributors](01-introduction-and-goals.md#sh-contributor) need to know which module a change belongs to, and CI fails an import against the module arrows. |

```d2
# arc42:style begin
vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
    theme-overrides: {N1: "#172033"; N2: "#475569"; N3: "#94a3b8"; N4: "#cbd5e1"; N5: "#e2e8f0"; N6: "#f1f5f9"; N7: "#ffffff"; B1: "#51617a"; B2: "#51617a"; B3: "#dbe4f0"; B4: "#eaf0f8"; B5: "#f3f6fb"; B6: "#ffffff"; AA2: "#51617a"; AA4: "#dbe4f0"; AA5: "#eaf0f8"; AB4: "#dbe4f0"; AB5: "#eaf0f8"}
    dark-theme-overrides: {N1: "#e8edf5"; N2: "#b3bfd0"; N3: "#64748b"; N4: "#475569"; N5: "#334155"; N6: "#1b2536"; N7: "#0d1422"; B1: "#8fa1ba"; B2: "#8fa1ba"; B3: "#2a3850"; B4: "#141e30"; B5: "#1a263b"; B6: "#223049"; AA2: "#8fa1ba"; AA4: "#2a3850"; AA5: "#1a263b"; AB4: "#2a3850"; AB5: "#1a263b"}
  }
}
classes: {
  subject: {shape: rectangle; style: {fill: "#0f766e"; stroke: "#0d9488"; font-color: "#ffffff"; stroke-width: 3; border-radius: 10}}
  block: {shape: rectangle; style: {border-radius: 10}}
  external: {shape: rectangle; style: {fill: transparent; stroke-dash: 4; border-radius: 10}}
  actor: {shape: person; label.near: outside-top-center; style: {fill: "#5b6b82"; stroke: "#8291a8"}}
  boundary: {shape: rectangle; style: {stroke: "#0d9488"; stroke-width: 1.5; stroke-dash: 2; border-radius: 14; font-size: 20}}
  node: {shape: rectangle; style: {3d: true; border-radius: 0}}
  flow: {style: {stroke-width: 1.5}}
  key: {style: {stroke: "#0d9488"; stroke-width: 3; bold: true}}
}
# arc42:style end
direction: down
skills: "Skills\ninterview the architect and write chapters" {class: block}
review-pane: "Review pane\nshows a write beside the chat" {class: block}
tool-package: "Tool package\nruns every deterministic step" {
  class: boundary
  direction: down
  if-working-tree: "Working tree" {shape: port}
  if-system-link: "System link" {shape: port}
  if-editor-view: "Editor view" {shape: port}
  if-review-page: "Review page" {shape: port}
  cli: "cli\nparses arguments and sets the exit code" {class: block}
  commands: "commands\nruns one subcommand" {class: block}
  engine: "engine\nruns the rules over the units" {class: block}
  report: "report\nlays out the findings" {class: block}
  rules: "rules\ndecides one condition per rule" {class: block}
  domain: "domain\nreads chapters into typed views" {class: block}
  workspace: "workspace\nloads the units a run needs" {class: block}
  diagrams: "diagrams\nvalidates, formats and renders D2" {class: block}
  document: "document\nreads one page in its format" {class: block}
  entries: "entries\ndeclares Entry kinds and ids" {class: block}
  labels: "labels\nresolves Label texts" {class: block}
  q42: "q42\nlooks up quality tags" {class: block}
}
skills -> tool-package.cli: "runs a subcommand via Run command (npx)" {class: flow}
review-pane -> tool-package.cli: "asks for the laid-out write via Review view (JSON)" {class: flow}
tool-package.cli -> tool-package.commands: "hands over the parsed arguments" {class: flow}
tool-package.commands -> tool-package.workspace: "opens" {class: flow}
tool-package.commands -> tool-package.engine: "asks for findings" {class: flow}
tool-package.commands -> tool-package.report: "asks for the text" {class: flow}
tool-package.commands -> tool-package.q42: "looks up tags in" {class: flow}
tool-package.engine -> tool-package.rules: "runs" {class: flow}
tool-package.rules -> tool-package.domain: "asks for views" {class: key}
tool-package.domain -> tool-package.workspace: "reads the snapshot of" {class: flow}
tool-package.domain -> tool-package.entries: "takes Entry kinds from" {class: flow}
tool-package.domain -> tool-package.labels: "matches Labels with" {class: flow}
tool-package.workspace -> tool-package.document: "reads pages with" {class: flow}
tool-package.workspace -> tool-package.diagrams: "checks each diagram with" {class: flow}
tool-package.workspace -> tool-package.if-working-tree: {class: flow}
tool-package.commands -> tool-package.if-working-tree: {class: flow}
tool-package.workspace -> tool-package.if-system-link: {class: flow}
tool-package.commands -> tool-package.if-editor-view: {class: flow}
tool-package.commands -> tool-package.if-review-page: {class: flow}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** The spec says what the tool does, and this whitebox says how its code is cut.
A module is deep: a small interface over a lot of behaviour, so that callers and tests learn little and a change stays local.
The diagram shows the main calls.
The complete list of allowed imports is the rule [Imports point one way](08-concepts.md#concept-import-direction).

**Names.** Code uses the terms of the [glossary](../../GLOSSARY.md) and never a synonym: `DocumentationUnit`, `SetupRecord`, `CheckRule`, `Finding`, `QualityGoal`.
A *strict form* is the table or field layout a chapter's Entries have, a *view* is what `domain` read from one chapter or concept, and a *seam* is a place where one variant can stand in for another.

**Rejected.** A seam per external library (YAML, colour, glob): each would have a single adapter, so nothing varies there, and the module that owns the library uses it directly.

<a id="bb-document"></a>
#### document

| | |
|---|---|
| Responsibility | Reads one page into one structure for Markdown and AsciiDoc. Where the spec treats the two differently, a flag of the page's format says so. |
| Code | `ts/document/` |

It hides the markup of both formats, the parsers Asciidoctor.js and Sätteri, and how sections nest and end.

**Where to read next:** [what a page holds and what a format gives](../../ts/document/page.ts), [the page outline](../../ts/document/outline.ts), [reading a cell, a field value or a line](../../ts/document/inline.ts), [the format registry](../../ts/document/formats/index.ts).

**Adding a page format** takes these steps:

1. Write its adapter folder in `ts/document/formats/`, add its name to `FormatName` in `page.ts` and enter it in `FORMATS`.
2. Add its links, anchors, comments and presentation markup to `inline.ts` and `presentation.ts`, which hold patterns of their own.
3. Regenerate the Setup record's JSON schema with `scripts/setup-record-schema.mjs`.
4. Add its name, suffix and syntax to `scripts/check-format-locality.mjs`, or CI misses them outside `document`.
5. Add cases in the new format for the Check rules and the subcommands.

Other modules change only for a difference that no flag of `Format` names yet.

**Rejected.** Format knowledge in each module that needs it: every new construct would need a patch in each, and a third format would touch them all.

<a id="bb-entries"></a>
#### entries

| | |
|---|---|
| Responsibility | Declares every Entry kind and id form once, as pure data and matchers over strings. |
| Code | `ts/entries/` |

It hides how the pattern of each anchor and id is built, and how two ADR ids compare.

**Where to read next:** [the Entry kinds and their matchers](../../ts/entries/index.ts), [the table forms that name the kind of their rows](../../ts/domain/forms.ts).

**Adding an Entry kind** takes these steps:

1. Add its row to the spec's [*Entry kinds* table](../spec/documentation-structure.md#6-ids), in a pull request of its own.
2. Add its entry to `ENTRY` in `ts/entries/index.ts`.
3. Regenerate the kinds block of `shared/companion/arc42-entries.js` with `scripts/entry-kinds-script.mjs`, then the shared reference. CI fails on a stale block.
4. For a kind written as a table row, name it in its table form in `ts/domain/forms.ts` and list the form in `TABLE_FORMS` there. Otherwise a row without an anchor gets the one kind of its chapter, or none.
5. Add a reader in `domain` when a Check rule needs its fields.

The outline and the Change summary recognise its anchors from the entry alone.

<a id="bb-labels"></a>
#### labels

| | |
|---|---|
| Responsibility | Gives the text of a Label and the help text of a chapter for a unit, and the Labels an English text belongs to. |
| Code | `ts/labels/` |

It hides the bundled Label and help files, the unit's overrides and the fallback to English.

**Where to read next:** [what the Labels of a unit answer](../../ts/labels/index.ts), [the Label keys and their English texts](../../shared/arc42-cc-by-sa/en/labels.yml).

<a id="bb-workspace"></a>
#### workspace

| | |
|---|---|
| Responsibility | Finds every documentation unit and loads those a run needs into an immutable snapshot, with what differs between [Sites](../../GLOSSARY.md) already answered. |
| Interfaces | [Working tree](03-context-and-scope.md#if-working-tree), [System link](03-context-and-scope.md#if-system-link) |
| Code | `ts/workspace/` |

It hides how a unit is found, how `arc42.yml` is read and validated, git, fetching another repository, and the Site of each unit.

**Where to read next:** [asking for units](../../ts/workspace/units.ts), [how a unit is found](../../ts/workspace/discovery.ts), [what a unit offers](../../ts/workspace/unit.ts), [what a Site answers](../../ts/workspace/site.ts), [the diagram style](../../ts/workspace/diagram-style.ts).

**Adding a Site** is one adapter in `ts/workspace/sites/`, its entry in `kinds.ts`, `antora-format.ts` and `index.ts` there, and its fields and their rules in the Setup record's schema.
The Check rules that read `site.kind` need a look too.

**Rejected.** Passing on what only one Site has, such as an Antora component name: every reader would then have to know each Site.

<a id="bb-domain"></a>
#### domain

| | |
|---|---|
| Responsibility | Turns the pages of a unit into typed, located objects, one view per concept, so that no rule reads markup. |
| Code | `ts/domain/` |

It hides how each strict form is written in both page formats, when a chapter counts as Not yet written, what an Entry holds, how a text is compared, and D2's statement tree.

**Where to read next:** [what a reader and a view are](../../ts/domain/index.ts), [what an Entry holds](../../ts/domain/outline.ts), [the forms a text is compared in](../../ts/domain/text.ts), [the model of the Change summary](../../ts/domain/changes/index.ts).

**Adding a domain concept** takes these steps:

1. Write one reader in `ts/domain/` and export it from `index.ts`. The reader of one chapter is a `chapterReader` ([`chapters.ts`](../../ts/domain/chapters.ts)): it gives null while the chapter cannot be read, and `asWritten` for the few that decide even then. Any other reader is memoised with `perUnit`.
2. Declare a new strict form in [`forms.ts`](../../ts/domain/forms.ts), with its chapter's entry in `FORMS`, so that CR-SET-06 reports a chapter that is not in it. A table form also goes into `TABLE_FORMS`.
3. Add new column and field names as Labels to `shared/arc42-cc-by-sa/en/labels.yml`, and rebuild the shared reference.

A new Entry kind belongs to [entries](#bb-entries).

<a id="bb-rules"></a>
#### rules

| | |
|---|---|
| Responsibility | Holds each Check rule as one short, pure function over the views of `domain`. |
| Code | `ts/rules/` |

Each rule hides one condition, and the module adds only how the rules are declared, loaded and ordered.

**Where to read next:** [what a rule declares and reads](../../ts/rules/rule.ts), [how the rules are loaded](../../ts/rules/index.ts), [who owns a finding](../../ts/rules/owner.ts), [the rules](../../ts/rules/catalogue/).

**Adding a Check rule** starts in the catalogue of the [check rules](../spec/check-rules.md), in a pull request of its own.
Then it is one file `ts/rules/catalogue/<rule-id>.ts`, its line in `ts/rules/all.ts`, and at least one `good*` and one `bad*` folder under `tests/rules/<rule-id>/`, the `bad*` one with its `expected.json`.
A new rule family also needs its place in `FAMILIES` in `rule.ts`.
When the rule needs a fact no `domain` view offers, the fact goes into the view, not into the rule.

**Rejected.** A list in each rule of all the chapters it skips on: it repeats which views the rule reads, and the two can disagree.
Instead the view of a chapter that cannot be read is null, and the type check makes every rule answer that.
Only a rule that still decides while a chapter is absent lists that chapter, and `engine` applies the list.

<a id="bb-engine"></a>
#### engine

| | |
|---|---|
| Responsibility | Decides which rules run on which unit, who owns each finding and Open point, and which of them a run reports. |
| Code | `ts/engine/` |

It hides chapter skips, suppressions, the owner of a page, the hand-off order and sorting.

**Where to read next:** [running and narrowing a check](../../ts/engine/index.ts), [who owns a location](../../ts/engine/owner.ts), [suppressions](../../ts/engine/suppressions.ts).

<a id="bb-report"></a>
#### report

| | |
|---|---|
| Responsibility | Lays out the result of a check as text, as the owner text of `check --owner`, or as JSON. |
| Code | `ts/report/` |

It hides grouping, colour, the Hand-off block and the ready-to-paste ignore comment.

**Where to read next:** [the three layouts](../../ts/report/index.ts).

<a id="bb-diagrams"></a>
#### diagrams

| | |
|---|---|
| Responsibility | Decides what a diagram looks like once published, and validates, formats, compares and draws it in that form. |
| Code | `ts/diagrams/` |

It hides D2.js and its loading, how a diagram's style is found, expanded and written, the hash of a Diagram bridge, and which blocks and macros are diagrams of which kind.
It holds no page syntax: the page's Format in `document` reads the blocks.

**Where to read next:** [a diagram as published](../../ts/diagrams/published.ts), [the diagrams of a page](../../ts/diagrams/extract.ts), [writing the style](../../ts/diagrams/refresh.ts), [comparing a diagram with its before](../../ts/diagrams/preview.ts).

<a id="bb-q42"></a>
#### q42

| | |
|---|---|
| Responsibility | Answers which Q42 characteristic or dimension a tag names. |
| Code | `ts/q42/` |

It hides the bundled characteristic list in `data/q42/`, which stays under CC BY-SA 4.0 ([CON-01](02-architecture-constraints.md#con-01)), and how a synonym resolves.

**Where to read next:** [how a tag is resolved](../../ts/q42/index.ts).

<a id="bb-commands"></a>
#### commands

| | |
|---|---|
| Responsibility | Wires the modules above into one function per subcommand, words what it prints except the check's report, and is the only module that writes into the working tree. |
| Interfaces | [Working tree](03-context-and-scope.md#if-working-tree), [Editor view](03-context-and-scope.md#if-editor-view), [Review page](03-context-and-scope.md#if-review-page) |
| Code | `ts/commands/` |

It hides the wording and layout of the Change summary, how a write is shown for review, and the workspace folder `.arc42/`.

**Where to read next:** [the contract of a subcommand](../../ts/commands/index.ts), [how a change is said](../../ts/commands/said.ts), [the layout that the pane and the Review page draw](../../ts/commands/view.ts), [showing a write for review](../../ts/commands/reviewer.ts).

**Adding a subcommand** is one function in its own file in `ts/commands/`, its arguments and options in `ts/cli/index.ts`, and its cases through `run` in `tests/`.
Its contract goes into the [subcommand table](../spec/tool-package.md#subcommands) of the spec first, in a pull request of its own.

**Adding a way to show a write for review** is one `Reviewer` in `reviewer.ts` and its condition in `reviewerFor`.
What it opens files with is an adapter in `ts/commands/`, an optional field of `Io` in `io.ts`, a re-export in `ts/cli/index.ts` and a value in `ts/cli/bin.ts`.
The type check does not notice a field the `bin` leaves out: the installed tool then never picks the new way.

<a id="bb-cli"></a>
#### cli

| | |
|---|---|
| Responsibility | The package's one external seam: parses the arguments and turns an outcome into an exit code. |
| Interfaces | [Run command](#if-run-command), [Review view](#if-review-view) |
| Code | `ts/cli/` |

It hides the argument parser and how a usage or environment problem becomes exit code 2.

**Where to read next:** [`run` and every subcommand's options](../../ts/cli/index.ts), [what the installed tool runs with](../../ts/cli/bin.ts), [what a run can be given](../../ts/commands/io.ts).
