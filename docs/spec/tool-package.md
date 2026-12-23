# Tool package

The contract of the `arc42-companion` tool package and CLI: every step a script decides runs here (ADR 0012, ADR 0015). Skills carry only instructions and reference material.

## Package

- **Name:** `arc42-companion` (npm package and CLI entry point).
- **Stack:** strict TypeScript on Node 24 or later, developed with pnpm (ADR 0015). Readers: Asciidoctor.js plus a raw-line scan for comments, anchor lines and `xref:`; Sätteri for Markdown (mdast with GFM); `yaml`; zod for the Setup record; D2.js for everything D2. Module and test layout are left to the build.
- **Version:** exactly the plugin's version, released from this repository in lockstep ([packaging-and-releases.md](packaging-and-releases.md)).
- **Closed-vocabulary fields** (ADR 0025). Every reader of a closed-vocabulary value (ADR *Status*; scenario *Kind*, *State*, *Headline*; risk item *Kind*, *Priority*, *Status*; the status word after a chapter 4 ADR link) reads it through one field normaliser. The normaliser strips AsciiDoc inline role wrappers (`[.a.b]#text#`, `##text##`) to their text, strips `<span …>` and `</span>` tags, and drops one leading emoji (an Extended_Pictographic cluster with its variation selector and ZWJ sequence) or one leading `:shortcode:`. It never removes a word, so a value outside the vocabulary still fails its rule. CR-STY-28 compares the role with the normalised value.
- **Anchor scan.** `[[id]]`, `[#id]`, `[#id.role…]` and `[<style>#id…]` (`[horizontal#con-01.…]`) define the anchor `id`. A block-attribute line that defines no anchor (`[.arc42-fieldline]`, `[horizontal.arc42-fields]`, any `[…]` line) between an anchor line and its heading is transparent: the anchor still belongs to the heading, as in Asciidoctor. Inline anchors in a heading's title (`== [[old-id]]Title`) belong to the heading too, after its block anchor, and are not part of its text. Of several block anchors above one heading, Asciidoctor renders only the last; the scan still reads them all as the heading's anchors, and CR-LNK-11 reports the extra ones.
- **Markdown front matter.** YAML between `---` lines, or TOML between `+++` lines, at the very start of a Markdown page is front matter: it is neither a heading nor content ([check-rules.md](check-rules.md#5-not-yet-written-and-adopted-chapters)), nothing reads its keys, and the lines after it keep their source line numbers. A `---` later in the page is still a thematic break.
- **ADR pages.** With `adr_pages`, the unit's pages include the ADR folder's pages, also when it sits outside the unit folder; ADR pages and their ids are read as [documentation-structure.md](documentation-structure.md#adr-pages) defines, and every rule that reads ADRs reads them as it reads chapter 9 sub-headings.
- **Bundled data** the rules read: the Labels and help text (`shared/arc42-cc-by-sa/<lang>/`, `shared/companion/help-1.4.md`), the Q42 characteristic list, the deprecated and TALA-only D2 keywords of the target version, and the English pattern lists (meta-sentences, generic edge labels, stop words), and the Source Sans 3 font (OFL), regular and bold, that `d2 preview` rasterises with. Thresholds and lists of heuristic rules are named constants ([check-rules.md](check-rules.md#3-severities-exit-code-report)).
- **Repository reads.** `check` lists the files git tracks in a unit's repository (CR-BP-07, CR-VIEW-08; with `--code`, CR-VIEW-11) and reads the build files of CR-STY-31. The repository is the one `git rev-parse --show-toplevel` names for the unit folder; outside a git repository, or without git, the rules that read it decide nothing. It never writes to the repository, with one exception: `d2 preview`, `changes --open` and `changes --preview` write into the workspace folder `.arc42/`, which sits at the repository root, or, outside a git repository, in the working directory the command runs from. The folder holds its own `.gitignore` with the single line `*`, written with the folder, so nothing in it is ever committed and no team file changes. A skill that creates the folder for its proposed copies (`.arc42/proposed/`) writes the same `.gitignore` first.
- **The unit's style, not decided** (ADR 0029). `tree`, `d2`, `d2 read-back`, `d2 preview` and the previews of `changes` need the unit's own style file decided ([check-rules.md](check-rules.md#sty-style-and-diagrams), STY). When it is not, they say `the diagram style is not decided: <why>`, with the first `<why>` that applies:
  - `this unit records no diagram style; run arc42-setup to record diagram_style in arc42.yml (CR-STY-16)`, for an Antora System or Single-repo documentation whose record has no `diagram_style`, and for an Antora candidate with no record;
  - `diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial (CR-STY-33)`, when the record holds `none`;
  - `this unit has no style file <path>; run arc42-setup to write it (CR-STY-33)`, for an AsciiDoc unit whose style file does not exist, `<path>` relative to the working directory.

  `tree`, `d2` and `d2 preview` stop with it as a usage error and write nothing. `d2 read-back` prints one line `style: <message>` first, also for a page with no D2 diagram, then reports each diagram that includes a `.d2` file "not read" with it as the reason (a diagram that includes none, and an adopted D2 file, is read as published: its published form needs no style file), and keeps its exit code; skills use it as the read-only probe of the state. A unit whose style is decided and readable prints no `style:` line. A diagram of `changes` is not rendered (`rendered: false`), with it as the reason. A Markdown unit is always decided: without a style file it has the default style. Nothing these commands write changes whether the style is decided, because only the Setup record and the style file decide it.
- **The system's style, unread.** `d2`, `d2 read-back`, `d2 preview` and the previews of `changes` read a Subsystem documentation's system style without fetching; `check` fetches. When they cannot read it, they say `the system's diagram style cannot be read: <why>`, with the first `<why>` that applies:
  - `system_checkout <value> in arc42.local.yml is no folder`, when the key names no folder and no other local step reaches the System documentation;
  - the resolution's own reason, when a local step finds the System documentation missing (such as `<path> does not exist in <where>`, or a checkout that holds no unit with mode system);
  - `the System documentation is not on this machine and this command does not fetch <repositories>; name a local checkout of its repository as system_checkout in arc42.local.yml beside arc42.yml`, when `system_checkout` is unset and no local step of the resolution order ([check-rules.md](check-rules.md#2-scope-of-a-run), Other units) reaches it. `<repositories>` is the pointer's `repo` in a plain setup, and under Antora the `url`s of the playbook's remote content sources, joined by `, `;
  - `the System documentation records no diagram style; run arc42-setup in it (CR-STY-16)`, under Antora, when the System documentation is reached and its record has no `diagram_style`;
  - `<target> does not exist in the System documentation`, when the diagrams include a partial of the system's component that it does not hold;
  - `the System documentation has no diagram style file`, when it is reached and the file its record names, or its `diagram-style.d2` in a plain setup, does not exist.

  The probe covers every reason above except `<target> does not exist in the System documentation`, which depends on the page's own includes: a probe on another page misses it, and `d2` reports it when it runs on that page. `d2` and `d2 preview` stop with it as a usage error and write nothing. `d2 read-back` prints the same `style:` line first, also for a page with no D2 diagram, then reports each diagram "not read" with it as the reason, and keeps its exit code. A diagram of `changes` is not rendered (`rendered: false`), with it as the reason.
- **One implementation per rule.** The check, the tree builder, the D2 helper and the Harbor structural graders share the same parsers and models. Graders call the CLI with `--json` and filter the findings to the rules a skill owns; the chat grader calls `place` and `markup` rather than parsing pages itself. Skills never call `--json` (ADR 0026).
- **Setup record schema.** The JSON Schema of `arc42.yml` is generated from its zod schema and shipped for editor validation at `schema/arc42.schema.json` in the package. CI fails when the committed file differs from the zod schema.
- **Test seam.** The CLI is the only test seam of the package: every Check rule, render and validation is tested through its subcommands against good and bad documents. The spec names no seam below the CLI.

## Subcommands

| Subcommand | Does | Contract |
|---|---|---|
| `check [--offline] [--code] [--unit <folder>]… [--owner <skill>]…` | runs every Check rule over every unit under the working directory | read-only; `--offline` skips fetching other units; `--code` also runs the code-drift rule CR-VIEW-11, which lists top-level folders that no chapter 5 *Code* path covers (code drift is checked on demand only); reads D2 with the embedded D2.js. `--unit` (a unit folder relative to the working directory, as the report writes it) checks only the units it names, and `--owner` (a skill name, or `user`) narrows what is **reported**. A unit named has the same findings as in a run over every unit: what a rule needs of another unit (a linked page, the System documentation, the units that share an adopted D2 file) is read for it. Different flags combine with AND, a repeated flag with OR. The exit code is computed over the reported findings. No other filter exists (no file, rule or severity filter): the owner is the list. Rules, report and the Hand-off block in [check-rules.md](check-rules.md#3-severities-exit-code-report) |
| `todos [--unit <folder>]… [--owner <skill>]…` | lists the Open points of every unit under the working directory | read-only; fetches nothing. `--unit` and `--owner` narrow the list as for `check`; an Open point's owner is the owner of its chapter (one with an empty chapter belongs to `user`). An Open point is an `arc42:todo` marker with its visible line, or a field whose form allows `open` and holds it: a 1.2 Headline measure or Floor `open`, a scenario State `open: …` ([documentation-structure.md](documentation-structure.md#open-point)). A risk item's Status `open` is a lifecycle value, not an Open point. Markers are read in every chapter; chapters that are Not yet written or not in plugin form are not read for fields. An Open point's chapter is the innermost chapter-map section holding it (`1.2`, not `1`); a marker outside every mapped section has an empty chapter and is listed after the unit's other Open points. Its line is the marker's line (the field's line for a field); its visible line and its text are read as the structure spec's "Where an Open point sits" and "Text without markup" say: an inline marker's own line; for a marker on its own line, the first line of its field, row, item or paragraph carrying the `open-point.lead` Label, else the first non-blank line after it; the text after the Label and its colon, without markup that wraps the Label or the whole line. A Headline measure or Floor is open when the whole cell, or its value after the last `: `, is `open`. Order: unit, chapter-map order (markers outside every mapped section last), line. Text output: one tab-separated line per Open point: `file:line` (relative to the working directory), chapter key, `marker` or `field`, the text. `--json`: an object whose `open_points` holds one object per Open point with `unit`, `file` (relative to the unit folder, as in `check --json`), `line`, `chapter`, `section` (the heading text), `kind` (`marker` or `field`), `text`; an object, as every other subcommand writes, so it can grow without a breaking change. With no unit under the working directory it exits 2. Exit 0 whether or not Open points exist. CR-BP-09 counts the same list |
| `tree <unit-folder> [--write]` | builds the chapter 10 quality tree of a unit as D2 | prints the D2 by default; `--write` replaces the 10.1 block between its "Generated by arc42-companion tree" comment and the block's end, or adds the comment and the block after the 10.1 heading when there is none (Markdown: a `d2` fence with the unit's style pasted between its markers; AsciiDoc: `[d2,quality-tree]` including the style file, through `partial$` under Antora). In an AsciiDoc block, `--write` writes the include of the unit's style file, replacing any other include of a `.d2` partial, or adding one when the block has none, so a 10.1 block written before the style was recorded is repaired by the next run (ADR 0029). When 10.1 draws the tree from an adopted D2 file through a `d2::` macro, `--write` rewrites that file in place: its opening comment lines, then the style block of the unit's effective style when the tree uses a class of it, then the tree ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Adopted D2 files). `--write` keeps the subsystem nodes written into 10.1 and leaves a Diagram bridge's SVG and hash alone. 10.1 is found through the chapter map, else by its anchor, else by its title in chapter 10. A Subsystem documentation, a unit with no chapter 10, `--write` on a unit with no 10.1 section, and `--write` on a 10.1 fence or adopted file whose style block has no end marker (`<file>:<line>: its style block has no end marker`) are usage errors. So is a unit whose style is not decided (*The unit's style, not decided*, above): `tree` prints nothing, and `--write` writes nothing, because the tree's classes and its style line come from that style (ADR 0029). That error comes first, before an unterminated style block, because it concerns the whole unit. Skills use `--write`; CR-QS-06 compares 10.1 with the printed form. Shape in [skill-arc42-quality-scenarios.md](skill-arc42-quality-scenarios.md#5-chapter-10-form) |
| `d2 <page> [--id <diagram-id>]` | after a skill writes a diagram, in place: refresh the style block of a Markdown fence or an adopted D2 file, add a missing style include to an AsciiDoc block, `d2 fmt`, `d2 validate`, and with the Diagram bridge on, render the SVG and update the hash marker | all diagrams of the page, or one with `--id`, the adopted D2 files its `d2::` macros reference included: such a file is formatted and validated in place, and gets or refreshes its style block when [conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2) (Adopted D2 files) says it carries one; `d2` writes the style file's include as the first line of an inline AsciiDoc block that uses a class of the style file that it does not define in its own `classes`, and includes no `.d2` partial. A block that includes any other `.d2` partial is left alone and stays CR-STY-09, a Sharpen item for the page's owner; `d2` never changes an include that exists (ADR 0029, [conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2)); a fence or file whose style block has no end marker is left alone, as that section says; uses the embedded D2.js; while the unit's style is not decided, it writes nothing and stops with the usage error of *The unit's style, not decided* (above); reads a subsystem's system style without fetching; when it cannot read it, it writes nothing and stops with the usage error of *The system's style, unread* (above). The bridge part touches only a diagram that already sits between `arc42:d2` markers (the skill writes the wrapper): it writes `diagrams/<id>.svg` for the marker's `id=` and the hash, adding `src=` when it is missing. A marker id that is not a file name is a usage error and nothing is written; a diagram D2 rejects gets no SVG and keeps its hash. **D2's warnings** are printed below the diagram's errors, one line each: `<file>:<line>  d2 warning: <message>`, and stand in `--json` as `warnings` beside `problems`. The command also asks D2 for the warnings it gives only on request, `unmatched-glob` and `overwritten-style`. A warning alone leaves the exit code at 0, because the diagram is valid; the skills fix it all the same ([conventions-and-diagrams.md](conventions-and-diagrams.md#8-shared-references-for-drawing), The loop). A warning at a line of the style file is not printed: a glob there matches nothing in many valid diagrams, and the page cannot fix it |
| `d2 read-back <page> [--id <diagram-id>]` | reads diagrams back as text, from the compiled graph, for the Structure round and the drawing loop | read-only; all diagrams of the page, or one with `--id`; uses the embedded D2.js with the style its published form sees expanded ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Read as published). Per diagram: a header `<page>:<line>  <id>`, or `diagram <n>` (its position among the page's D2 diagrams, from 1) when it has no id; one line of counts (shapes, containers included, edges, containers, and ports when there are any; a port is counted as no shape, and a shape that holds only ports as no container); then one line per edge in source order, `<from label> [<from key>] → <to label> [<to key>]: <edge label>`, with `—` for an undirected and `↔` for a two-way edge and `(no label)` for an empty label, then one line per shape without an edge, containers included, and one per port without an edge. An end of an edge at a port is printed as the shape and the port: `<shape label> · <port label> [<port key>]`, such as `Shop · Card payment [shop.if-card-payment] → Payment provider [payment-provider]: requests card payment (REST)`. An edge at a port of a `boundary` shape prints no `(no label)`, because it has none by design. An edge written backwards (`b <- a`) is printed in its direction (`a → b`). The lifelines of a sequence diagram are not edges. A label is its first line; a key is its full path (`shop.payment`). `--json`: `{ page, d2, style, diagrams: [ { id, position, line, kind, … } ], exit_code }`, where `style` is null for a unit whose style is decided and readable, else `{ reason }`, the text of the `style:` line without its `style: ` prefix, where `kind` is `read` (with `counts`, `edges`, `unconnected`), `rejected` (with D2's `problems`) or `skipped` (with its `reason`). A diagram D2 rejects is reported with D2's message and the others are still read. A diagram that includes a file other than the style file, or whose style cannot be read, is reported "not read" with the reason, and does not change the exit code |
| `d2 preview <page> [--id <diagram-id>] [--before <file>]` | renders the before and after of a changed diagram for the Write review and for the agent to look at (ADR 0026) | writes only into `.arc42/sketch/` (the workspace folder, see *Repository reads*), never into the page. "Before" is the diagram in the git index (for an adopted D2 file, that file in the index; with `--before <file>`, in that file; with neither, there is no before), "after" is the page as it is. Renders both with the embedded D2.js and the style each side's published form sees ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Read as published), so an adopted D2 file without its style block renders unstyled, as the site will, the layout engine as the page names it, into `<id>.before.svg`, `<id>.after.svg` and `<id>.after.png` (a diagram without an id uses `<page-stem>-<n>`). These files sit in the page's sketch folder: the folder under `.arc42/sketch/` that mirrors the page's own path, file name included, relative to the folder that holds `.arc42/` (a unit always lies inside it: the workspace holds only units under the working directory, and a repository's units lie in it), so a diagram of `docs/system/03-context-and-scope.adoc` renders into `.arc42/sketch/docs/system/03-context-and-scope.adoc/`. A key is unique only on its page: CR-STY-12 keeps ids unique in a unit, but a `<page-stem>-<n>` can equal an id of another page, or the key of a page of the same stem in another format. So each page has its own sketch folder, and no two diagrams of one write share a file, not a system's and a subsystem's `03-context-and-scope-1`, and not two `index-1` of one Antora component's modules, unless they share a key on one page (an id that equals the page's own `<page-stem>-<n>`), which pairs them by order too. A diagram of an adopted D2 file renders into the sketch folder of the page whose macro names it. The after SVG marks the change as an overlay on top of each edge's and shape's own class, so a `key` edge keeps its style: added edges and shapes outlined, removed ones drawn as a dashed grey ghost. The PNG is rasterised from the after SVG with resvg-wasm at a fixed width, with the bundled Source Sans 3 font passed in, regular and bold, so bold labels look bold (D2's embedded WOFF2 fonts cannot be read by resvg). Prints, per diagram: a header `<page>:<line>  <id>`, the PNG's path, then one line per changed edge or shape, `+ A → B: label`, `- A → B: label`, `~ A → B: old label → new label`. When rasterising fails, it prints the change lines and `preview: not rendered (<reason>)` and exits 0; a diagram D2 rejects exits 1. `--json`: `{ page, diagrams: [ { id, line, png, svg_before, svg_after, changes, rendered, reason } ], exit_code }`; `reason` (why it was not rendered, such as the rasteriser's error or `it includes other files`) is present only with `rendered: false`, and a diagram D2 rejects carries `problems` (`[ { line, message } ]`) instead |
| `changes <file>… [--proposed <copy>]… [--open] [--preview]` | prints the Change summary of one write, which may span several files, grouped by Entry (ADR 0026, ADR 0027) | read-only, except `--open` and `--preview`, which write only into the workspace folder. Outside a git repository, a file without its `--proposed` copy exits 2. Contract in [The Change summary](#the-change-summary) |
| `place <file>:<line> [--new]` | prints the place of one line, for a stage's place line and a source (ADR 0026) | read-only. `--new` marks the place of an Entry not written yet, given as the line it will be written after (or, for a new page, the index or navigation line that will link it): the `new` Label follows the section, `Architecture Decisions › ADR index › new — docs/adr/index.adoc:14`. Prints `<Page> › <section> — <path>:<line>`: the page's title, then the innermost heading holding the line and, inside an Entry, the Entry's name (`Deployment View › Microcontroller` for a node table row, `Building Block View › Level 1 › RoverControl`), each as its text without markup; `<path>` relative to the working directory. An Entry here is a body row of a table with a header row, named by its first cell (a chapter 3 interface row by its Interface cell, see *Entry* below), or a heading with an explicit anchor none of whose anchors starts with `section-`, named by its text. A line before the first heading prints the page title alone. A line past the end of the file exits 2 |
| `markup --format asciidoc\|markdown` | decides whether a text holds page markup (AC-CHAT-01) | reads the text on stdin; exits 1 and prints each offending line with its markup when it holds page markup of the format, else exits 0 silently. AsciiDoc: `xref:`, `<<…>>`, `[[…]]`, `link:`, `{attribute}` references, a block-attribute line, a table delimiter `\|===`. Markdown: heading attributes `{#id}`, `<a id=…>`, reference-link definitions. A table row is not markup by itself (chat renders GFM tables), only through the markup it holds. Inline code spans are not markup. The patterns live in the Format adapters, where the readers already keep them; graders and tests use it, skills never run it |
| `q42 [--dimension <tag>] [--resolve <tag>]` | lists the Q42 characteristics, filters them by dimension, or resolves a synonym to its canonical tag | read-only; output from the package's bundled characteristic list (CC BY-SA data, see [packaging-and-releases.md](packaging-and-releases.md#4-licences-and-attribution)); CR-QG-08 uses the same list. Text output is tab-separated. A `--dimension` that is not one of the nine dimensions, or `--resolve` together with `--dimension`, is a usage error; an unknown `--resolve` tag exits 1 |
| `contrast <colour…> --on <background>…` | prints the WCAG 2 contrast ratio of each colour on each background, so that `arc42-setup` never works one out itself ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file), Own colours) | read-only; needs no unit. One line per pair, in the order given: `#f5b301 on #ffffff: 1.85:1, too low for text (4.5:1) and for lines (3:1)`; under 4.5:1 only, `too low for text (4.5:1)`; else the ratio alone. The ratio has two decimals, cut and not rounded, so one under a limit never reads as the limit. A low ratio is no failure: the exit code is 0. A colour is an opaque hex value (`#rgb` or `#rrggbb`); anything else is a usage error. The ratio comes from the `colord` package, not from a formula of our own |
| `bridge verify` | recomputes every bridge hash, checks every bridge SVG exists, and finds orphan SVGs | read-only; run by the Diagram bridge CI workflow. Verifies only units with `diagram_bridge: true`, offline and without D2.js; checks that an SVG exists, never its content, so a D2 version bump makes no SVG stale (ADR 0007). No unit found is a usage error |

**Every subcommand:**

| Exit code | Means |
|---|---|
| `0` | success |
| `1` | the document fails: an unsuppressed error among the reported findings (`check`), a validation failure (`d2`), a diagram D2 rejects (`d2 read-back`, `d2 preview`), page markup in the text (`markup`), a stale hash or missing SVG (`bridge verify`), an unknown tag (`q42 --resolve`) |
| `2` | usage or environment error: bad arguments, no unit found, D2.js could not load (`d2`, `d2 read-back`, `d2 preview`), the machine cannot do what the run needs (the Markdown parser's binary does not load, no file can be opened, git cannot start), a style that is not decided or cannot be read (`tree`, `d2`, `d2 preview`; see *The unit's style, not decided*), `changes` outside a git repository without `--proposed`, a line past the end of the file (`place`) |

Global flags: `--version`, and `--json` on every subcommand for machine output (graders, CI).

Removing a subcommand or changing the meaning of an exit code is a breaking change (ADR 0014).

## The Change summary

`changes <file>… [--proposed <copy>]… [--open] [--preview]` prints what one write changed, grouped by Entry (ADR 0026, ADR 0027). The package works out one model: what changed (*The model*) and how each change is said (*The said model*). The text output lays out the said model itself, with its cut rule and indentation. The review pane ([packaging-and-releases.md](packaging-and-releases.md#1-repository-layout)) and the Review page both draw one layout built from it, the review view (*The review view*, ADR 0028). A renderer decides only the means its surface draws each kind of block with, what its surface cannot draw, and its interaction. It never decides what changed, how it is said or how it is laid out: no wording, badge, side, order, count, block, collapse or link of its own. So the views cannot disagree.

### Sides

- **One block per file**, in the order given.
- **What is compared:** each file in the git index with the working tree. A file not in the index counts as everything added; a deleted file as everything removed.
- **With `--proposed`**, given once per file in the same order: each file as it is (or nothing, for a new file) with its proposed copy.
- **How it reads:** both sides with the unit's Format adapter. Each side is read as the write has it there: the Setup record, the Site's files and the style file too, when the write changes them.
- **The setup of the old side.** A write that changes a page together with its setup (a Label and the column it names) reads the old page under the old setup. A write whose setup only catches up with what the page already was (a Label recorded late, a Setup record added or repaired) reads the old page under the new setup, so text that nobody touched never shows as changed.
  - The old page is read whole under one of the two: under the new setup when that recognises more of it (chapters in plugin form, style includes, `d2::` macros that resolve, attribute references with a value) and nothing less; on a tie under the old one, unless that has no valid Setup record.
- **Outside a git repository**, a file without its `--proposed` copy exits 2.

### The model

- **Entry.** What `place` names as one (see `place` above):
  - a body row of a table with a header row, named by its first cell. A row of the chapter 3 interface table is named, typed and paired by its Interface cell when that cell holds an `if-` anchor or link, else by its Partner cell. A `cp-` anchor in a row with an interface never pairs two rows, because it moves to the partner's next row when the first one goes. The one exception is a partner's row that gets a named interface (*One Entry on both sides*);
  - or a heading with an explicit anchor none of whose anchors starts with `section-`, named by its text.

  A constraint's detail block (a block without a heading, [documentation-structure.md](documentation-structure.md)) is part of the Entry of its summary row with the same id: its fields are fields of that Entry, and a change in them shows as a changed field of the constraint.

  Its **Entry kind** (`Glossary term`, `Quality goal`, `Quality scenario`, `Decision`, `Building block`, …) is its name in the *Entry kinds* table ([documentation-structure.md](documentation-structure.md#6-ids)):
  - the kind whose anchor prefix one of its anchors carries (for a chapter 3 interface row, the anchor it is paired by);
  - else, for an anchorless table row, the kind of the table form that holds it;
  - else the one kind of the chapter that holds it.

  A table's column header never names a kind. An Entry that no kind fits has none, and its lines name it without a kind (`Added: <name>`).
- **One Entry on both sides** when the old and the new share an anchor, fixed or alias. Kinds of change:
  - **changed:** a field differs;
  - **renamed:** the new Entry's id differs from the old one's, which it keeps as an alias (the structure spec makes every rename do that);
  - **moved:** its parent section differs;
  - **added** or **removed:** no shared anchor.

  An Entry is one item with one kind, the first that holds: renamed, then moved, then changed. A renamed Entry that also moved says so, and a renamed or moved Entry lists its changed fields as a changed one does, so no change is hidden behind its kind. The counts count each Entry once, by its kind.

  **A partner's row that gets a named interface** stays one Entry, so the summary does not report as removed a partner that is still there. An old row without an interface that shares no anchor with a row without one on the new side is paired with the first new row of the same partner whose interface no old row has; with several such old rows, in page order. The partner is the same when both Partner cells anchor or link the same `cp-` anchor (or the same home). The pair is **changed**, never renamed, and has the kind and the name of the new side; the partner's further new rows are added. The other way round, a named interface that goes is a removal, also when its partner stays.

  ```text
  - Changed: Interface Card payment · docs/shop/03-context-and-scope.md:7
    - Interface: — → Card payment
    - Started by: — → Shop
  - Added: Interface Disputes: Payment provider · Payment provider · chargeback notices · proof of delivery · docs/shop/03-context-and-scope.md:8
  ```

  A rename needs a shared anchor. The same text under a new id with no shared anchor is a removal plus an addition, never guessed from similar text.
- **Fields.** A table Entry's fields are its cells by column name; a heading Entry's fields are the fields of its form. A changed field is split into **word segments**, each `same`, `add` or `del`, in two steps:
  1. **Sentences.** The longest common subsequence over its sentences keeps each sentence in it whole, as `same`. Two sentences match only when all their words are the same.
  2. **Words.** Between two kept sentences, and before the first and after the last, the old and the new words are compared by the longest common subsequence over those words. With no kept sentence, that is the whole field. The words of a **displaced sentence**, one that is not kept but stands unchanged among the other side's sentences that are not kept, match no word: it is wholly `del` on the old side and wholly `add` on the new one.

  Words are separated by whitespace and compared without markup. The sentences are those the Unicode sentence rules find in the words joined by single spaces, in the unit's language, or in English for a page in no unit; an end inside a word does not count. A line with no prose (an include, an image, another block macro, a code block) is a sentence of its own. So a sentence that only changes its place is shown whole, removed where it was and added where it is, or stays while its neighbours move around it. Nothing is called a move. A reworded sentence is never paired by similar text, as an Entry's rename is not (ADR 0027), so when no sentence is unchanged, the words alone are compared and a swap can still read as several runs. A **changed run** is a longest stretch of segments that are not `same`. An added Entry carries its fields after its name, and a removed one those of its old side, in page order, each with its field name and its value; its `<text>` (*The said model*) is those values joined.
- **Nesting** follows the headings of the page:
  - **Heading inside an Entry.** An Entry whose heading sits inside another Entry's heading is that Entry's child.
  - **Group headings.** An Entry inside a group heading tied to an Entry is that Entry's child. The tie is read from the group's anchor by the *Entry kinds* table's group rule: the group `scenarios-qg-nn` in 10.2 belongs to goal `qg-nn`.
  - **Table rows.** A table row Entry is the child of the heading Entry that holds the table.
  - **Deeper levels** keep their nesting (chapter 5's refined blocks).
  - **Removed Entries** are placed by the old side's nesting. A removed Entry's children are removed Entries too.
- **Sections.** A heading that is not an Entry can be:
  - **added** or **removed**;
  - **moved**: the same anchor under a different parent section, or in a different place among its sibling sections.
- **Section text.** Prose and table rows of a section that belong to no Entry. It is compared line by line: one unit per paragraph or table row, as its text without markup (a row as its cells joined by ` | `).
- **Template text.** Old-side text inside a help block (the region the Format reads as help). When removed, it is one unit per section that carries its removed paragraphs. The text output counts them and never lists them; `--json`, the review pane and the Review page carry them in full.
- **Diagrams.** Per file, paired with their earlier version by key as `d2 preview` pairs them. A diagram is not an Entry. A diagram that is added, removed or changed is one item, counted against an empty side when it was added or removed.
- **Adopted D2 files.** A file of the write that a `d2::` macro of a unit's page names ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Adopted D2 files) is reviewed as a diagram of its owning page, not as a `file` item.
  - **Its owning page** is the one the rule of "One file, several pages" there names: the first page that names it, units in report order, pages in chapter-map order. The owner is decided on the new side: from the pages as they are, or from their proposed copies where `--proposed` gives them. Its key is the key `d2 preview` gives that macro's diagram on that page; its sketch files in `.arc42/sketch/` are named after that key followed by `-file` (`<page-stem>-<n>-file.after.png`), so they never overwrite those of the page's own item for that macro, which a write that adds or removes the macro keeps. Its unit and its style are that page's.
  - **Its sides** are those of `d2 preview`: before is the file in the git index (with `--proposed`, the file itself), after is the file as it is (or its copy).
  - **Its item** is one `diagram` item in the file's own block. It carries the diagram's content changes and is placed at the file's line 1, so its place and the view's `link.file` name the D2 file. The block's `header` is the place header of the macro that names it on its owning page.
  - **A page's own diagram items.** A page reads each `d2::` diagram through the file as it is on both sides, so its block lists an adopted diagram exactly when its macro line was added or removed, on the owning page or any other. That item stays. It is left out only when the file itself is added or removed in the same write, because the file's item already says so.
  - **Cases.** A page that adds a macro for an adopted file the write does not change lists one added diagram in its own block. A write that changes both a page's macro line and the file lists the macro's change in the page's block and the content change in the file's block.
  - A D2 file that no page of a unit names is no page, as below.
- **Files that are no page.** A file of the write that is no page (no Format reads it, such as a stylesheet) and is no adopted D2 file is one `file` item: added, removed or changed. Nothing inside it is compared.
- **Chapters not in plugin form** ([documentation-structure.md](documentation-structure.md)):
  - **Both sides in plugin form:** Entries as above.
  - **A restructure** (ADR 0017): the old side is not in plugin form and the new side is.
    - **Id token.** A word of a capital letter, more letters, an optional hyphen and a number with optional `.` or `-` parts, with an optional trailing colon: `QS02`, `QG-01`, `ADR-0007`, `QR-1.2:`. It is looser than an id form, because an adopted page numbers its own way. A row opens with an id token when its whole first cell is one.
    - **How each side is read.** The new side is read by Entries. The old side is read line by line, as units: a paragraph, or a table row's cells one by one. A cell or paragraph that holds only an id token is no unit.
    - **Matching.** Words are compared without markup, Labels, id tokens and whitespace, and only as whole words.
      - **A long unit** (4 words or more) is matched to a new Entry whose text holds all of its words, unchanged and in order. When several Entries hold it, the first in page order takes it.
      - **A short unit** (fewer than 4 words, such as a priority cell `High`) is matched only to the Entry that took a long unit of the same old row or paragraph, and only when it equals one of that Entry's whole field values. Otherwise it is found nowhere.
    - **Restructured.** A new Entry with a matched long unit is **restructured**, `from` the old line of its first matched long unit. Its `was` is the id token that opens that unit's paragraph or row (the paragraph's first word, or the row's first cell), when there is one. Its text found nowhere on the old side becomes `add` segments.
    - **Added.** A new Entry with no matched long unit is added.
    - **Removed or reworded.** Old text found nowhere is **removed or reworded**. Template text is the one exception. In a restructure, any inexact match is a wording change and must be shown, so there is no threshold.
  - **New side not in plugin form** (whether or not the old side is): both sides are read line by line under their section headings, as section text. There are no Entry lines and no moves.

### The said model

The package says every change once, in one internal module of [`commands`](../architecture/05-building-block-view.md#bb-commands). The text output and `--json` read it, and the review view is built from it.

- **Per file:**
  - `header`: the place header `<Page> › <section> — <path>:<line>` of the file's first item, or with no item of its first Removed or reworded unit, as `place` prints it. When that place is on the old side, it names the new-side line it lands on.
  - `counts_line`: the counts line, or none when every count is zero.
  - `change_lines`: how many change lines the file has (below).
  - its items and its **Removed or reworded** units, with the block's title `Removed or reworded` when it has any.
- **Per item, per section-text unit and per Removed or reworded unit:**
  - `headline`: the uncut text of its line, without its place;
  - `badge`: its kind of change, in lower case (a Removed or reworded unit has none);
  - `place`: `{ line, side }`, its line and the side that line is on, `old` or `new`;
  - `collapsed`: whether it starts collapsed;
  - an item's `children`, in order;
  - a diagram's words for its preview, where it has one: `After: <id>` and `Before: <id>` for its two sketches, `Not rendered: <reason>` when it was not rendered, and the details `d2 preview` prints below its header.
- **For the review view** (*The review view*), the said module also words:
  - the write's `totals` line;
  - each item's head: its Entry kind and name, or for an item with no Entry name a title without the verb (a section's title, a diagram's key);
  - each item's `note` and a template unit's `note`;
  - the place labels `line <n>` and `was line <n>`;
  - the field names of an added or removed Entry's `values`;
  - the labels of a collapsed card's toggle.
- **Order.** Items, their children and a section-text item's units are in the new side's page order. An old-side item sits where its old place lands on the new side, so a removed Entry stays among its old neighbours. Every renderer keeps this one order.
- **Lines by kind.** A headline's fixed opening word has a capital letter (`Added:`, `Section text:`, `Diagram`); a badge is all lower case. A count word is in the singular for one and the plural otherwise: `1 line`, `2 lines`, `1 paragraph`, `1 edge added`.

  | Kind | `headline` | `badge` | `place` side | `collapsed` |
  |---|---|---|---|---|
  | Entry `added` | `Added: <Entry kind> <name>: <text>`; `<text>` is the Entry's fields after its name, joined with ` · `, and `: <text>` is left out when it has none | `added` | new | no |
  | Entry `removed` | `Removed: <Entry kind> <name>` | `removed` | old | yes |
  | Entry `changed` | `Changed: <Entry kind> <name>` | `changed` | new | no |
  | Entry `renamed` | `Renamed: <Entry kind> <name> (was <old id>)`, then ` from <section> to <section>` when it also moved | `renamed` | new | no |
  | Entry `moved` | `Moved: <Entry kind> <name> from <section> to <section>` | `moved` | new | no |
  | Entry `restructured` | `Restructured: <Entry kind> <name> from :<old line> (was <old id>)`; `(was …)` is left out when the old unit had no id token | `restructured` | new | no |
  | `section_added` | `Added: section <title>` | `section added` | new | no |
  | `section_removed` | `Removed: section <title> (<n> lines)`; `<n>` counts its lines from its heading to its last non-blank line before the next heading of the same or a higher level | `section removed` | old | no |
  | `section_moved` | `Moved: section <title> from <section> to <section>` | `section moved` | new | no |
  | `section_text` | `Section text: <section title>` | `section text` | its first unit on the new side; else its section heading on the new side; else its first unit, on the old side (a deleted page) | no |
  | `diagram` | `Diagram <key>: <n> edges added, <m> removed`; `Diagram <key>: changed` when D2.js could not count the edges | `diagram added`, `diagram removed` or `diagram changed` | new; old for a removed diagram | yes |
  | `file` | `Added: file <name>`, `Removed: file <name>` or `Changed: file <name>` | `file added`, `file removed` or `file changed` | line 1; old for a removed file | no |
  | unit `changed` | `Changed: <old> → <new>` | `changed` | new | no |
  | unit `added` | `Added: <text>` | `added` | new | no |
  | unit `removed` | `Removed: <text>` | `removed` | old | yes |
  | unit `template` | `Removed: template text (<n> paragraphs)` | `template text removed` | old, its first paragraph | yes |
  | Removed or reworded | `<old id>: <text>` when its paragraph or row opens with an id token, else `<text>` | none | old | no, never |

- **Lines with no prose.** The model carries facts for them, and the said model words them. A unit, or a field value, of a line that brings something in says what it brings and its target: `included file <target>`, `image <target>`, or `<macro name> <target>` for another block macro. A code block says `code block (<n> lines)`, `1 line` for one. A table cell under an empty column header is named `column <n>`, counted from 1.
- **Collapsed.** `collapsed` says that an item or unit starts collapsed. How a collapsed card is drawn is said in view terms in *The review view*; only the review pane collapses, and the text output and the Review page collapse nothing.
- **Counts line.** One count per kind, in this order:
  - Entries: `added`, `changed`, `renamed`, `moved`, `removed`, `restructured`, `reworded` (reworded counts the old units found nowhere);
  - then `sections added`, `sections removed`, `sections moved`, `diagrams changed` (in the singular for one);
  - then `section text changed`, without a number.

  The counts are joined by ` · `, cover child Entries too, and leave out every zero: `6 added · 4 restructured · 1 reworded · section text changed`.
- **Change lines.** A file's `change_lines` counts one per item (children included), one per changed run of an Entry item's fields, one per section-text unit and one per Removed or reworded unit. These are the lines the text output prints below the file's header and counts line, except the `Removed or reworded` line and a diagram's details. The large-write rule of `--open` sums them over the write.
- **No change.** A file with no change has no header, no items and no Removed or reworded units. Its line `No change. · <path>`, and `No change.` for a write with no change at all, are said here too; every renderer prints them as given.
- **Not rendered.** A preview's reason for `Not rendered:` is said here: `it includes other files`, `the page is in no unit`, `D2.js could not load`, the message of a style that is not decided or cannot be read (see *Package*), the rasteriser's own message as it gave it, or `D2 rejects it` for a diagram D2 rejects. Its problems stay D2's messages at their lines: the chat text prints them as `d2 preview` does (`<page>:<line>  d2: <message>`), and the review view lists them (*The review view*). `d2 preview` prints the same reason words in its `preview: not rendered (<reason>)` line, except for a diagram D2 rejects: there `d2 preview` prints D2's problem lines and no reason, carries `problems` in place of `reason`, and exits 1. In `--json`, `preview.reason` stays absent for it, and the said model derives `D2 rejects it` from `problems`. For an adopted D2 file, a problem's line is a line of the `.d2` file, and both the chat line and the view's linked `line <n>` name that file.

### Text output

Each file block has:
1. its `header`;
2. its `counts_line`;
3. its items as a GFM list, each child indented two spaces under its parent;
4. a closing **Removed or reworded** block, when there is any.

A file with no change prints `No change. · <path>` in place of its block, and a write with no change at all prints only `No change.`. The output ends with a `Review page: <path>` line when `--open` wrote a page.

- **Items.** An item's line is its headline, cut by the cut rule, then its place. A place on the new side is printed ` · <path>:<line>`. A place on the old side is printed ` · :<line>` and is never a link, because that line exists only in the old version. A collapsed item or unit is printed like any other: the text output has no collapse.
  - **Fields.** A changed, renamed or moved Entry whose fields changed gets one child line per changed run, `<field>: … <old run> → <new run> …`, where each run carries up to three words of context on each side and ends in `…` where text is skipped. Each side carries its own context, so each reads as a phrase; the review pane and the Review page show the word-level highlight. A restructured Entry gets one child line per run of its text found nowhere on the old side, `<field>: added … <run> …`.
  - **Section text.** A section-text item gets one child line per unit.
  - **Diagrams.** A diagram's line is followed by the details from `d2 preview`.
- **Removed or reworded.** A line `Removed or reworded`, then one list item per unit, its headline and its place. Never collapsed or left out.
- **Cut rule.** One rule for every text in an item: an Entry's text, a changed run, a section-text unit, a removed or reworded unit. A text longer than 100 characters is cut after the last whole word that ends at or before character 100, followed by `… (<n> words more)`. Names, ids, Entry kinds, section titles and places are never cut. `--json`, the review pane and the Review page carry every text in full.
- **No markup.** Names and values are printed as their text, never as markup (`markup` passes on every line).
- **Language.** The Entry kinds and the fixed words are English in every unit language in v1, not Labels. The fixed words are `Added:`, `Removed:`, `Changed:`, `Renamed:`, `Moved:`, `Restructured:`, `Section text:`, `Removed or reworded`, `from`, `to`, `was`, `section`, `template text`, `file`, `included file`, `image`, `code block`, `column`, `line`, `lines`, `paragraph`, `paragraphs`, `added`, `Diagram`, `edge added`, `edges added`, `removed`, `changed`, `words more`, `—` (one side of a changed run has no words), `After:`, `Before:`, `Not rendered:` and its fixed reasons, the badges, the counts' words, `No change.`, `Review page:`, the field names `Heading` and `Text` (a heading's title and an Entry's prose), the review view's title `Review of this write` and its words `files` and `→`, and the Review page's own words `Review: <files>` and `Answer yes or no in the chat.`. Names, values and the place header come from the page in its own language, and `place` keeps its `new` Label.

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

### The review view

The one layout of a write that the review pane and the Review page both draw (ADR 0028). It is built from the said model in `commands` and adds no word: every text in it is worded by the said module, in full. It decides which blocks there are and in which order, which start collapsed, which places can be opened, and how wide each sketch is. Its types are declared once, in a module that holds only types.

```text
ReviewView = { format, title, totals, blocks: [ Block ] }

Block = heading | card | text | field | sketch | list
  heading = { kind: "heading", name, folder, counts }
  card    = { kind: "card", key, level: "item" | "unit", badge: { text, tone }, entry_kind,
              name, place, note, toggle, body: [ Block ] }
  text    = { kind: "text", text, tone }
  field   = { kind: "field", label, tone, segments: [ { op: "same" | "add" | "del", text } ] }
  sketch  = { kind: "sketch", caption, svg, width, alt }
  list    = { kind: "list", title, tone, items: [ { text, place } ] }

place      = { label, link: { file, line } | null }
toggle     = { show, hide } | null
tone       = "plain" | "removed"
badge tone = "added" | "removed" | "changed" | "moved"
```

`place` here is the view's own shape, not the said model's `{ line, side }`; the view says the side through `label` and `link`. A `list`'s `title`, a list item's `place`, a heading's `folder` and `counts`, and a card's `entry_kind`, `name`, `place` and `note` may each be `null` where this section says so.

- **`format`** is a whole number, declared once as a literal type in the module of the view's types. It goes up by one with every change to the view's shape. A test holds `{ <format>: <SHA-256 of the types module> }` for the current format, so any edit to that module without a new format fails; an edit even to a comment then forces a raise, which is accepted for one guard that cannot miss. The review pane draws only a view of its own `format` (packaging-and-releases.md §1).
- **`title`** is `Review of this write`.
- **`totals`** is one line for the whole write: `<n> files` (`1 file` for one), then ` · ` and the counts line of the counts summed over every file, worded and ordered as the counts line is: `3 files · 2 added · 2 changed · 1 moved · 1 removed`. With nothing to count it is the file count alone. A write with no change at all says `No change.`.
- **`blocks`**, per file of the write, in the order given:
  1. a `heading`:
     - `name` is the file's name, `folder` its folder relative to the working directory (`null` for a file at the top);
     - `counts` is the file's `counts_line`, `No change.` for a file with no change, and `null` for a changed file with nothing to count (only a `file` item).
  2. one `card` per item, in the said model's order;
  3. its Removed or reworded block as a `list` (below), when it has one.

  The file's path appears only in its heading. The view has no place header: `header` is the chat text's alone.
- **An item's `card`** has `level` `item`. Its head says what it is without the verb, which the badge says:
  - `badge` is its badge, with its badge tone (below);
  - `entry_kind` and `name`: an Entry's kind (`null` when no kind fits) and name; a section's or a section-text item's section title, or a diagram's key, each with `entry_kind` `null`. A `file` item has `name` `null` too: its heading names it;
  - `place` (below);
  - `note`, one line under the head, or `null`. Its count words follow the singular rule of *The said model* (*Lines by kind*):
    - a moved Entry or section: `<from section> → <to section>`;
    - a renamed Entry: `was <old id>`, then ` · <from section> → <to section>` when it also moved;
    - a restructured Entry: `from <old id> · line <n>`, or `from line <n>` when the old unit had no id token, as its headline's `from :<old line>`;
    - a removed section: `<n> lines`;
    - a diagram: `<n> edges added, <m> removed`, `null` when D2.js could not count them;
  - `toggle`: `null` for a card that is always open, and for a card whose `body` is empty, because a toggle must open something (a removed diagram has no sketch, and `--json` without `--preview` gives a diagram none). For a card the said model collapses that has a `body`, its toggle's two labels: `show`, drawn while the card is closed, and `hide`, drawn while it is open; `Show the diagram` and `Hide the diagram` for a diagram, `Show its text` and `Hide its text` for any other card.
- **An item's `card` body**, in this order:
  1. its fields, one `field` per row, `label` the field's name as the said model names it:
     - a changed, renamed, moved or restructured Entry: each changed field with its word segments, tone `plain`;
     - an added Entry: each of its fields (`values` in `--json`) as one `same` segment, tone `plain`, because the badge already says the whole Entry is added;
     - a removed Entry: each of its old fields the same way, with the `removed` tone, because its words exist only on the old side;
  2. one `card` per section-text unit (below);
  3. a diagram's preview, where it has one (as `preview` in `--json`):
     - a `sketch` for its After when it has one, then for its Before when it has one;
     - its `Not rendered:` line as a `text`, only when the preview has no sketch to draw: a PNG that failed while an After SVG exists leaves the sketches to speak (ADR 0028, point 13), and the chat text still says it. A `run` case reaches it with a stand-in rasteriser that fails;
     - for a diagram D2 rejects, its problems as a `list`: `title` `null`, tone `plain`, each item's `text` D2's message and its `place` the problem's line on the new side (`line <n>`, linked);
     - its change lines as a `list`, only when it has any (a diagram D2 rejects has none): `title` `null`, tone `plain`, each item's `text` one change line and its `place` `null`;
  4. its children's cards.
- **A unit's `card`** has `level` `unit`:
  - its badge and place; `entry_kind`, `name` and `note` are `null`, except a template unit's `note`, `<n> paragraphs` (`1 paragraph` for one); `toggle` as for an item's card;
  - its `body`: an added unit's text; a removed unit's text with the `removed` tone; a changed unit's old text with the `removed` tone, then its new text; a template unit's paragraphs, one `text` each with the `removed` tone.
- **The Removed or reworded `list`:** `title` is the said model's `reworded_title` (`Removed or reworded`), tone `removed`; each item's `text` is the unit's headline (`<old id>: <text>`, or `<text>`) and its `place` the unit's old-side place.
- **`key`** is a card's position: the index of its file, then, at each level on the way to it, its index among the `card` blocks of its parent's `body` (or among its file's cards), from 0, joined by `.` (`0.2.1`). It is unique in the view, and the same write always gives the same keys.
- **Tone.**
  - A badge is `added` for an added Entry, section, diagram, file or unit; `removed` for a removed one and for removed template text; `moved` for a moved Entry or section; `changed` for every other badge (changed, renamed, restructured, section text, a changed diagram or file).
  - A `text`, `field` or `list` is `removed` when its words exist only on the old side, and `plain` otherwise.
- **`place`:**
  - on the new side, `label` is `line <n>` and `link` is `{ file, line }`, `file` relative to the working directory;
  - on the old side, `label` is `was line <n>` and `link` is `null`, because that line exists only in the old version.
  - **With `--proposed`** (the workspace fallback), a heading's `name` and `folder` name the file itself, never its copy under `.arc42/proposed/`, and every `link` is `null`: the new side exists only in the copy until the yes.
- **`sketch`:**
  - `caption` is the said model's `After: <id>` or `Before: <id>`;
  - `svg` is the SVG document `d2 preview` wrote into the page's sketch folder, from its `<svg` on;
  - `width` is in CSS pixels, rounded to the nearest whole number: the wider of a diagram's After and Before is 640, and the other is scaled by the same factor; an SVG that gives no width (neither a `viewBox` nor a `width`) counts as 640. One scale for both sketches is what lets them be compared; 640 is a shared look value, kept in the view on purpose so both renderers draw a diagram at the same size (ADR 0028);
  - `alt` is its change lines, one per line, or its caption when it has none.
- **A diagram without a preview** (no `--preview` and no Review page written, or a removed diagram) has no sketch, no `Not rendered:` line and no change lines in its card's body.
- **The confirmed look**, which both renderers draw (ADR 0028):
  - every block in order;
  - a heading: the file's name strong, its folder muted, its counts small and muted;
  - a card: its head once at its top (the badge's words always, in its badge tone's colour; then `entry_kind` muted and `name` strong; its place at the right), its `note` muted under the head, then its body; an `item` card has a frame, a `unit` card none;
  - a `field` as a row: its label muted in a column of its own, its value beside it with the `add` and `del` segments marked; a long value wraps inside its own column, never under the label;
  - a `removed` text, field or list in the surface's removed look;
  - every text as given and uncut;
  - no word, block, order, collapse, tone or link of its own.
- **Collapse.** A card with a `toggle` starts collapsed: it shows its head (badge, `entry_kind`, `name`, place) and its `note`, and a toggle labelled `show` opens its `body`, then labelled `hide` closes it. Only the review pane collapses: the Review page draws every card open.
- **What each renderer decides:** the means its surface draws that look with (its colours, borders, fonts and sizes), what its surface cannot draw, and its interaction. The pane's choices are in [packaging-and-releases.md](packaging-and-releases.md#1-repository-layout), the page's in *The Review page*.

### `--json`

The said model as `files`, and beside it the review view as `review`, with every text in full and in snake_case like every other subcommand:

```text
{ files: [ { file, header, counts_line, change_lines,
             counts: { added, changed, renamed, moved, removed, restructured, reworded,
                       sections_added, sections_removed, sections_moved, diagrams_changed,
                       section_text_changed },
             items: [ Item ],
             reworded_title,
             reworded: [ { id, text, headline, place } ] } ],
  review: ReviewView,
  summary, review_page, exit_code }

Place = { line, side: "old" | "new" }
Said  = { headline, badge, place, collapsed }

Item = Said & { kind, children: [ Item ] } and, by kind:
  added | removed | changed | renamed | moved | restructured:
      entry_kind, name, text?, values?: [ { field, text } ], was?, from?, from_section?, to_section?,
      fields: [ { field, place, segments: [ { op: "same" | "add" | "del", text } ] } ]
  section_added | section_removed | section_moved:  title, lines?, from_section?, to_section?
  section_text:  title, units: [ Unit ]
  diagram:  key, change: "added" | "removed" | "changed", edges_added, edges_removed, preview?,
            captions?: { after, before, not_rendered }
  file:     change: "added" | "removed" | "changed", name

Unit    = Said & { kind: "changed" | "added" | "removed" | "template", text?, old?, new?, paragraphs? }
preview = { png, svg_before, svg_after, changes, rendered, reason?, problems? }
```

- A count of zero is `0`; `section_text_changed` is a boolean. `header`, `counts_line` and `reworded_title` are `null` where the said model has none.
- A diagram's `captions` sit beside its `preview`: the said model's words for its after and before sketches, and `not_rendered` (`null` when it was rendered).
- `values` is an added or removed Entry's fields after its name, in page order: `field` its name as the said model names a field (`Heading`, `Text`, `column <n>` included), `text` its value. `text` is those values joined with ` · `.
- `entry_kind` is `null` for an Entry that no kind fits. `from` is a line on the old side. `edges_added` and `edges_removed` are `null` when D2.js could not count them.
- `reworded[].id` is the id token that opens the unit's paragraph or row, or `null`; `text` is the unit without it.
- A template unit's `paragraphs` are its removed paragraphs, each as its text without markup.
- A diagram's `preview` is present only with `--preview`, or with `--open` when it wrote a Review page, and only for a diagram with an after side. It is named and filled as a diagram of `d2 preview --json`: `changes` are its change lines, and `reason` or `problems` appear as there. There is no separate list of diagrams: each preview sits in its item.
- `review` is the review view exactly as *The review view* gives it, in snake_case like the rest. It is present whenever `changes` exits 0. A run that exits 2 (a usage or environment error) carries no `review`, whatever else it prints. Its sketches are there only where `files` has a `preview`, and each holds its SVG text, so neither the review pane nor any other reader needs to open a file in `.arc42/sketch/`.
- **`review` is internal.** Its one reader is the review pane of the same plugin release. Its shape may change in any release without being a breaking change, and a reader outside the plugin reads `files` (ADR 0028).
- **Why both.** `files` says what changed and how each change is said: kinds, Entry kinds, names, `was`, `from`, segments, places with their sides, and counts as numbers. `review` is a layout of it and leaves out what a layout does not draw. The review pane reads only `review`. The `run` tests and any reader of facts read `files` (ADR 0028).
- `review_page` is present only when `--open` wrote one.
- `summary` is the text output exactly as printed without `--json`.

### `--preview` and `--open`

- **`--preview`** renders the before and after of every changed D2 diagram of every file as `d2 preview` does: same sketch folders, file names and overlay in `.arc42/sketch/`. Each side is drawn in the style its unit has on that side, so a before keeps its colours when the write changes the style too; an old style that is not decided or cannot be read gives way to the new one. (`d2 preview` draws both in the unit's style as it is.) Before is the diagram in the git index, or with `--proposed` the file itself; after is the working tree, or the copy. One call gives the whole write, and the text output is unchanged.
  - **A diagram that cannot be rendered** (rasterising failed, D2 rejects it, D2.js could not load, it includes other files, the unit's style cannot be read (see *The system's style, unread*), or its page is in no unit, with `reason` `the page is in no unit`) is reported with `rendered: false` and its change lines. It never changes the exit code of `changes`.
- **`--open`** decides what to open by host:
  - **Inside VS Code** (`TERM_PROGRAM=vscode` and `code` on `PATH`), for every write:
    - it writes the index version of each file to `.arc42/review/<path>` and runs `code --diff` on it and the file (a new file opens on its own);
    - it runs `code` on each preview PNG of the file's changed diagrams, rendering them itself as `--preview` does, so no earlier `d2 preview` run is needed.
    - It writes no Review page.
  - **Anywhere else, for a large write**, it renders the changed diagrams as `--preview` does, writes the **Review page** and opens it with the `browser` adapter.
    - A write is large when at least one of these holds, over all files of the write: a diagram changed; a section was added, removed or moved; or the files' `change_lines` (*The said model*) sum to 10 or more.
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
  - inline CSS, and no script;
  - each sketch inlined as an image (a `data:` URL), so its styles and ids stay apart from the page's.
  - No external URL, no form and no button.
  - Every text from a page is HTML-escaped.
  - The builder writes no HTML comment.
- **It draws the review view** (*The review view*, ADR 0028), top to bottom:
  1. the view's `title` as the page's heading, its `totals` line, and "Answer yes or no in the chat.";
  2. the view's blocks, in order: each file's heading, then its cards.
- **Everything open.** The page ignores `toggle`: every card is drawn open, and nothing is clicked. A large write is where a hidden removal is missed, and an open page can be searched and printed.
- **Its own choices:**
  - the means of the confirmed look (*The review view*): CSS borders for `item` cards, a two-column grid for fields, `<ins>` and `<del>` for segments, and strike-through on a red ground for the removed look;
  - a place is drawn as its `label` and never as a link, because a file URL in a browser opens the raw page at its top, and through VS Code Remote's `$BROWSER` it names a path on another machine;
  - a sketch is drawn at its `width` and shrunk to fit a narrower window;
  - where its own words go: its document title `Review: <files>` and its answer line, which stand in for the pane's buttons. They are fixed words of the said module (*Text output*, *Language*), drawn only by the page.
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
| target D2 version (currently 0.12.0) | the D2.js version pinned in the package (`@d2lang/d2`), which embeds it; named in the shared reference | by a plugin release, 1.0 included (ADR 0008, ADR 0015) |

The D2 version is never recorded in a Setup record.
