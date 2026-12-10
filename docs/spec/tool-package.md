# Tool package

The contract of the `arc42-companion` tool package and CLI: every step a script decides runs here (ADR 0012, ADR 0015). Skills carry only instructions and reference material.

## Package

- **Name:** `arc42-companion` (npm package and CLI entry point).
- **Stack:** strict TypeScript on Node 24 or later, developed with pnpm (ADR 0015). Readers: Asciidoctor.js plus a raw-line scan for comments, anchor lines and `xref:`; remark (mdast with GFM); `yaml`; zod for the Setup record; D2.js for everything D2. Module and test layout are left to the build.
- **Version:** exactly the plugin's version, released from this repository in lockstep ([packaging-and-releases.md](packaging-and-releases.md)).
- **Closed-vocabulary fields** (ADR 0025). Every reader of a closed-vocabulary value (ADR *Status*; scenario *Kind*, *State*, *Headline*; risk item *Kind*, *Priority*, *Status*; the status word after a chapter 4 ADR link) reads it through one field normaliser. The normaliser strips AsciiDoc inline role wrappers (`[.a.b]#text#`, `##text##`) to their text, strips `<span …>` and `</span>` tags, and drops one leading emoji (an Extended_Pictographic cluster with its variation selector and ZWJ sequence) or one leading `:shortcode:`. It never removes a word, so a value outside the vocabulary still fails its rule. CR-STY-28 compares the role with the normalised value.
- **Anchor scan.** `[[id]]`, `[#id]`, `[#id.role…]` and `[<style>#id…]` (`[horizontal#con-01.…]`) define the anchor `id`. A block-attribute line that defines no anchor (`[.arc42-fieldline]`, `[horizontal.arc42-fields]`, any `[…]` line) between an anchor line and its heading is transparent: the anchor still belongs to the heading, as in Asciidoctor. Inline anchors in a heading's title (`== [[old-id]]Title`) belong to the heading too, after its block anchor, and are not part of its text. Of several block anchors above one heading, Asciidoctor renders only the last; the scan still reads them all as the heading's anchors, and CR-LNK-11 reports the extra ones.
- **Markdown front matter.** YAML between `---` lines, or TOML between `+++` lines, at the very start of a Markdown page is front matter: it is neither a heading nor content ([check-rules.md](check-rules.md#5-not-yet-written-and-adopted-chapters)), nothing reads its keys, and the lines after it keep their source line numbers. A `---` later in the page is still a thematic break.
- **ADR pages.** With `adr_pages`, the unit's pages include the ADR folder's pages, also when it sits outside the unit folder; ADR pages and their ids are read as [documentation-structure.md](documentation-structure.md#adr-pages) defines, and every rule that reads ADRs reads them as it reads chapter 9 sub-headings.
- **Bundled data** the rules read: the Labels and help text (`shared/arc42-cc-by-sa/<lang>/`, `shared/companion/help-1.4.md`), the Q42 characteristic list, the deprecated and TALA-only D2 keywords of the target version, and the English pattern lists (meta-sentences, generic edge labels, stop words), and the Source Sans 3 font (OFL) that `d2 preview` rasterises with. Thresholds and lists of heuristic rules are named constants ([check-rules.md](check-rules.md#3-severities-exit-code-report)).
- **Repository reads.** `check` lists the files git tracks in a unit's repository (CR-BP-07, CR-VIEW-08; with `--code`, CR-VIEW-11) and reads the build files of CR-STY-31. The repository is the one `git rev-parse --show-toplevel` names for the unit folder; outside a git repository, or without git, the rules that read it decide nothing. It never writes to the repository, with one exception: `d2 preview`, `changes --open` and `changes --preview` write into the workspace folder `.arc42/`, which sits at the repository root, or, outside a git repository, in the working directory the command runs from. The folder holds its own `.gitignore` with the single line `*`, written with the folder, so nothing in it is ever committed and no team file changes. A skill that creates the folder for its proposed copies (`.arc42/proposed/`) writes the same `.gitignore` first.
- **One implementation per rule.** The check, the tree builder, the D2 helper and the Harbor structural graders share the same parsers and models. Graders call the CLI with `--json` and filter the findings to the rules a skill owns; the chat grader calls `place` and `markup` rather than parsing pages itself. Skills never call `--json` (ADR 0026).
- **Setup record schema.** The JSON Schema of `arc42.yml` is generated from its zod schema and shipped for editor validation at `schema/arc42.schema.json` in the package. CI fails when the committed file differs from the zod schema.
- **Test seam.** The CLI is the only test seam of the package: every Check rule, render and validation is tested through its subcommands against good and bad documents. The spec names no seam below the CLI.

## Subcommands

| Subcommand | Does | Contract |
|---|---|---|
| `check [--offline] [--code] [--unit <folder>]… [--owner <skill>]…` | runs every Check rule over every unit under the working directory | read-only; `--offline` skips fetching other units; `--code` also runs the code-drift rule CR-VIEW-11, which lists top-level folders that no chapter 5 *Code* path covers (code drift is checked on demand only); reads D2 with the embedded D2.js. `--unit` (a unit folder relative to the working directory, as the report writes it) and `--owner` (a skill name, or `user`) narrow what is **reported**, never what is read: every unit is still loaded, because cross-unit rules need them. Different flags combine with AND, a repeated flag with OR. The exit code is computed over the reported findings. No other filter exists (no file, rule or severity filter): the owner is the list. Rules, report and the Hand-off block in [check-rules.md](check-rules.md#3-severities-exit-code-report) |
| `todos [--unit <folder>]… [--owner <skill>]…` | lists the Open points of every unit under the working directory | read-only; fetches nothing. `--unit` and `--owner` narrow the list as for `check`; an Open point's owner is the owner of its chapter (one with an empty chapter belongs to `user`). An Open point is an `arc42:todo` marker with its visible line, or a field whose form allows `open` and holds it: a 1.2 Headline measure or Floor `open`, a scenario State `open: …` ([documentation-structure.md](documentation-structure.md#open-point)). A risk item's Status `open` is a lifecycle value, not an Open point. Markers are read in every chapter; chapters that are Not yet written or not in plugin form are not read for fields. An Open point's chapter is the innermost chapter-map section holding it (`1.2`, not `1`); a marker outside every mapped section has an empty chapter and is listed after the unit's other Open points. Its line is the marker's line (the field's line for a field); its visible line and its text are read as the structure spec's "Where an Open point sits" and "Text without markup" say: an inline marker's own line; for a marker on its own line, the first line of its field, row, item or paragraph carrying the `open-point.lead` Label, else the first non-blank line after it; the text after the Label and its colon, without markup that wraps the Label or the whole line. A Headline measure or Floor is open when the whole cell, or its value after the last `: `, is `open`. Order: unit, chapter-map order (markers outside every mapped section last), line. Text output: one tab-separated line per Open point: `file:line` (relative to the working directory), chapter key, `marker` or `field`, the text. `--json`: an object whose `open_points` holds one object per Open point with `unit`, `file` (relative to the unit folder, as in `check --json`), `line`, `chapter`, `section` (the heading text), `kind` (`marker` or `field`), `text`; an object, as every other subcommand writes, so it can grow without a breaking change. With no unit under the working directory it exits 2. Exit 0 whether or not Open points exist. CR-BP-09 counts the same list |
| `tree <unit-folder> [--write]` | builds the chapter 10 quality tree of a unit as D2 | prints the D2 by default; `--write` replaces the 10.1 block between its "Generated by arc42-companion tree" comment and the block's end, or adds the comment and the block after the 10.1 heading when there is none (Markdown: a `d2` fence with the unit's style pasted between its markers; AsciiDoc: `[d2,quality-tree]` including the style file, through `partial$` under Antora). An existing AsciiDoc block keeps its include. `--write` keeps the subsystem nodes written into 10.1 and leaves a Diagram bridge's SVG and hash alone. 10.1 is found through the chapter map, else by its anchor, else by its title in chapter 10. A Subsystem documentation, a unit with no chapter 10, and `--write` on a unit with no 10.1 section are usage errors. Skills use `--write`; CR-QS-06 compares 10.1 with the printed form. Shape in [skill-arc42-quality-scenarios.md](skill-arc42-quality-scenarios.md#5-chapter-10-form) |
| `d2 <page> [--id <diagram-id>]` | after a skill writes a diagram, in place: refresh the Markdown style block, `d2 fmt`, `d2 validate`, and with the Diagram bridge on, render the SVG and update the hash marker | all diagrams of the page, or one with `--id`; uses the embedded D2.js; reads a subsystem's system style without fetching. The bridge part touches only a diagram that already sits between `arc42:d2` markers (the skill writes the wrapper): it writes `diagrams/<id>.svg` for the marker's `id=` and the hash, adding `src=` when it is missing. A marker id that is not a file name is a usage error and nothing is written; a diagram D2 rejects gets no SVG and keeps its hash |
| `d2 read-back <page> [--id <diagram-id>]` | reads diagrams back as text, from the compiled graph, for the Structure round and the drawing loop | read-only; all diagrams of the page, or one with `--id`; uses the embedded D2.js with the style expanded. Per diagram: a header `<page>:<line>  <id>`, or `diagram <n>` (its position among the page's D2 diagrams, from 1) when it has no id; one line of counts (shapes, containers included, edges, containers); then one line per edge in source order, `<from label> [<from key>] → <to label> [<to key>]: <edge label>`, with `—` for an undirected and `↔` for a two-way edge and `(no label)` for an empty label, then one line per shape without an edge, containers included. An edge written backwards (`b <- a`) is printed in its direction (`a → b`). The lifelines of a sequence diagram are not edges. A label is its first line; a key is its full path (`shop.payment`). `--json`: `{ page, d2, diagrams: [ { id, position, line, kind, … } ], exit_code }`, where `kind` is `read` (with `counts`, `edges`, `unconnected`), `rejected` (with D2's `problems`) or `skipped` (with its `reason`). A diagram D2 rejects is reported with D2's message and the others are still read. A diagram that includes a file other than the style file, or whose style cannot be read, is reported "not read" with the reason, and does not change the exit code |
| `d2 preview <page> [--id <diagram-id>] [--before <file>]` | renders the before and after of a changed diagram for the Write review and for the agent to look at (ADR 0026) | writes only into `.arc42/sketch/` (the workspace folder, see *Repository reads*), never into the page. "Before" is the diagram in the git index (with `--before <file>`, in that file; with neither, there is no before), "after" is the page as it is. Renders both with the embedded D2.js and the unit's style, the layout engine as the page names it, into `<id>.before.svg`, `<id>.after.svg` and `<id>.after.png` (a diagram without an id uses `<page-stem>-<n>`). The after SVG marks the change as an overlay on top of each edge's and shape's own class, so a `key` edge keeps its style: added edges and shapes outlined, removed ones drawn as a dashed grey ghost. The PNG is rasterised from the after SVG with resvg-wasm at a fixed width, with the bundled Source Sans 3 font passed in (D2's embedded WOFF2 fonts cannot be read by resvg). Prints, per diagram: a header `<page>:<line>  <id>`, the PNG's path, then one line per changed edge or shape, `+ A → B: label`, `- A → B: label`, `~ A → B: old label → new label`. When rasterising fails, it prints the change lines and `preview: not rendered (<reason>)` and exits 0; a diagram D2 rejects exits 1. `--json`: `{ page, diagrams: [ { id, line, png, svg_before, svg_after, changes, rendered, reason } ], exit_code }`; `reason` (why it was not rendered, such as the rasteriser's error or `it includes other files`) is present only with `rendered: false`, and a diagram D2 rejects carries `problems` (`[ { line, message } ]`) instead |
| `changes <file>… [--proposed <copy>]… [--open] [--preview]` | prints the Change summary of one write, which may span several files, grouped by Entry (ADR 0026, ADR 0027) | read-only, except `--open` and `--preview`, which write only into the workspace folder. Outside a git repository, a file without its `--proposed` copy exits 2. Contract in [The Change summary](#the-change-summary) |
| `place <file>:<line> [--new]` | prints the place of one line, for a stage's place line and a source (ADR 0026) | read-only. `--new` marks the place of an Entry not written yet, given as the line it will be written after (or, for a new page, the index or navigation line that will link it): the `new` Label follows the section, `Architecture Decisions › ADR index › new — docs/adr/index.adoc:14`. Prints `<Page> › <section> — <path>:<line>`: the page's title, then the innermost heading holding the line and, inside an Entry, the Entry's name (`Deployment View › Microcontroller` for a node table row, `Building Block View › Level 1 › RoverControl`), each as its text without markup; `<path>` relative to the working directory. An Entry here is a body row of a table with a header row, named by its first cell, or a heading with an explicit anchor none of whose anchors starts with `section-`, named by its text. A line before the first heading prints the page title alone. A line past the end of the file exits 2 |
| `markup --format asciidoc\|markdown` | decides whether a text holds page markup (AC-CHAT-01) | reads the text on stdin; exits 1 and prints each offending line with its markup when it holds page markup of the format, else exits 0 silently. AsciiDoc: `xref:`, `<<…>>`, `[[…]]`, `link:`, `{attribute}` references, a block-attribute line, a table delimiter `\|===`. Markdown: heading attributes `{#id}`, `<a id=…>`, reference-link definitions. A table row is not markup by itself (chat renders GFM tables), only through the markup it holds. Inline code spans are not markup. The patterns live in the Format adapters, where the readers already keep them; graders and tests use it, skills never run it |
| `q42 [--dimension <tag>] [--resolve <tag>]` | lists the Q42 characteristics, filters them by dimension, or resolves a synonym to its canonical tag | read-only; output from the package's bundled characteristic list (CC BY-SA data, see [packaging-and-releases.md](packaging-and-releases.md#4-licences-and-attribution)); CR-QG-08 uses the same list. Text output is tab-separated. A `--dimension` that is not one of the nine dimensions, or `--resolve` together with `--dimension`, is a usage error; an unknown `--resolve` tag exits 1 |
| `bridge verify` | recomputes every bridge hash, checks every bridge SVG exists, and finds orphan SVGs | read-only; run by the Diagram bridge CI workflow. Verifies only units with `diagram_bridge: true`, offline and without D2.js; checks that an SVG exists, never its content, so a D2 version bump makes no SVG stale (ADR 0007). No unit found is a usage error |

**Every subcommand:**

| Exit code | Means |
|---|---|
| `0` | success |
| `1` | the document fails: an unsuppressed error among the reported findings (`check`), a validation failure (`d2`), a diagram D2 rejects (`d2 read-back`, `d2 preview`), page markup in the text (`markup`), a stale hash or missing SVG (`bridge verify`), an unknown tag (`q42 --resolve`) |
| `2` | usage or environment error: bad arguments, no unit found, D2.js could not load (`d2`, `d2 read-back`, `d2 preview`), `changes` outside a git repository without `--proposed`, a line past the end of the file (`place`) |

Global flags: `--version`, and `--json` on every subcommand for machine output (graders, CI).

Removing a subcommand or changing the meaning of an exit code is a breaking change (ADR 0014).

## The Change summary

`changes <file>… [--proposed <copy>]… [--open] [--preview]` prints what one write changed, grouped by Entry (ADR 0026, ADR 0027). The package works out one model. The text output, `--json`, the review pane ([packaging-and-releases.md](packaging-and-releases.md#1-repository-layout)) and the Review page all render that same model. A renderer decides only presentation: layout, collapse and badges. It never decides what changed, so the views cannot disagree.

### Sides

- **One block per file**, in the order given.
- **What is compared:** each file in the git index with the working tree. A file not in the index counts as everything added; a deleted file as everything removed.
- **With `--proposed`**, given once per file in the same order: each file as it is (or nothing, for a new file) with its proposed copy.
- **How it reads:** both sides with the unit's Format adapter.
- **Outside a git repository**, a file without its `--proposed` copy exits 2.

### The model

- **Entry.** What `place` names as one (see `place` above):
  - a body row of a table with a header row, named by its first cell;
  - or a heading with an explicit anchor none of whose anchors starts with `section-`, named by its text.

  Its kind (`Glossary term`, `Quality goal`, `Quality scenario`, `Decision`, `Building block`, …) comes from the form or chapter that holds it.
- **One Entry on both sides** when the old and the new share an anchor, fixed or alias. Kinds of change:
  - **changed:** a field differs;
  - **renamed:** the new Entry's id differs from the old one's, which it keeps as an alias (the structure spec makes every rename do that);
  - **moved:** its parent section differs;
  - **added** or **removed:** no shared anchor.

  An Entry is one item with one kind, the first that holds: renamed, then moved, then changed. A renamed Entry that also moved says so, and a renamed or moved Entry lists its changed fields as a changed one does, so no change is hidden behind its kind. The counts count each Entry once, by its kind.

  A rename needs a shared anchor. The same text under a new id with no shared anchor is a removal plus an addition, never guessed from similar text.
- **Fields.** A table Entry's fields are its cells by column name; a heading Entry's fields are the fields of its form. A changed field is split into **word segments**, each `same`, `add` or `del`, by the longest common subsequence over its words. Words are separated by whitespace and compared without markup.
- **Nesting** follows the headings of the page:
  - **Heading inside an Entry.** An Entry whose heading sits inside another Entry's heading is that Entry's child.
  - **Group headings.** An Entry inside a group heading tied to an Entry is that Entry's child. The group `scenarios-qg-nn` in 10.2 belongs to goal `qg-nn`.
  - **Table rows.** A table row Entry is the child of the heading Entry that holds the table.
  - **Deeper levels** keep their nesting (chapter 5's refined blocks).
  - **Removed Entries** are placed by the old side's nesting.
- **Sections.** A heading that is not an Entry can be:
  - **added** or **removed**;
  - **moved**: the same anchor under a different parent section, or in a different place among its sibling sections.
- **Section text.** Prose and table rows of a section that belong to no Entry. It is compared line by line: one unit per paragraph or table row, as its text without markup (a row as its cells joined by ` | `).
- **Template text.** Old-side text inside a help block (the region the Format reads as help). When removed, it is counted, never listed.
- **Diagrams.** Per file, paired with their earlier version by key as `d2 preview` pairs them. A diagram is not an Entry.
- **Chapters not in plugin form** ([documentation-structure.md](documentation-structure.md)):
  - **Both sides in plugin form:** Entries as above.
  - **A restructure** (ADR 0017): the old side is not in plugin form and the new side is.
    - **How each side is read.** The new side is read by Entries. The old side is read line by line, as units: a paragraph, or a table row's cells one by one. A cell or paragraph that holds only an id token is no unit.
    - **Matching.** Words are compared without markup, Labels, id tokens and whitespace, and only as whole words.
      - **A long unit** (4 words or more) is matched to a new Entry whose text holds all of its words, unchanged and in order. When several Entries hold it, the first in page order takes it.
      - **A short unit** (fewer than 4 words, such as a priority cell `High`) is matched only to the Entry that took a long unit of the same old row or paragraph, and only when it equals one of that Entry's whole field values. Otherwise it is found nowhere.
    - **Restructured.** A new Entry with a matched long unit is **restructured**, `from` the old line of its first matched long unit. Its `was` is the id token that opens that unit's paragraph or row (the paragraph's first word, or the row's first cell), when there is one. Its text found nowhere on the old side becomes `add` segments.
    - **Added.** A new Entry with no matched long unit is added.
    - **Removed or reworded.** Old text found nowhere is **removed or reworded**. Template text is the one exception. In a restructure, any inexact match is a wording change and must be shown, so there is no threshold.
  - **New side not in plugin form** (whether or not the old side is): both sides are read line by line under their section headings, as section text. There are no Entry lines and no moves.

### Text output

Each file block has:
1. a header `<Page> › <section> — <path>:<line>`, the first changed place, as `place` prints it;
2. the counts line;
3. one item per Entry, section, section text and diagram, in the new side's page order, as a GFM list with each child indented two spaces under its parent;
4. a closing **Removed or reworded** block, when there is any.

A file with no change prints `No change. · <path>` in place of its block, and a write with no change at all prints only `No change.`. The output ends with a `Review page: <path>` line when `--open` wrote a page.

- **Counts line.** One count per kind, in this order:
  - Entries: `added`, `changed`, `renamed`, `moved`, `removed`, `restructured`, `reworded` (reworded counts the old units found nowhere);
  - then `sections added`, `sections removed`, `sections moved`, `diagrams changed` (in the singular for one);
  - then `section text changed`, without a number.

  The counts are joined by ` · `, cover child Entries too, and leave out every zero: `6 added · 4 restructured · 1 reworded · section text changed`.
- **Items.** An item on the new side ends in ` · <path>:<line>`. A place on the old side is printed `:<line>` and is never a link, because that line exists only in the old version.
  - `Added: <Entry kind> <name>: <text>`. The text is the Entry's fields after its name, joined with ` · `. An Entry with no field after its name prints no `: <text>`.
  - `Removed: <Entry kind> <name> · :<old line>`.
  - `Changed: <Entry kind> <name>`. One child per changed run of words, `<field>: … <old run> → <new run> …`, where each run carries up to three words of context on each side and ends in `…` where text is skipped.
  - `Renamed: <Entry kind> <name> (was <old id>)`, followed by ` from <section> to <section>` when it also moved.
  - `Moved: <Entry kind> <name> from <section> to <section>`.
  - A renamed or moved Entry whose fields changed too carries the same field children as `Changed:`.
  - `Restructured: <Entry kind> <name> from :<old line> (was <old id>)`. The `(was …)` part is left out when the old unit had no id token. Text found nowhere on the old side gets one child per run, `<field>: added … <run> …`.
  - `Added: section <title>`, `Removed: section <title> (<n> lines) · :<old line>`, `Moved: section <title> from <section> to <section>`.
  - `Section text: <section title>`, with one child per unit: `Changed: <old> → <new> · <path>:<line>`, `Added: <text> · <path>:<line>`, `Removed: <text> · :<old line>`, and one `Removed: template text (<n> paragraphs) · :<old line>` for its template text (`paragraph` for one; the line of its first paragraph).
  - `Diagram <key>: <n> edges added, <m> removed`, with the details from `d2 preview`.
- **Removed or reworded.** A line `Removed or reworded`, then one item per old unit found nowhere, `<text> · :<old line>`, opened by `<old id>: ` when its paragraph or row opens with an id token. Never collapsed or left out.
- **Cut rule.** One rule for every text in an item: an Entry's text, a changed run, a section-text unit, a removed or reworded unit. A text longer than 100 characters is cut after the last whole word that ends at or before character 100, followed by `… (<n> words more)`. Names, ids, Entry kinds, section titles and places are never cut. `--json`, the review pane and the Review page carry every text in full.
- **No markup.** Names and values are printed as their text, never as markup (`markup` passes on every line).
- **Language.** The Entry kinds and the fixed words are English in every unit language in v1, not Labels. The fixed words are `Added:`, `Removed:`, `Changed:`, `Renamed:`, `Moved:`, `Restructured:`, `Section text:`, `Removed or reworded`, `from`, `to`, `was`, `section`, `template text`, `paragraph`, `paragraphs`, `added`, `Diagram`, `edges added`, `words more`, the counts' words, `No change.` and `Review page:`. Names, values and the place header come from the page in its own language, and `place` keeps its `new` Label.

Example: the restructure of chapter 10 from the feedback that led to ADR 0027. The template paragraph is removed, five goals are added, four table rows reappear unchanged as scenarios, and QS-04's text changed. The paths are shortened here to `qr.adoc`; the output prints them in full.

```text
Quality Requirements › Quality Requirements — qr.adoc:4
6 added · 4 restructured · 1 reworded · section text changed
- Section text: Quality Requirements · qr.adoc:4
  - Added: This chapter makes the quality goals of chapter 1.2 measurable. Every scenario belongs to exactly… (48 words more) · qr.adoc:4
  - Added: Scenario states: open (waits on a named decision), proposed (number not yet agreed), agreed… (43 words more) · qr.adoc:8
  - Removed: template text (1 paragraph) · :31
- Added: Quality goal QG-01 Safe error handling · qr.adoc:32
  - Restructured: Quality scenario QS-02 from :39 (was QS02) · qr.adoc:37
- Added: Quality goal QG-02 Quick error resolution · qr.adoc:45
  - Restructured: Quality scenario QS-03 from :44 (was QR03) · qr.adoc:50
  - Added: Quality scenario QS-04: The running system shall be resettable to a previous ready to use state at any time, e.g. during an… (11 words more) · qr.adoc:58
- Added: Quality goal QG-03 Intuitive operation without training · qr.adoc:66
  - Restructured: Quality scenario QS-05 from :49 (was QU05) · qr.adoc:71
- Added: Quality goal QG-04 Clear separation of components · qr.adoc:79
- Added: Quality goal QG-05 Simple installation on target hardware and development hardware · qr.adoc:84
  - Restructured: Quality scenario QS-01 from :36 (was QI01) · qr.adoc:89
Removed or reworded
- QR04: The running system shall be resettable to a ready to use state at any time · :47
```

### `--json`

The text's model, with every text in full and in snake_case like every other subcommand:

```text
{ files: [ { file, header,
             counts: { added, changed, renamed, moved, removed, restructured, reworded,
                       sections_added, sections_removed, sections_moved, diagrams_changed,
                       section_text_changed },
             items: [ Item ],
             reworded: [ { text, line } ],
             diagrams: [ { id, line, png, svg_before, svg_after, changes, rendered } ] } ],
  summary, review_page, exit_code }

Item = { kind, line, children: [ Item ] } and, by kind:
  added | removed | changed | renamed | moved | restructured:
      entry_kind, name, text?, was?, from?, from_section?, to_section?,
      fields: [ { field, line, segments: [ { op: "same" | "add" | "del", text } ] } ]
  section_added | section_removed | section_moved:  title, lines?, from_section?, to_section?
  section_text:  title, units: [ { kind: "changed" | "added" | "removed" | "template", text?, old?, new?, line, paragraphs? } ]
  diagram:  key, edges_added, edges_removed
```

- A count of zero is `0`; `section_text_changed` is a boolean.
- `line` is the line on the side the item lives on: the old side for removed items, `from`, and `reworded`.
- `diagrams` is present only with `--preview`, or with `--open` when it wrote a Review page. Its entries are named and filled as in `d2 preview --json`: `changes` are its change lines, and `reason` or `problems` appear as there.
- `review_page` is present only when `--open` wrote one.
- `summary` is the text output exactly as printed without `--json`, so the chat, the review pane and the Review page show the same Change summary.

### `--preview` and `--open`

- **`--preview`** renders the before and after of every changed D2 diagram of every file exactly as `d2 preview` does: same files, names and overlay in `.arc42/sketch/`. Before is the diagram in the git index, or with `--proposed` the file itself; after is the working tree, or the copy. One call gives the whole write, and the text output is unchanged.
  - **A diagram that cannot be rendered** (rasterising failed, D2 rejects it, D2.js could not load, or its page is in no unit, with `reason` `the page is in no unit`) is reported with `rendered: false` and its change lines. It never changes the exit code of `changes`.
- **`--open`** decides what to open by host:
  - **Inside VS Code** (`TERM_PROGRAM=vscode` and `code` on `PATH`), for every write:
    - it writes the index version of each file to `.arc42/review/<path>` and runs `code --diff` on it and the file (a new file opens on its own);
    - it runs `code` on each preview PNG of the file's changed diagrams, rendering them itself as `--preview` does, so no earlier `d2 preview` run is needed.
    - It writes no Review page.
  - **Anywhere else, for a large write**, it renders the changed diagrams as `--preview` does, writes the **Review page** and opens it with the `browser` adapter.
    - A write is large when at least one of these holds, over all files of the write: a diagram changed; a section was added, removed or moved; or the text output has 10 or more change lines. A change line is any line except a file header, a counts line, a `No change. · <path>` line, `No change.` and the `Removed or reworded` line. The count is taken before the `Review page:` line is added.
    - The threshold is a named constant. Nothing configures it.
    - The output's last line is `Review page: <path>`, relative to the working directory, printed also when no browser could be opened.
  - **Anywhere else, for a smaller write**, it writes nothing, opens nothing and adds no line.
  - With `--proposed` (the workspace fallback), the VS Code diff view compares each file with its copy (a new file's copy opens on its own), and the Review page is built from the copies.
- **The `browser` adapter** opens one file in the user's browser without waiting for it. The bin builds it from the environment and tries, in order:
  1. the command in `$BROWSER` (VS Code Remote sets it to a helper that opens on the user's machine);
  2. `open` on macOS;
  3. `cmd /c start "" "<path>"` on Windows (the empty first argument is the window title, so a quoted path is opened, not taken as the title);
  4. `explorer.exe` with the Windows path on WSL;
  5. `xdg-open`.

  With none of them (a bare SSH session, a container), or when the opener fails, nothing opens. The path line is still printed, and the exit code is unchanged.

### The Review page

- **File.** One file, `.arc42/review/<write-id>.html` in the workspace folder (see *Repository reads*).
  - `<write-id>` is the first 12 hex digits of the SHA-256 over every file of the write, in order: its path, then both sides' contents.
  - The same write always gives the same page, and nothing reads the clock.
  - The index copies that `--open` writes in VS Code live beside it as `.arc42/review/<path>`. Nothing deletes old pages.
- **Self-contained:**
  - inline CSS;
  - inline script only for the collapse toggles;
  - each changed diagram's after and before SVG inlined from `.arc42/sketch/`, with its change lines beneath.
  - No external URL, no form and no button that answers.
  - Every text from a page is HTML-escaped.
  - The builder writes no HTML comment.
- **Content, top to bottom:**
  1. a header that names the write (its pages and their first places) and says "Answer yes or no in the chat.";
  2. per file: the place header and the counts line;
  3. one card per Entry, with its child Entries as cards inside it. Each card carries its kind of change as a badge (`was <old id>` for a rename or restructure), its place once, and its changed fields with `add` and `del` segments highlighted;
  4. section-text cards and the **Removed or reworded** block, which is never collapsed;
  5. the diagrams.
- **Collapsed at first:** removed Entries, removed and template text, and the diagrams. A button opens each one.
- **Never cut:** the page applies no cut rule.

## Run command

Written once, in `shared/companion/`, which the build step copies into every skill's `references/companion/`.

`npx --yes arc42-companion@X.Y.Z <subcommand>`

`X.Y.Z` is the plugin's own version, written into the pin by the release process. Nothing is published while the repository is private; development and pre-tests run the working tree (evaluation.md section 8). The CI check job `arc42-setup` writes into a team's pipeline ([skill-arc42-setup.md](skill-arc42-setup.md#2-modes), CI check job) takes `X.Y.Z` from this pin when it writes the job, so CI and the skills run the same version; its templates hold no version of their own.

**Fallback order:** `npx`, then `pnpm dlx`, then an `arc42-companion` on `PATH` whose `--version` equals the pinned version. All need Node 24 or later.

**Without any of these:**
- a writing skill still writes its content, says which steps were not validated, and gives one install line (`npm install --global arc42-companion@X.Y.Z`); Q42 tags are proposed from the nine dimensions only, and the skill says characteristics were not checked;
- `arc42-check` stops entirely and reports that the check did not run.

## Pins

| Pin | Where | Moves |
|---|---|---|
| package version in the run command | shared reference | every release, by the release process |
| target D2 version (currently 0.10.1) | the D2.js version pinned in the package, which embeds it; named in the shared reference | by a plugin release, 1.0 included (ADR 0008, ADR 0015) |

The D2 version is never recorded in a Setup record.
