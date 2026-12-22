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

The mod is a module of the plugin, not of the tool package ([packaging and releases](../spec/packaging-and-releases.md#1-repository-layout)).
It reaches the tool package in two ways only:

- one CLI call per write, `changes <file>… --json --preview`;
- a type-only import of the review view's types from `ts/commands/review-view.ts`, by `draw-view.ts` alone, which re-exports `ReviewView` to the rest of the mod. The import is erased before the mod runs, so neither the installed plugin nor the mod's test copy needs `ts/`.

It draws the output's `review`, the view the Review page draws too, on every surface except the terminal, when its `format` is the mod's `FORMAT`.
It is split in three:

- `draw-view.ts` draws the view through a small drawing interface (`Draw`), exhaustive over the block kinds, and holds the format check (`viewOf`).
- `choose-cli.ts` (`chooseCli({ root, version, exists, run })`) picks the CLI of the plugin's own tree: the checkout's `build/cli/bin.js` first, then the run command's forms, each under the version check.
- `register.tsx` keeps what needs the mod runtime's `claude-code` types: the drawing interface in the engine's elements, the Yes and No buttons, git, and the wiring of `chooseCli` to the engine's file and process calls. It keeps a chosen CLI per mod load, and it does not keep a failed choice.

The first two are engine-free and typechecked with the package.
Only `register.tsx` and the mod's tests stay outside the `tsconfig`, because the `claude-code` types exist only in the mod runtime.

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
  workspace: "workspace\nloads every unit once" {class: block}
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

**Rejected.** A seam per external library (YAML, colour, glob): one adapter each is a hypothetical seam, so the module that owns the library uses it directly.

<a id="bb-document"></a>
#### document

| | |
|---|---|
| Responsibility | Reads one page into a structure that no longer shows whether it was Markdown or AsciiDoc. |
| Code | `ts/document/` |

It hides the inline link, anchor, code and comment syntax of both formats, Asciidoctor.js (with the conditional-line workaround and the raw-line scan), remark/mdast with GFM and front matter, format detection, and the outline's nesting, section ends and field-block test.
No Markdown or AsciiDoc syntax is written outside this module.

`readPage(file): Promise<Page>` is async because Asciidoctor.js loads asynchronously, and only `workspace` calls it, while opening.
A `Page` lists, all with `Location`s:

- **Headings.** The leading inline anchors of an AsciiDoc title count among the heading's anchors, not its text. `blockAnchors` holds the anchors above a heading of which the format renders only the last, none in Markdown. A heading also carries `idTitle` (what its format generates a section id from), `pageTitle` and `reftext`.
- **Anchors.** Explicit anchors, with their `reftext` where written, and `stackedAnchors`: the block anchors above a block that is no heading, where there are several.
- **The outline** ([Page outline](#page-outline)).
- **Blocks.** Tables (cells with lines), description-list items, source blocks, diagram macros and comments.
- **References.** Links, page-less cross references (`crossReferences`, each marked natural or not) and include directives (`includes`, each marked resolvable or not).
- **The rest.** Header attributes (`headerAttributes`), content lines and the page's `format`, a `Format`.

For reading a cell, a field value or a prose line it offers `plainText`, `replaceLinks`, `linksIn`, `anchorsIn`, `firstLinkText`, `withoutAnchors`, `wordsOf`, `isCommentLine`, `isMarkupLine`, `listItemText` and `linksOutward`.
`linksIn` gives the links a text holds, read as `page.links` reads them, through the format's `LineSyntax.links`.
`anchorsIn` gives the ids of its explicit anchors, through `LineSyntax.anchors`.
A `Name:: value` block is read as the outline's field blocks, like every other field line.
`sectionAt(page, line)` is a lookup in the outline: the innermost outline section holding a line, with its span and its parent.

<a id="page-formats"></a>
##### Page formats

A page format is a seam with two adapters, `ts/document/formats/markdown/` and `ts/document/formats/asciidoc/`.
Each exports one `Format`, the only place its syntax lives:

| Part | What it gives |
|---|---|
| Identity | `name` (`"markdown"`, `"asciidoc"`: the Setup record's `format` values come from the registry) and `suffixes` (`.md`, `.adoc`). |
| Read | `read(text): Promise<PageStructure>`: headings with their anchors and the block anchors of which only the last renders, anchors, tables, description items, source blocks (style, id, attribute and delimiter lines, content lines), diagram macros (name, target, line), comments, links, and the **regions** that are not prose (front matter, code blocks, comments, help blocks), each a line range. |
| Lines | `lines`, a `LineSyntax`: what a single line outside the regions holds (the marker, content, a field name, its anchors, presentation marks). Only the line scan inside `document` calls it. |
| Write | The few strings the tool writes into a page: `comment(text)` (a line comment: the Not-yet-written marker, `arc42:ignore`, the tree's marker), `diagramBlock(kind, id, lines)` (a fence or a delimited block), `include(target)` (null where the format has none) and `link(target, text)` (a link to another page, CR-LNK-13's fix). Callers build no syntax themselves. |
| Section id | `sectionId(idTitle, attribute, taken)`: the id the format generates for a section, null where it generates none. |
| Capabilities | The spec facts that differ by format, as named flags and never as a format name: `styleCarrier` (`"pasted"`: the D2 style block between `# arc42:style` markers, Markdown, or `"include"`: the style file's include, AsciiDoc, [ADR-0006](../adr/0006-diagram-style-copied-or-antora-partial.md#adr-0006)) and `presentationRoles` (whether its pages may carry `arc42-` roles, [ADR-0025](../adr/0025-presentation-is-a-site-setting-the-source-never-changes.md#adr-0025)). |

A region is found once, by the reader that parses the page.
The line scan (`prose`, `content`, `markers`, `fieldNames`) uses the regions and never finds delimiters itself.
Rules and views filter on a capability flag (CR-STY-29: no `presentationRoles`).
A D2 diagram carries its own `styleCarrier`, the format's except for an adopted D2 file, which is always `pasted`, and CR-STY-09 reads that.

`FORMATS` lists the adapters, and `formatOf(file)` picks one by suffix, null for a file that is no page.
Nothing outside `ts/document/formats/` branches on a format's name or suffix: code asks the page's `Format` (`page.format`) or the registry.
The Antora Site is the one exception by nature.
Antora pages are AsciiDoc, so `ts/workspace/sites/antora*.ts` may name the AsciiDoc format and `.adoc` and write `xref:`.
The Setup record asks the Antora Site which format it needs.

**Adding a format** is one adapter folder (reader, writer, capabilities), one entry in `FORMATS`, its Labels and its rule and subcommand cases.
No module outside `document` changes, unless the new format brings a capability the spec has not named yet.

**Rejected.** Format knowledge spread over the modules that need it (the line scan, the diagram extractor, `tree` and the report, each with a Markdown and an AsciiDoc branch).
Every page was scanned up to four times with different delimiter rules, a new construct such as front matter needed a patch in each, and a third format would touch every module.

<a id="page-outline"></a>
##### Page outline

`page.outline` is the one structure of a page.
`readPage` builds it once, from the Format's `PageStructure` and the line scan, alike in both Formats.
Every module that needs nesting, a section's span or a page's blocks in order reads it, and none rebuilds a heading stack.

- **Sections** are nested by heading level. Each has its heading (none for the text before the first heading), its span and its child sections.
- **Section end.** A section runs from its heading's line to its last non-blank line before the next heading of the same or a higher level, or before the page's end. `sectionAt`, a chapter's span, a removed section's `(n lines)` and every reader use this one section end.
- **One convention.** A section's `end` is exclusive, the line after its last line: a line lies in it when `start <= line < end`, and it has `end - start` lines. The outline, `sectionAt`, a section's own text before its first section below, and every caller that reads a span (`formFields`, the chapter readers, the Change summary) use it, and none converts it.
- **One type.** `document` has one section type, the outline's, and `sectionAt` returns the outline's own section. The decorated section of `domain` extends it.
- **Blocks** stand in page order, each with its span, inside the innermost section that holds it.
- **The page title.** The page's first heading is its title, decided once here: its section is marked `title`, and `titleOf(outline)` gives it. `workspace` (which page of an ADR folder is an ADR page) and `domain` (the decorated outline, an ADR page's reading) read it there and pick no first heading of their own.
- **Purely structural.** The outline holds no arc42 concept: no Entry, Entry kind, chapter, availability or Label. A Label line is a field block by its written name, and which Label a name says is the readers' matter. Which source block is a D2 diagram, and its key, stay in `diagrams`. `domain` decorates the outline ([Decorated outline](#decorated-outline)).

A block is one of:

- a **table row**: a body row of a table with a header row, with its cells;
- a **field**: one for every field line the Format recognises, with its name and value. A field line is a row of a headerless table, a description-list entry `Name:: value`, or a Label line (`page.fieldNames`: `Name: value`, `- **Name:** value`). A line that holds several fields separated by ` · ` gives one field per part that names a field. Field readers (`formFields`, the chapter readers, the Change summary) read these blocks and parse no field line of their own;
- a line that **brings something in**: an include, an image or a block macro, with what it brings;
- a **paragraph** of prose, continuation lines included;
- a **help paragraph**: a paragraph inside a help region;
- a **source block**, with its style.

**Field-block test.** A table is a field block when every cell of its header row is blank.
This one test serves the line scan's field names, the readers and the Change summary.
The AsciiDoc reader always takes a table's first row as its header, even when the table has no header row, so a headerless AsciiDoc table is a field block only when its first row is empty.
AsciiDoc writes field blocks as description lists, so this matters only for adopted pages.

<a id="bb-entries"></a>
#### entries

| | |
|---|---|
| Responsibility | Declares every Entry kind and id form once, as pure data and matchers over strings. |
| Code | `ts/entries/` |

It hides the regular expressions of every kind and id, the case rule, number comparison, id padding and the slug pattern.
It knows no page, unit, form or Label, and a chapter only as its key.
Rules get every one of these through `domain`:

- `ENTRY_KINDS`: the spec's *Entry kinds* table as data. Per kind its anchor prefix, name (`Quality goal`, …), chapters, numbered id form if any (`title`, `cited`, `anchor`), and its block role if it is written as a block. Each table form in `ts/domain/forms.ts` names the kind of its rows.
- `entryKindOf(anchor)`: the one anchor matcher, the prefix matched without case.
- `groupOf(anchor)`: the goal anchor a group anchor belongs to (`scenarios-qg-nn` → `qg-nn`).
- `adrId(text)`: an ADR id, any `<PREFIX>-<n>`, compared as prefix and number without case, through `adrKey(id)`. That is the one ADR comparison key (prefix in upper case, number without leading zeros), which `decisions` and every ADR comparison use.
- `idOf(kind, digits)`: an id in its numbered form. Written digits are kept as written, and a number given as a number is padded to two digits (`QG-03`, as CR-QG-03 names a goal no row ranks).
- `isSlug(id)`: the slug test, lowercase kebab-case.
- `keyOf(kind, anchor)`: an anchor's key, the one way an anchor is compared. CR-CPT-03 compares `keyOf(ENTRY.concept, anchor)` with `domain-model`, never a lowered anchor.
- `idToken(word)`: the restructure's id token ([the model](../spec/tool-package.md#the-model)).

**Adding an Entry kind** is one row in the spec's *Entry kinds* table and one entry in `ENTRY_KINDS`.
Readers, forms, checks and the Change summary pick it up from there.

<a id="bb-labels"></a>
#### labels

| | |
|---|---|
| Responsibility | Gives the text of a Label in the unit's language, and the Label a text says. |
| Code | `ts/labels/` |

`labelsFor(language, overrides): Labels` takes plain Setup record data, so `workspace` can use it without a cycle.
`Labels.text(key)` and `Labels.keyOf(text)` read in both directions.
It hides `labels.yml` per language, the `labels:` overrides of the unit and the system, and the English fallback.

<a id="bb-workspace"></a>
#### workspace

| | |
|---|---|
| Responsibility | Finds every documentation unit and loads all of it once into an immutable snapshot, with what differs between Sites already answered. |
| Interfaces | [Working tree](03-context-and-scope.md#if-working-tree), [System link](03-context-and-scope.md#if-system-link) |
| Code | `ts/workspace/` |

`openWorkspace({ cwd, offline, fetcher, d2 }): Promise<Workspace>` is the only async entry of the core.
Everything it returns is synchronous and immutable, and no Site appears in it.

A `DocumentationUnit` of `Workspace.units` gives:

- `name`, `folder`, `record`, `pages`, and `chapter(key)`: where a chapter-map entry sits.
- `system`: the resolved System documentation, or why it is unverified. A reached one carries `linkedBy`, the links on its pages that lead to the unit.
- `title`: under Antora the `title` in `antora.yml`, on a plain Site the level-1 heading of the navigation page, null when it has none.
- `diagramChecks`: the D2.js results per diagram. A System documentation that a Subsystem documentation reaches has one for its context diagram only, because that diagram's subject gives the system's name (CR-VIEW-01). D2.js is asked about one source once per run.
- `diagramStyle`: the style its diagrams follow, described below.
- `entryStylesheet`: the `arc42-entries.*` files it holds and its readable build file ([ADR-0025](../adr/0025-presentation-is-a-site-setting-the-source-never-changes.md#adr-0025)).
- `repository`: the git repository that holds it, with its top folder, its tracked files, and which code blocks equal a tracked file. Null outside git.
- `includes`: the files each page includes, read transitively.
- `siteAttributes`: the document attributes its Site sets, hard and soft. `attributesAt(file)` is the one lookup of an attribute's value on a page: the Site's hard value, the page header, its included files, then the Site's soft value.
- `rendersPage(file)` and `pageReference(from, to)`: which files its Site renders as pages, and how a link from one names another.
- `waitingForSetup`: set for a detected unit the check does not read before setup.
- `adrPages`: the unit's **ADR pages**, empty without `adr_pages`. Their pages are in `pages` too, also when the **ADR folder** sits outside the unit folder. Under Antora, `adr_pages` names a module or a `<module>/<folder>`.
- `commentFiles`: the files an `arc42:ignore` comment can sit in, the pages and the adopted D2 files.
- `diagramSources`: the text of each file a `d2::` diagram macro names, resolved by the Site, or why it is unresolved. It is in chapter-map order (page order within a chapter, a macro outside every chapter last), so the first referencing page of an adopted D2 file is the first in it.

**The diagram style.** `diagramStyle` says which style the diagrams follow, how it is shared (a copy or a partial, [ADR-0006](../adr/0006-diagram-style-copied-or-antora-partial.md#adr-0006)) and its `effective` style: the style file, else in a Markdown unit the default style.
`effective` is null exactly when `unread` says why, as facts:

- the unit's own style is not decided ([ADR-0029](../adr/0029-the-diagram-style-is-recorded-and-every-asciidoc-unit-has-a-style-file.md#adr-0029)): under Antora no `diagram_style`, an Antora candidate included, or `none`, or an AsciiDoc unit whose style file does not exist;
- else, in a Subsystem documentation that cannot read its system's style, the first case of the spec's *The system's style, unread* that applies.

`followedStyle` in `diagram-style.ts` decides it once, from the unit's own style file as its Site names it (`OwnStyle`: a fixed or recorded file, unrecorded, `none`, or the system's) and its system's.
It writes no words but the resolution's own reason, and every command and rule reads it.
The style file is a recorded or fixed fact: no Site reads it from what the diagrams include.

**Lookups by location.** Nothing else works out a chapter or a unit from a location:

- `chapterAt(unit, file, line)` is the one answer to "which chapter holds this line". An ADR page belongs to chapter 9 whole, and an adopted D2 file to the chapter of the macro that names it, so the owner of the page and every chapter skip follow from it. `workspace` itself knows nothing of owners.
- `pageLineOf` gives the page line that holds a location, for an adopted D2 file its macro's line. `chapterAt` and the owner of the page go through it.
- `unitOf(units, file)` is the one answer to "which unit holds this file", the innermost unit folder around it, for the subcommands that take a file.
- `chapterAnchor(key)` gives a chapter's or mapped section's fixed anchor from the chapter table (`section-quality-requirements-overview` for `10.1`). No other module writes a `section-` anchor as a literal.

**Diagrams in another version of a page:**

- `macroFiles(name, page, version?)` resolves and reads the macros of one version of a page. Its targets are resolved through the Site and read in a `FileVersion` (on disk without one, `IN_INDEX` for git's index), so a target is found and read in the same version.
- `diagramsOf(unit, name, text, version?)` reads the diagrams of another version of a page through it, for example git's index for the before of `d2 preview`.
- `adopters(file)` lists the units of the run whose macros name an adopted D2 file, in report order, each with its effective style. `differingStyles(unit, file)` gives them when their effective styles differ and all are decided (CR-STY-09, and `d2` then leaves the file's block as it is).

**What it hides.** Unit discovery, the D2.js runs per diagram, `arc42.yml` (zod, with line numbers), read-only detection, the chapter map, and the Site of each unit.

- **One `UnitSite` per unit**, opened in the load phase, answers what differs between Sites: where a chapter page sits, the style include, which links leave the unit and where they lead, where the System documentation is, which of its links lead back, how the style is shared, the unit's title, and the build file of the entry stylesheet (the playbook under Antora, the nearest `mkdocs.yml` up to the repository's top folder on a plain Site).
- **The style include** is the include target that names the recorded or fixed style file. For an Antora subsystem it comes from its System documentation's record, read through the Site's memoised `findSystem` before the diagrams are read.
- **Targets.** The Site also resolves an include or macro target: `partial$…` under Antora, a path relative to the page on a plain Site. One method serves the style file and `d2::` macros, and it asks whether the file exists in the version the page is read in, on disk unless told otherwise.
- `sites/index.ts` alone picks a Site, from `site.kind`. The Setup record's schema still checks which fields each Site allows.
- `sites/plain.ts` holds relative links, forge URLs and the system pointer. `sites/antora.ts` holds `xref:`s, playbooks, `antora.yml` and style partials.
- `reach.ts` holds what both Sites share on the way to a System documentation: the `system_checkout` of `arc42.local.yml`, read once per unit as unset, naming no folder, or a folder, and the shallow fetch through the `Fetcher` adapter. The plain Site looks in a unit of the run, then the checkout, then fetches. The Antora Site reads its local content sources, then from the checkout the remote ones of the repository the checkout stands in for, then fetches the others.
- `entry-stylesheet.ts` reads the stylesheet files and build files both Sites give.
- `repository.ts` runs `git` through `tinyexec`, read-only (`rev-parse --show-toplevel`, `ls-files`), once per unit, for CR-BP-07, CR-VIEW-08 and CR-VIEW-11. Without git, or outside a repository, the unit has none.
- `adrPages` reads an ADR page's id, and the plain Site a level-1 block's anchor, through `entries`.

**Rejected:**

- **One `join(unit)` call per Site** instead of one method per question. Each adapter would repeat what every Site does alike (reading a linked page, opening the System documentation, the Labels), and the two copies would drift.
- **Site-specific fields on the unit** (an Antora component name, a link's locator). Every reader would learn both Sites again. The Site answers in the load phase, and the unit carries only site-neutral data.
- **A general "chapter pieces" model** for chapters spread over several pages. Only chapter 9 has pages of its own, so one adapter would be a hypothetical seam, and `adrPages` with `chapterAt` is enough. Generalise when a second chapter gets pages. The page outline does not reopen this: it is the structure inside one page and knows no chapter.

<a id="bb-domain"></a>
#### domain

| | |
|---|---|
| Responsibility | Turns the pages of a unit into typed, located objects, one view per concept, so that no rule reads markup. |
| Code | `ts/domain/` |

It hides Not yet written (the marker, content, the subsystem up-link stub), strict-form recognition in both formats, Label matching, tombstones, stripping markup from values, and the shape of D2's statement tree.

**Readers and views.** There is one reader per concept, each `(unit) → View`, synchronous and memoised per unit: `stakeholders`, `qualityGoals`, `scenarios`, `decisions`, `buildingBlocks`, `glossary`, `diagrams`, `conventions` and the readers of the other chapters.
A `View` holds typed objects with `Location`s, already read: a field, cell or label that a rule compares carries it in the form the rule compares ([Text forms](#text-forms)), so no rule normalises a text.

- `diagrams(unit)` reads an adopted D2 file once in the run, at its first referencing page in the first unit that references it (`adopters`). It gives each D2 diagram the classes of the effective style it uses without defining them (`borrowed`) and the units whose differing styles it cannot match (`differingStyles`). A diagram offers its config keys, shapes and constraints, links, interactive keys, annotations with what each sits on, `layout: cycle` lines and connections between connections (CR-STY-10) rather than its statement tree. An edge offers its label without its technology, the parenthesised group that ends the label. That is the one stripping CR-BP-06 and CR-STY-25 name, and a parenthesised group inside the label stays. It also says whether it joins a boundary's port to a shape inside (`insideBoundary`, CR-STY-18), and a setting says whether it sits on a note (`onNote`, CR-STY-17).
- `context(unit).subject` is the context diagram's one `subject` shape with the system's name, its ports and its edges (CR-VIEW-07). `buildingBlocks(unit).boundary` gives the ports and edges of the level-1 diagram's one `boundary` shape (CR-VIEW-03, CR-VIEW-15). `ports.ts` reads both, tells each edge from the shape's side, whether it leaves or enters, and matches the ports with the interface rows (`matchPorts`) for CR-VIEW-03, 07 and 15. `isScopeShape` says a shape marks the scope (`subject`, `boundary`) rather than an Entry.
- `context(unit).interfaces` and `buildingBlocks(unit).interfaces` are the rows of the interface tables, in the present and the former form; `present` holds only those in the present form. In chapter 5 that is the level-1 table, and `interfaceLines` gives the lines of the rows of every *Interfaces* table (CR-BP-06). `interface-rows.ts` alone says which element a Partner or an Interface cell names, for the rules, the Shared elements and the Entry decoration.
- `interfaceMentions(unit)` gives every interface name an edge label states after `via`, and whether an Interface cell of the unit holds it (CR-VIEW-16).
- `decisions(unit)` reads ADRs from both layouts (chapter 9 sub-headings and ADR pages) into the same `Decision`, so no rule tells them apart. Chapter 9's content includes its ADR pages.
- `conventions(unit).occurrences` locates each avoided word in prose, one per place for the longest match, a chapter 12 casing variant matched with case (CR-STY-04).
- `entryStylesheet(unit)` joins a Subsystem documentation's own stylesheet copies with its System documentation's files (CR-STY-32).
- `systemOf(unit)` (a Subsystem documentation's reached System documentation) and `holderOf(unit)` (the unit that holds the system-wide facts, [ADR-0002](../adr/0002-quality-goals-are-system-only.md#adr-0002) and [ADR-0009](../adr/0009-setup-record-never-duplicates-owned-facts.md#adr-0009)) are the only places that read the system pointer for a lookup.

**Chapter availability.** `chapter(unit, key)` and `chapters(unit)` give each chapter-map entry's availability (`absent`, `not-yet-written`, `not-in-form`, `readable`) and whether content rules skip it.
Rules and views ask this instead of combining the conditions themselves.
A reader takes the section it reads from `readableChapter(unit, key)`, null unless `readable`.
Two kinds of reader exist on purpose:

- The readers of the View chapters (3's `viewChapters`, 5, 6, 7, 8) and the Shared element homes read through `readableChapter`. Their facts are read across chapters and units, where the reading rule's `skipsOn` does not cover the chapter.
- The readers of the chapters the v1 skills own (1.2, 1.3, 2, 4, 9, 10, 11, 12, and `context` for chapter 3) read their chapter whenever it is mapped, because a few rules decide a chapter while it is not in plugin form. The engine skips the others through `skipsOn`.

**Forms.** `forms.ts` declares each strict form once.
A table form (`TableForm`) maps a column name to its Label key and says which columns are required.
A field form (`FieldForm`) maps a field name to its Label key and gives the field syntax, `block` or `line`, and the fields CR-SET-06 recognises the form by.
They are what CR-SET-06 recognises and what each chapter's reader reads, both through one matcher: `formColumns` and `formTables` for tables, `formFields` for fields, over an Entry or a section and never a line range.
A reader gets each row as a `FormRow`, its cells by column name, with `text` as the one compared form.
The 1.4 legend and avoid tables are leading table forms too.
A table form names the Entry kind of its rows, from `entries`, and an Entry's kind never comes from a column header.
`domain` passes `ENTRY_KINDS` and the id and anchor forms of `entries` (`idOf`, `isSlug`, `adrKey`, `keyOf`) on to the rules, which import only `rules` and `domain` (CR-STY-30's block roles, CR-QG-03's two-digit id).

**Text helpers** for the readable-chat subcommands sit beside the readers ([ADR-0026](../adr/0026-skills-present-through-text-rules-and-the-cli-a-write-is-reviewed-unstaged.md#adr-0026)).
They take a text or a version of a page rather than a unit, return no View, and are not memoised:

- `pageMarkup(format, text)` with `FORMAT_NAMES` (`markup.ts`): the lines of a text that hold page markup of a format, for `markup`. It reads only `FORMATS`.
- `placeLine(at, line, { shown, entry? })` (`place.ts`): the one place line, `<Page> › <section> — <path>:<line>`, its names in the *shown* form with attribute values filled in through `attributesAt`, for `place` and the header of `changes`. It is a lookup in the decorated outline.
- `changesOf(before, after)` (`changes.ts`): the Change summary of two versions of a page, described below.

The last two take a `PageAt` (`{ unit?, name, page }`): a version of a file, the unit that holds it if any, and its page or null. It may be a version that is not on disk.

**Adding a domain concept** (a future chapter skill's chapter) is one reader in `ts/domain/` that returns a located view.
Rules and the skills' tooling build on it.

<a id="decorated-outline"></a>
##### Decorated outline

`outlineOf(at)` (`outline.ts`) decorates a page's outline from `document` in two parts.
It is built once per version of a page: the structure per page, the decoration per page, unit and name.

- **The Entry decoration** marks each section as an Entry with its Entry kind from `entries`, an id heading, or a plain section. Each Entry and id heading knows its span, each block knows the Entry that holds it, and each table row knows its Entry kind (by its anchor, else its table form, else its chapter's one kind). A row of the chapter 3 interface table takes its name, kind and anchors from the cell that names it: the Interface cell when that anchors or links an interface, else the Partner cell.
- **The reading mode** (`chapters.ts`) adds each section's chapter mode on its own side: by Entries where the chapter is in plugin form, else line by line. It reads Chapter availability, which reads the Entry decoration, because recognising an ADR page reads its title Entry. The Entry decoration reads no availability, so there is no cycle.

Nothing else recognises an Entry.
An Entry's kind and a group's tie to its goal (`groupOf`) are decided there once, so a reader neither scans `page.headings` for an anchor prefix nor derives a group again.

**Id headings.** An id heading is a heading without an Entry anchor whose title opens with an id of its chapter's kind (`RISK-02 …` in chapter 11, `ADR-07 …` or an adopted `SYS-014 …` in chapter 9).
An Entry heading and an id heading both carry the id their title opens with, so no reader matches a heading's title against an id form itself.
A reader reads an id heading as it reads an Entry, and never a heading's bare section.
It is no Entry of the Change summary or of `place`, which take only the Entries of [the model](../spec/tool-package.md#the-model).

**One span rule.** An Entry or id heading holds its own section minus the sections of its child Entries and id headings.
A heading Entry's section is its heading's outline section, and a table row Entry's section is its row.

- A non-Entry subsection belongs to the Entry around it: an ADR's sections, a block's whitebox text.
- A child Entry does not: a refined block, a runtime scenario, the scenarios of a goal's group.
- A heading Entry that holds a table holds the table but not the rows that are Entries.

Two [forms](../spec/documentation-structure.md#12-forms) are covered by what an Entry's section is, not by a second rule:

- **An ADR page.** Its title is the ADR's heading, with the fixed anchor `adr-<n>`. So the page title is an Entry where an Entry kind's anchor names it, and the ADR holds the whole page. Every other page title is none.
- **A constraint's detail block** is the second part of its constraint's Entry, written as a block without a heading. Its part is its anchored block and the field blocks right after it, up to the next block of another kind or the next heading: the bold line and its Label lines in Markdown, the one anchored field list in AsciiDoc. The decorated outline joins it to its summary row by id (CR-CON-02), so the constraint is one Entry with two parts, and its fields are the row's cells and the block's fields.

**Readers ask the outline:**

- **Entries.** A chapter reader iterates the decorated outline's Entries of its kind and asks each Entry for its fields and its paragraphs.
- **Fields.** `formFields` and `fieldsBetween` take an Entry or a section and read the outline's field blocks inside its span. No reader computes an end (`Math.min` over the next anchor or section, `sectionAt(…).end`).
- **The section around a line.** No reader, and not the engine's suppressions, looks one up by hand (`headings.findLast`). They ask `sectionAt` or a block's holder.
- **Paragraphs and rows.** `prose.ts` reads the outline's paragraph blocks and builds no paragraphs of its own. `gaps.ts` reads its field and row blocks rather than `page.tables`, `descriptionItems` and `fieldNames`.
- **Chapter 5.** Its blocks are read once, and `views` and `buildingBlocks` share that reading.

<a id="text-forms"></a>
##### Text forms

`text.ts` declares the named forms of a text once, each on top of `plainText` of `document`.
No other module composes them (no inline `textOf(plainText(…))`).

| Form | What it is | Used by |
|---|---|---|
| *shown* | what a place or the Change summary prints: links as their text, no anchors, wrappers, presentation or code marks, whitespace collapsed; over a `PageAt`, with attribute values filled in | `placeLine`, `changesOf` |
| *compared* | what rules compare: markup marks around the text stripped, whitespace collapsed | the `text` of a field, cell or `FormRow` in every View |
| *Label form* | a written field name or heading as a Label is matched | `says`, `titleSays`, the field lines of `gaps.ts` |
| *closed value* | a [closed-vocabulary value](../spec/documentation-structure.md#13-presentation) without a role wrapper, `<span>` or leading emoji | the form readers, the CR-STY value-role rules |
| *term key* | a glossary term as terms are compared: the *compared* form of its first line, without case and repeated spaces | `glossary`, a shape label in `concepts` for CR-CPT-03 |
| *unmarked* | a text as written, links kept, without the backticks, emphasis marks and spaces around it: an id, a tag or a URL as written, where reading links as their text would lose the target | `listedIds`, a Work items entry, an English fallback's word |
| *prose words* | what prose rules read of a sentence: links as their text, inline code and link targets dropped | `prose.ts` (CR-BP-06, the CR-STY prose rules) |
| *edge description* | an edge label without the parenthesised technology that ends it (a group elsewhere stays), in the *compared* form | the `diagrams` view's one edge fact (CR-BP-06, CR-STY-25), and the interface name after its last `via` (CR-VIEW-16) |
| *shared name* | the *compared* form of a name's first line, case kept | the names of Shared elements, and the labels of the subject and of ports, compared with the interface tables |

Every form ends by making each run of whitespace one space (`spaced`).
A text kept as written apart from that, such as an Open point's text, whose markup stays as written, is `spaced` alone.
CR-BP-01's help text without its parenthesised asides (every parenthesised group, anywhere) is not an edge label's technology, and `labels.ts` offers it beside the help text.

<a id="change-model"></a>
##### Change model

`changesOf(before, after)` gives the grouped model of [ADR-0027](../adr/0027-the-change-summary-is-grouped-by-entry-and-a-large-write-opens-a-review-page.md#adr-0027).
It covers Entries nested by heading, renames by shared anchor, field word segments with the changed runs cut from them, the restructure match of old units to new Entries with the units found nowhere, section text, template text and the counts.

- **The same Entries.** It compares the Entries of [the model](../spec/tool-package.md#the-model) as the decorated outline gives them: table rows and anchored headings, an ADR page's title among them, and a constraint with its detail block as one Entry. Chapter readers and the Change summary share one definition of an Entry and of its span.
- **Runs.** Each changed run is a span of each side's own words, cut in one place, so the said model takes each side's context from that side's own words.
- **Only matching and item building.** It reads both versions through their decorated outlines and has no page reader of its own, so it reads line by line exactly where the outline's reading mode says so.
- **The one cross-side rule** is its own, read from the two modes. A restructure is a section whose old side is not in form and whose new side is. A section whose new side is not in form is read line by line on both sides.
- **Diagrams.** Its changed diagrams are paired through `matchBefore` and carry their `Diagram`s before and after and their edge counts. A `d2::` macro is a diagram keyed by its line, so a page lists an adopted diagram exactly when its macro line was added or removed, and one whose file the write adds or removes is left out (`reviewedElsewhere`).
- **Values.** An added or removed Entry carries its fields beside its name as `values`, each with its field name.
- **Data only.** The model holds no words. Every place carries its side. A unit or field of a line with no prose carries facts, not text: what the line brings in (an include, an image or a block macro with its name) and its target, a code block's line count, a cell's column number where its header is empty. The said model, built in `commands`, words them.

`adoptedChangesOf(key, texts, pair)` is the summary of an adopted D2 file of the write: one diagram item at its line 1.
`sequences.ts` is internal to `changes.ts` (longest common subsequence, word segments, line map) and exported from no index.

<a id="bb-rules"></a>
#### rules

| | |
|---|---|
| Responsibility | Holds each Check rule as one short, pure function over the views of `domain`. |
| Code | `ts/rules/` |

`defineRule({ id, severity, title, owner, skipsOn, onlyWithCode, runsBeforeSetup, check })` declares a rule, and `check(context) → Finding[]` is synchronous and pure.
There is one file per rule in `ts/rules/catalogue/`, named after its id.
It hides nothing beyond the rule's own condition.

- `onlyWithCode: true`: the rule runs only with `check --code` (CR-VIEW-11).
- `runsBeforeSetup: true`: the rule also runs on a unit that waits for its Setup record (an Antora candidate, [check rules](../spec/check-rules.md), section 2), where no other rule runs (CR-SET-01).
- `owner`: a skill, `OWNER_OF_THE_PAGE`, `OWNING_SKILL` or null, as the catalogue's column says.

The owner model (`owner.ts`) is here because `Finding.owner` lives here.
It holds `SKILLS` (the hand-off chain), `Owner` (`{ skill }` or `{ user: chapter | null }`, and `Finding.owner` is `Owner | null`), `ownerOfChapter(key)` and `ownerName(owner)`.
`ownerName` is the one place an owner becomes text (`arc42-…`, `user (chapter N)`, `user`), and nothing parses that text back.

**Adding a Check rule** is one file in `ts/rules/catalogue/` and its `good*` and `bad*` folders under `tests/rules/<rule-id>/`.
When the rule needs a fact no `domain` view offers, the fact goes into the view, not into the rule.

**Rejected:**

- **Classes with inheritance for rules.** A rule is a condition, not an object with state, and `defineRule` with a pure function is the smallest interface.
- **Views that carry Chapter availability, deriving rule skips from what a rule reads.** `skipsOn` transcribes the catalogue's "skipped while … is Not yet written" line by line, so it is data the engine applies, not a gate a rule must remember. The few rules that read chapter states themselves encode a different spec sentence ("not decided while … is not in plugin form", decided while Not yet written), which a gated view would turn into state every one of the about 120 rules reading `domain` must unwrap.

<a id="bb-engine"></a>
#### engine

| | |
|---|---|
| Responsibility | Decides which rules run on which unit, who owns each finding and Open point, and which of them a run reports. |
| Code | `ts/engine/` |

It hides running the rules, rule order, chapter skips, once-per-run rules, `arc42:ignore` suppressions (CR-CHK-01, CR-CHK-02), the owner of the page and of an Open point, owner matching (`--owner user` takes every `user (chapter N)`) and sorting.

- `narrowedCheck(workspace, { code, narrowing }): NarrowedCheck` is synchronous: every unit is read and checked, then narrowed by `--unit` and `--owner` (a `Narrowing`). `code` is `check --code` and admits the `onlyWithCode` rules.
- A `NarrowedCheck` holds `inUnits` (the units named, every owner's Findings), `reported` (also narrowed by owner, and its exit code is the run's), `openPoints` (`OwnedOpenPoint`s `{ unit, point, owner }`) and `selected` (the `--owner` values once each, in hand-off order).
- `narrowedOpenPoints(workspace, narrowing)` is what `todos` lists.
- Owner exports: `OWNERS` (the chain, then `user`) with the `SkillOwner` type, `countByOwner(owners)` (counts in hand-off order), and `Owner` and `ownerName` passed on from `rules`. `report` and `commands` order and count by owner only through them.

<a id="bb-report"></a>
#### report

| | |
|---|---|
| Responsibility | Lays out the result of a check as text, as the owner text of `check --owner`, or as JSON. |
| Code | `ts/report/` |

`renderCheck(check: NarrowedCheck, { json, colour }): string` picks one of the three, the text report with its Hand-off block.
It hides grouping, colour (picocolors, off when piped) and the ready-to-paste ignore comment.
That comment is in the form of the finding's file (`commentIn` from `workspace`): a page's `Format`, or a D2 line comment in an adopted D2 file.

<a id="bb-diagrams"></a>
#### diagrams

| | |
|---|---|
| Responsibility | Decides what a diagram looks like once published, and validates, formats, compares and draws it in that form. |
| Code | `ts/diagrams/` |

It hides D2.js loading and its WASM, the style markers, the exact hash of the spec, and which block styles and macro names are diagrams of which kind.
It holds no page syntax: the page's Format reads the blocks.
Its base interface is `D2.validate`, `D2.format`, `D2.render(source, theme)`, `D2.version`, `bridgeHash(style, source)` and `extractDiagrams(page, …)` over a `Page`'s source blocks, diagram macros and comments.
`D2.validate` gives D2's errors as `problems` and its warnings as `warnings`, and only an error makes a diagram invalid.
A compiled diagram lists its **ports** apart from its shapes, and an edge at a port is one of the shape the port sits on, with the port named beside it.
A D2 diagram has a **source**, the file and lines its D2 text comes from: its own page for an inline block, the resolved file for a `d2::` macro.

**A diagram as published** is decided once, in `published.ts`:

- `styleSeen(carried, unit)` is the style text a diagram's published form sees, from what it carries (its block, its include) and the unit's style. Readers and writers both take this one decider.
- `published(diagram, unit)` is the source with the style its published form sees: an AsciiDoc block the unit's style file through its include, a Markdown fence or an adopted D2 file its own style block as written, any other none.
- Else it says why the diagram cannot be read so (`SkipReason`): other files are included, or the unit's style is not decided or its system's unread. The latter skips every AsciiDoc block that includes a `.d2` file, since it may take its style from the style file. An include-less block and an adopted file are read as published.
- Validation (`checkDiagram`), `readBack` and `diagramChange` read every diagram through it and never expand a style a diagram does not carry.

**What carries the style.** A D2 diagram's `styleCarrier` is `pasted` for a Markdown fence and an adopted D2 file, whatever its page's format, and `include` for an AsciiDoc block.

- An adopted file's style block is taken out of its body as a fence's is.
- A `# arc42:style begin` with no end marker after it opens no block. The body is the source as written, and `Diagram.unterminated` holds the begin line, so `d2` leaves the diagram alone, `tree --write` stops, CR-STY-09 reports it and CR-QS-06 decides nothing.
- `openingLines(lines)` counts an adopted file's opening comment lines (blank and `#` lines before the first other line or `# arc42:style begin`) on its lines with the block in place.
- A style's `lines` leave out its trailing blank lines, and CR-STY-09 compares a block without its own, so neither counts as a difference.

**Writing the style** is `refresh.ts`:

- `styledContent(carried, body, unit)` gives the content around a body from the unit's effective style. A fence always gets its block. An adopted file gets it after its opening comment lines when `borrowedClasses` finds a class of the style it does not define, or when it carries one. A block is kept as written while the effective style is not decided, and an include is kept. `tree` writes 10.1 and an adopted tree file through it too.
- `carriedBy(diagram)` says what a diagram carries.
- The style file's include is added to an inline AsciiDoc block that uses a class of the style file it does not define and includes no `.d2` file (`WrittenStyle.includeLine`). An include that exists is never changed.
- `refreshDiagram(d2, diagram, unit)` serves `d2`: a diagram formatted, its content rebuilt by `styledContent`, and validated as published. It first builds the content as it will be written, the block already the one written, then formats an adopted file whole and counts its opening lines on the formatted lines, so D2's lines are the file's. A problem inside the block sits at its begin marker.
- `Refreshed.problems` and `Refreshed.warnings` count in the content. A warning about the style block is left out, because it belongs to the style file. `tree --write` and CR-QS-06 count on the file as written (`openingOf`).
- `linesAs(original, lines)` writes lines back as the original text was, with its line ending and a final newline only where it had one, for every writer of a page or an adopted file.

**Identity.** `identity.ts` is the one identity of a D2 diagram, so the Change summary, `d2 preview` and `changes --open` name it alike:

- `diagramKey(diagrams, diagram)`: its id, or `<page-stem>-<n>` counted over the page's D2 diagrams as `extractDiagrams` returns them, `d2::` ones included.
- `matchBefore(after, before)`: each diagram paired with its earlier version by key, the n-th of a repeated key with the n-th.
- `sketchFiles(folder, key)`: the paths of its preview SVGs and PNG.

**Comparison.** `diagramChange(d2, after, before, unit)` is the one comparison of a D2 diagram with its before.
It reads each side with D2.js once and gives the edge counts of the Change summary (null when D2 cannot read either side) and the `preview()` that draws the change for `d2 preview` and `changes --preview` from the same reads.
So the headline and the change lines under it come from one read.
`changes` keeps one comparison per diagram item for the run (`diagramComparisons`), so `--preview` reads nothing the counts did not.

<a id="bb-q42"></a>
#### q42

| | |
|---|---|
| Responsibility | Answers which Q42 characteristic or dimension a tag names. |
| Code | `ts/q42/` |

`Q42.resolve(tag)`, `Q42.inDimension(tag)` and `Q42.all()` read the bundled characteristic list in `data/q42/`, which stays under CC BY-SA 4.0 ([CON-01](02-architecture-constraints.md#con-01)).

<a id="bb-commands"></a>
#### commands

| | |
|---|---|
| Responsibility | Wires the modules above into one function per subcommand, words what it prints, and is the only module that writes files. |
| Interfaces | [Working tree](03-context-and-scope.md#if-working-tree), [Editor view](03-context-and-scope.md#if-editor-view), [Review page](03-context-and-scope.md#if-review-page) |
| Code | `ts/commands/` |

There is one function per subcommand, each returning an exit code: `check(options, io)`, `tree(…)`, `d2(…)`, `d2 read-back`, `d2Preview(…)` (`d2 preview`), `q42(…)`, `todos(…)`, `bridgeVerify(…)`, `changes(…)`, `place(…)`, `markup(…)` and `contrast(…)`.
`contrast` needs no unit: it computes the contrast ratio of the colours it is given, with colord.
File writes happen only here: `tree --write`, `d2`, and into the workspace folder `.arc42/` `d2 preview`, `changes --preview` and `changes --open`, the Review page included.
Only `workspaceFolder(root)` creates that folder and its `.gitignore`.
What every subcommand shares (the `Io`, the two errors, opening the workspace, writing `--json`, the workspace folder) sits in the internal `io.ts`.

**Adding a subcommand** is one function in `ts/commands/`, one line in `cli`, and its cases through `run`.

<a id="sketches"></a>
##### Sketches

`sketch(change, { key, stem? }, unit, io): Promise<DiagramPreview>` in `d2-preview.ts` is the one renderer of a diagram's sketch, shared by `d2 preview` and `changes --preview` / `--open`.
`change` is the diagram's `diagramChange`, which carries its after.

- It never throws for the diagram itself but reports it `rendered: false` with the reason as a fact: the system's style unread, with why; other files included; the page in no unit; D2.js not loaded; or the rasteriser's or D2's own message.
- It gives D2's problems each with the file they are in, the page or the adopted `.d2` file.
- `changes` sketches an adopted file's own diagram as `<key>-file`, so it never overwrites its owning page's sketch.
- `d2 preview` keeps its own output lines (`previewDetails`, the lines below a diagram's header, which the chat text of `changes` prints too) and the `DiagramPreview` type, but takes each not-rendered reason's wording from `said.ts`.

<a id="said-model"></a>
##### Said model

`changes` turns the domain's model into the [said model](../spec/tool-package.md#the-said-model) in one wording module, `said.ts`, the only place a word of the Change summary is written:

- every headline, badge, place with its side, `collapsed` flag, the labels of a collapsed card's toggle, counts line and change-line count;
- the words for the facts of the model's units (`included file <target>`, `image <target>`, `<macro> <target>`, `code block (<n> lines)`, `column <n>`), and every count word through its one plural helper;
- the `No change.` and `No change. · <path>` lines;
- the diagram items with their captions and previews. A not-rendered reason is worded too, `D2 rejects it` derived from D2's problems. The previews come from `sketch` and carry the SVG texts it wrote, so no reader opens a file of `sketch/`;
- what the review view draws: the write's `totals` line, each item's head without the verb (Entry kind and name, or a title), its `note`, the place labels `line <n>` and `was line <n>`, the field names of an added or removed Entry's `values`, and each badge's tone, decided from the kind of change and never from the badge's words.

The import runs one way, `d2-preview` → `said`.
`said.ts` declares the preview it takes (`Previewed`: id, rendered, reason), which `DiagramPreview` meets, and the not-rendered reason fact (`NotRendered`) beside it.
That fact takes the skip reason of `diagrams` (`SkipReason<W>`, generic over the unit's unread fact, so `diagrams` never names a workspace type) with the workspace's `StyleUnread` as `W`.
`said.ts` also words that why once (`unreadText`: `the diagram style is not decided: …` or `the system's diagram style cannot be read: …`).
`tree`, `d2` and `d2 preview` stop with it (`assertStyleReadable` in `d2.ts`) before anything is written.
`d2 read-back` prints it on its `style:` line first (`style` in `--json`), then reports a diagram not read with it, through the same not-rendered reason.

The said model is worked out once per write.
Its items, counts and change lines come first, then the previews are filled into its diagram items where they were rendered.
So the large-write test, which reads only change lines and item kinds, never forces a second pass.
The chat text (with its cut rule) and `--json` read the said model.

<a id="review-view"></a>
##### Review view

The review view ([ADR-0028](../adr/0028-the-pane-and-the-review-page-draw-one-review-view.md#adr-0028)) is the one layout of a write that the review pane and the Review page both draw.

- `reviewView(said, { links })` in `view.ts` builds it from the said model (blocks and their order, collapse, which places link, each sketch's width on one scale) and adds no word.
- `--json` carries it as `review` beside `files`, whenever `changes` exits 0.
- Its types are declared once, in `review-view.ts`, which holds only types and imports nothing, so the review-pane mod imports them with `import type`. Its `format` literal goes up with every change to them, and a test holds the file's SHA-256 for the current format.
- An adopted D2 file of the write is reviewed as its owning page's diagram (`adopted.ts`: the first macro that names it, units in report order, macros in chapter-map order, on the new side), its summary from `adoptedChangesOf` in `domain`.

<a id="reviewers"></a>
##### Reviewers

Showing a write for review is one internal seam of `changes`, `Reviewer`, picked once per run by `reviewerFor(io)`: the *VS Code* adapter when `io.editor` is set, else the *Review page* adapter.
It offers `wantsPreviews(said)` and `show(write, view): Promise<{ page: string | null }>`.

- ***VS Code*** wants previews for every write. Its `show` writes each index copy under `.arc42/review/` and opens the diff tabs, the new files and the preview PNGs through the `editor` runner. The `--diff` argument is written only there.
- ***Review page*** owns the large-write rule, its test and its named threshold. It wants previews and shows a write only when the write is large. It then writes the page and opens it through the `browser` opener. For a smaller write it writes and opens nothing.
- The page's HTML is built from strings by one internal file that exports only what this adapter uses. It draws the review view, every card open, and adds only the means of its look, its document title and its answer line.

`changes` keeps the summary and its layout.
It renders the previews when `--preview` is given, or with `--open` when the reviewer wants them, and asks the reviewer to show the write when `--open` is given.
It prints the `Review page:` line (and `review_page` in `--json`) from the page path the reviewer returns.

<a id="bb-cli"></a>
#### cli

| | |
|---|---|
| Responsibility | The package's one external seam: parses the arguments and turns an outcome into an exit code. |
| Interfaces | [Run command](#if-run-command), [Review view](#if-review-view) |
| Code | `ts/cli/` |

`run(argv, io): Promise<number>` is the seam, and the `bin` calls it with `process`.
It hides commander parsing, `--json`, `--version`, and mapping `UsageError` and `EnvironmentError` to exit code 2.

`Io` is `{ cwd, stdout, stderr, fetcher }` and the optional adapters:

- `d2`: how D2.js loads;
- `stdin`: what `markup` reads;
- `editor`: the low-level runner of the VS Code command line. Only the *VS Code* reviewer gives it arguments;
- `browser`: the low-level opener of one file in the user's browser. Only the *Review page* reviewer calls it;
- `raster`: how an SVG becomes a PNG.

The [reviewers](#reviewers) of `commands` sit on top of `editor` and `browser` and are not part of `Io`.
The `bin` passes the process and git, `vsCodeEditor(process.env)` (an editor only inside VS Code: `TERM_PROGRAM=vscode` and `code` on `PATH`), and a browser built from the environment in the opener order of the [tool-package spec](../spec/tool-package.md#the-change-summary), absent when none is found.
