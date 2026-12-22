# Documentation structure

How a **Documentation unit** is laid out, recorded, detected, scaffolded and linked, and the machine-readable forms that every skill and `arc42-check` rely on.
Terms are defined in [`GLOSSARY.md`](../../GLOSSARY.md); this file uses them without restating them.

Forms are marked **strict** (`arc42-check` parses it; given in AsciiDoc and Markdown) or **default** (a layout the user may change).
Text shown in a form that is a **Label** is written by key (`label:<key>`) in skills and templates; the English text is shown here.

## Contents

1. [Modes](#1-modes)
2. [Setup record](#2-setup-record)
3. [Detection procedure](#3-detection-procedure)
4. [Chapters per unit](#4-chapters-per-unit)
5. [Chapter map and anchors](#5-chapter-map-and-anchors)
6. [Ids](#6-ids)
7. [Links between units](#7-links-between-units)
8. [Scaffolding](#8-scaffolding)
9. [Not yet written](#9-not-yet-written)
10. [Language and Labels](#10-language-and-labels)
11. [Adopted documentation](#11-adopted-documentation)
12. [Forms](#12-forms)
13. [Presentation](#13-presentation)

## 1. Modes

Every unit has exactly one mode:

| Mode | `mode:` value | Holds |
|---|---|---|
| Single-repo documentation | `single-repo` | every arc42 chapter of a system that lives in one repository |
| System documentation | `system` | what is shared across the repositories of a multi-repo system (see glossary) |
| Subsystem documentation | `subsystem` | only local content of one repository, linking up to its System documentation |

- A unit sits whole in one folder of one repository. A repository may hold several units, each in its own folder.
- The System documentation lives wherever the user picks: its own repository, or beside any number of Subsystem documentations.
- One system uses one format in all its units.
- Quality goals are written only into a Single-repo or System documentation (ADR 0002).

## 2. Setup record

**Strict.** One committed `arc42.yml` in each unit's folder (under Antora: the component's root, the folder that holds its `antora.yml`, which is one of its content source's start paths). Skills find units by looking for `arc42.yml`. ADR 0009.

**Start paths (Antora).** A content source's start paths are its `start_paths`, else its `start_path`, else the repository root; `start_paths` wins when both are set. `start_paths` is a string, a comma-separated string or an array, and its entries may use globs, braces and `!` exclusions, as [Antora's content source docs](https://docs.antora.org/antora/latest/playbook/content-source-start-paths/) define them. A skill resolves the entries against the source's repository to find the unit folders it lists.

The record holds only what no other file of the unit owns. Under Antora the component name comes from `antora.yml`, and a subsystem's system pointer comes from the playbook's content source; neither is copied into the record. The D2 version is never recorded (ADR 0008).

```yaml
# Setup record of this arc42 documentation unit, written by the arc42-companion skills.
# Every value was confirmed by the user. Edit by running a skill, or by hand with care.
version: 1
mode: subsystem            # single-repo | system | subsystem
format: asciidoc           # asciidoc | markdown
site:
  kind: plain              # plain | antora
  playbook: null           # antora only: path to the playbook, relative to this folder
  presentation: styled     # plain | styled (section 13)
language: en               # BCP-47 tag of the document's language
system:                    # subsystem with site.kind plain only; absent otherwise
  repo: https://github.com/example/shop-system
  branch: main
  path: docs/system
chapters:                  # chapter map, see section 5
  "1":    { page: 01-introduction-and-goals.adoc, anchor: section-introduction-and-goals }
  "1.2":  { page: 01-introduction-and-goals.adoc, anchor: section-quality-goals }
  "1.3":  { page: 01-introduction-and-goals.adoc, anchor: section-stakeholders }
  "1.4":  { page: 01-introduction-and-goals.adoc, anchor: section-documentation-conventions }
  "2":    absent
  "3":    { page: 03-context-and-scope.adoc, anchor: section-context-and-scope }
  # … one entry per key in section 5
labels: {}                 # Label key -> text, only for Labels the document lacks (section 10)
diagram_bridge: false      # true: skills maintain a Diagram bridge (conventions-and-diagrams.md)
adr_template: default      # default | nygard | madr | path to a custom template file; optional (section 12)
adr_pages: adr             # optional: the ADR folder when chapter 9 keeps one ADR per page (section 12)
trackers:                  # optional: short-reference prefix -> URL pattern for Work items (section 12)
  "SHOP-": https://example.atlassian.net/browse/SHOP-{id}
  "#": https://github.com/example/shop/issues/{id}
```

Field rules:

| Field | Required | Values |
|---|---|---|
| `version` | yes | integer schema version; `1` for v1 |
| `mode` | yes | `single-repo`, `system`, `subsystem` |
| `format` | yes | `asciidoc`, `markdown` |
| `site.kind` | yes | `plain`, `antora` (Antora only with `format: asciidoc`) |
| `site.playbook` | when `antora` | path to the playbook that builds this unit |
| `site.presentation` | no | `plain`, `styled`: where the documentation is read ([section 13](#13-presentation)); an absent value reads as `plain`, so records written before this field existed stay valid |
| `language` | yes | BCP-47 tag |
| `system` | when `mode: subsystem` and `site.kind: plain` | `repo` (URL), `branch`, `path` (folder of the System documentation's unit) |
| `chapters` | yes | every key of section 5; value `{page, anchor}` or `absent` |
| `labels` | no | map of Label key to text |
| `diagram_bridge` | yes | `true` only when `site.kind: plain` |
| `diagram_style` | no | only when `site.kind: antora`: the file name of the partial in `modules/ROOT/partials/` that is the unit's style file, whatever the diagrams include; a bare name, because the partial is pinned to the ROOT module, where a subsystem's `system:ROOT:partial$` include finds it. A Subsystem documentation reads its System documentation's, and a value in its own record is ignored (CR-STY-34) and removed by Revise. `arc42-setup` always writes it (ADR 0029). A record without it still loads; CR-STY-16 reports the gap. A name with no such partial, `none` included (earlier versions wrote it for "no style file yet"), is CR-STY-33 ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)) |
| `adr_template` | no | `default`, `nygard`, `madr`, or the path of a custom ADR template file relative to the unit folder: the body form of chapter 9 ADRs ([section 12](#chapter-9-adr-strict)); any non-empty value other than `default`, `nygard` and `madr` is a path; a custom file is checked by CR-SET-10 |
| `adr_pages` | no | the **ADR folder** when chapter 9 keeps one ADR per page ([section 12](#adr-pages)): a folder path relative to the unit folder on a plain Site, anywhere in the unit's repository (`adr`, or `../../doc/adr` for an adr-tools folder at the repository root); under Antora a module of the unit's component (`adr`, read from `modules/adr/pages/`) or a folder inside one, written `<module>/<folder>` (`ROOT/adr`, read from `modules/ROOT/pages/adr/`). Absent: every ADR is a sub-heading of the chapter 9 page. Not inherited by a Subsystem documentation. Checked by CR-SET-03 |
| `trackers` | no | map from a short-reference prefix (`SHOP-`, `#`, `AB#`) to a URL pattern holding `{id}`; a *Work items* short reference is the prefix followed by the item's id, and resolves to the pattern with `{id}` replaced ([section 12](#chapter-9-adr-strict)) |

**Effective ADR template.** In a System or Single-repo documentation, an absent `adr_template` means `default`. A Subsystem documentation inherits the value of its System documentation, read through the system pointer like `labels:`; an inherited path resolves in the System documentation's unit folder. The subsystem's own `adr_template` overrides the inherited value, and its own path resolves in its own unit folder. When the System documentation is out of reach, a skill uses `default` and says so in one line. That note is not a Finding. Records written before this field existed stay valid.

**Effective trackers.** A Subsystem documentation inherits the `trackers` of its System documentation, read through the system pointer like `labels:` and `adr_template`. The subsystem's own entries override the inherited ones per prefix.

Values are read as typed: a quoted `"true"` is not a boolean and a quoted `"1"` is not an integer (CR-SET-02).

**Local record.** Machine-specific values go into `arc42.local.yml` beside the record; git ignores it, and `arc42-setup` adds the ignore entry.

```yaml
system_checkout: ../shop-system   # local checkout of the System documentation's repository
```

`system_checkout` is a path relative to the unit folder (a leading `~` or `~/` means the home folder), used only by a Subsystem documentation whose System documentation sits in another repository. It names a local checkout of that repository, read as it is on disk, whatever branch it has checked out. In a plain setup the system's unit folder is `system.path` in the checkout; a checkout without that folder finds the system missing, as a fetch that finds no such path does. Under Antora the playbook names no repository for the system until a content source leads to it. The checkout comes after the local content sources, which are read where they are, and before any fetch: every remote content source of the playbook is first tried in the checkout, in playbook order, its start paths ([section 2](#2-setup-record), Start paths) resolved there, and the first that leads to the unit with `mode: system` is the system's. From then on, for every lookup of the run (the system, partials, pages), each remote source whose `url` names the same repository as that source, branches ignored, is read from the checkout with its own start paths; the other remote sources are fetched as before. When no remote source leads to the system in the checkout, the system is missing: `<checkout> holds no unit with mode system at the start paths of the playbook's remote content sources`. A `system_checkout` that names no folder is not used, and the next step of the resolution order applies. The System documentation side has no key for local checkouts of its subsystems.

**Schema.** The record's JSON Schema is generated from the tool package's zod schema and shipped for editor validation (ADR 0012). A record that breaks it is CR-SET-02.

**Who writes it.** Any skill that runs the detection procedure (section 3) writes the record once the user has confirmed **all** detected values in one combined proposal. Nothing detected is used unconfirmed. `arc42-check` never writes it.

## 3. Detection procedure

Every skill carries this procedure in its shared reference and runs it when the unit it works on has no `arc42.yml`. It never calls `arc42-setup`.

1. **Find units.** List the folders holding `arc42.yml` under the working directory.
2. **Choose the unit.** One unit: use it. Several: use the unit whose folder contains the file the user named or is working in; otherwise ask, listing units by mode and folder.
3. **No record: recognise arc42.** A folder counts as arc42 when chapter 1 and at least one other chapter are recognisable by heading, either by arc42 chapter number or by the arc42 chapter title in any language. Below that threshold, offer to start a new unit elsewhere with `arc42-setup`; never convert the content (migration is out of scope).
4. **Detect** the format and the chapter map. Mode, site and language are not detected: detection assumes `single-repo`, `plain` and `en`. `arc42-setup` is the source of the real mode, site, language and, for a subsystem, its system pointer; a skill that reads evidence of another value (an `antora.yml`, a German document) proposes it in step 5. `arc42-check`, which asks nothing, continues on the assumed values and tells the user to run `arc42-setup` (CR-SET-01). Under an `antora.yml` it checks nothing before setup and assumes no values: it reports only CR-SET-01, and lists the unit with site `antora` because the `antora.yml` shows it ([check-rules.md](check-rules.md#2-scope-of-a-run), No Setup record).
5. **Confirm once.** Present every value in one proposal, assumed ones marked, for example: "Single-repo documentation (assumed) in `docs/arc42`, AsciiDoc, plain, English. Correct?" Apply the user's corrections.
6. **Write** `arc42.yml` (and `arc42.local.yml` when a local checkout was named).

**Stale record.** When a chapter-map target is missing, the skill detects that one entry again, has the user confirm it, updates the record and continues. Skills never re-detect the whole record silently.

## 4. Chapters per unit

A Single-repo or System documentation is scaffolded with all twelve arc42 chapters plus 1.4 Documentation conventions. A chapter the user removes is `absent` in the chapter map: a gap, never an error (CR-SET-05, info).

A Subsystem documentation:

| Chapter | Status | Rule |
|---|---|---|
| 1 Introduction and goals | **required** | 1.1 Purpose of the subsystem per [skill-arc42-purpose.md](skill-arc42-purpose.md). 1.2 links up to the system quality goals and lists the goal ids this subsystem helps meet (form in [skill-arc42-quality-goals.md](skill-arc42-quality-goals.md)); no own goals. 1.3 per [skill-arc42-stakeholders.md](skill-arc42-stakeholders.md). 1.4 links to the system's 1.4. |
| 2 Constraints | optional | Local additions only. |
| 3 Context and scope | **required** | Own context, showing only Shared elements: sibling subsystems, external Communication partners and the interfaces to them, each linked to its home in the System documentation ([section 7](#shared-elements)). |
| 4 Solution strategy | optional | Local additions only. |
| 5 Building block view | **required** | Opens with a link up to its entry in the system's level-1 list; its own whitebox is numbered locally from level 1. |
| 6 Runtime view | optional | Internal scenarios; cross-subsystem scenarios live in the System documentation. |
| 7 Deployment view | optional | Subsystem deployment; overall infrastructure lives in the System documentation. |
| 8 Cross-cutting concepts | optional | Local additions only. |
| 9 Architecture decisions | optional | Decisions whose scope is this subsystem only. |
| 10 Quality requirements | optional | Quality scenarios only, each under a system goal id listed in this subsystem's 1.2; no quality tree. |
| 11 Risks and technical debt | optional | Local risks. |
| 12 Glossary | optional | Local terms only; a system term is redefined only on purpose (CR-LNK-06). |

Rules across chapters:

- **Single source.** A Subsystem documentation never restates System documentation content. In chapters 2, 4, 8 and 9 it only adds.
- **View chapters.** The System documentation holds the whole context (3), level 1 with the subsystems (5), the end-to-end scenarios (6) and the overall deployment (7). A Subsystem documentation holds its local 5, 6 and 7. A Shared element has its home in the System documentation ([section 7](#shared-elements)).
- **Deviation.** Knowingly deviating from a system-wide constraint or concept is a local ADR in chapter 9 whose *Deviates from* field links the system item. No silent overrides.
- **Where a decision lives.** In the unit whose scope it affects. A decision touching more than one subsystem or a level-1 boundary goes into the System documentation.
- A missing optional chapter is never a finding; a missing required one is CR-SET-04.

## 5. Chapter map and anchors

The chapter map in `arc42.yml` maps each key to *(page, anchor)* or `absent`. `absent` is allowed for every key in every mode, except chapters 1, 3 and 5 of a Subsystem documentation (CR-SET-04). In a System or Single-repo documentation an `absent` chapter is a gap, listed by CR-SET-05 as info. Extra pages that are not arc42 chapters are not mapped. A record written before 1.1 had a key may leave `1.1` out; skills and the check then find 1.1 by its heading (Label `section.1.1`, or the arc42 title in the unit's language) on chapter 1's page, and treat it as `absent` only when no such heading exists. Under Antora the map stays in the record, because `nav.adoc` does not say which page is which chapter.

Anchors are fixed, language-independent English ids. A skill writing into a section of adopted documentation adds the fixed id the first time it writes there and keeps any existing id as an alias, in AsciiDoc the auto-generated id included; how an alias is written is in [section 6](#6-ids) (Anchors).

Chapter anchors, headings and page slugs follow the official arc42 template (its anchors and its file names), so documents built from the template map without renaming. The plugin's own sections (1.1, 1.2, 1.3, 1.4, 10.1, 10.2) have no explicit id in the template and use the anchors below.

| Key | Heading (Label) | Fixed anchor | Page slug |
|---|---|---|---|
| `1` | Introduction and Goals | `section-introduction-and-goals` | `introduction-and-goals` |
| `1.1` | Requirements Overview | `section-requirements-overview` | (in chapter 1) |
| `1.2` | Quality Goals | `section-quality-goals` | (in chapter 1) |
| `1.3` | Stakeholders | `section-stakeholders` | (in chapter 1) |
| `1.4` | Documentation Conventions | `section-documentation-conventions` | (in chapter 1) |
| `2` | Architecture Constraints | `section-architecture-constraints` | `architecture-constraints` |
| `3` | Context and Scope | `section-context-and-scope` | `context-and-scope` |
| `4` | Solution Strategy | `section-solution-strategy` | `solution-strategy` |
| `5` | Building Block View | `section-building-block-view` | `building-block-view` |
| `6` | Runtime View | `section-runtime-view` | `runtime-view` |
| `7` | Deployment View | `section-deployment-view` | `deployment-view` |
| `8` | Cross-cutting Concepts | `section-concepts` | `concepts` |
| `9` | Architecture Decisions | `section-design-decisions` | `architecture-decisions` |
| `10` | Quality Requirements | `section-quality-scenarios` (the template's chapter anchor) | `quality-requirements` |
| `10.1` | Quality Requirements Overview (holds the quality tree) | `section-quality-requirements-overview` | (in chapter 10) |
| `10.2` | Quality Scenarios | `section-quality-scenarios-by-goal` | (in chapter 10) |
| `11` | Risks and Technical Debts | `section-technical-risks` | `technical-risks` |
| `12` | Glossary | `section-glossary` | `glossary` |

1.4 may be its own page linked from chapter 1; its map entry then names that page. In adopted documentation 1.4 may link to an existing conventions page, and skills follow that link.

## 6. Ids

Ids are stable and never reused, also after the item is withdrawn, demoted or superseded.

| Item | Id form | Anchor | Defined in |
|---|---|---|---|
| Stakeholder | readable kebab-case slug of the role (`operator`, `security-officer`), never renamed | `sh-<slug>` | 1.3 |
| Quality goal (ranked or further) | `QG-<n>` | `qg-01` | 1.2, or chapter 10 for further goals |
| A goal's section in chapter 10 | — | `scenarios-qg-01` | chapter 10 |
| A goal's fitness functions | — | `fitness-functions-qg-01` | chapter 10 |
| Quality scenario | `QS-<n>`, local to its unit | `qs-01` | chapter 10 |
| Architecture constraint | `CON-<n>`, numbered across all categories | `con-01` | chapter 2 |
| ADR | `ADR-<n>` by default; an adopted chapter 9 keeps its own `<PREFIX>-<n>` (for example `SYS-014`) | the id in lower case: `adr-01`, `sys-014` | chapter 9 |
| Approach | `SA-<n>` | `sa-01` | chapter 4 |
| Communication partner | the element key | `cp-<key>` | chapter 3 |
| Interface | the element key | `if-<key>` | chapter 3 (to a partner), or the chapter 5 level-1 *Interfaces* table (its home, [section 7](#shared-elements)) |
| Building block, at any level | the element key | `bb-<key>` | chapter 5 |
| Runtime scenario | `RS-<n>` | `rs-01` | chapter 6 |
| Deployment node | the element key | `node-<key>` | chapter 7 |
| Concept | readable kebab-case slug of its name (`idempotent-payment-calls`), never renamed | `concept-<slug>` | chapter 8 |
| Risk item (risk or debt) | `RISK-<n>` | `risk-01` | chapter 11 |
| Glossary term | the term | `term-<kebab-case term>` | chapter 12 |
| Diagram | kebab-case diagram id, unique in its unit; a View diagram's id is `<view>-<key>`: `context-<subject key>`, `context-technical-<subject key>`, `level-1-<subject key>`, `whitebox-<block key>`, `runtime-<short name>`, `deployment-<subject key>` or `deployment-<environment key>` | (rendered file name) | the diagram block |

**Entry kinds.** Every kind of Entry, with what the tool reads it by. The tool declares this table once, and every reader, form, check and the Change summary ask it.

| Entry kind | Anchor prefix | Numbered id | Chapter | Written as | Block role |
|---|---|---|---|---|---|
| Stakeholder | `sh-` | — | 1.3 | a row of the stakeholders table | — |
| Quality goal | `qg-` | `QG-<n>` | 1.2, 10 | a goal block; a row of the 1.2 goal overview; a further goal in 10 | `goal` |
| Architecture constraint | `con-` | `CON-<n>` | 2 | a row of a category table, with its detail block | `constraint` |
| Communication partner | `cp-` | — | 3 | a Partner cell of the interface table | — |
| Interface | `if-` | — | 3, 5 | a row of the chapter 3 interface table or of the level-1 interfaces table | — |
| Approach | `sa-` | `SA-<n>` | 4 | a block | `approach` |
| Building block | `bb-` | — | 5 | a block, at any level | `block` |
| Runtime scenario | `rs-` | `RS-<n>` | 6 | a block | `runtime` |
| Deployment node | `node-` | — | 7 | a row of the deployment nodes table | — |
| Concept | `concept-` | — | 8 | a block | `concept` |
| Decision | `adr-`, or the prefix of an adopted ADR id | `ADR-<n>`, or an adopted `<PREFIX>-<n>` | 9 | a block or an ADR page | `adr` |
| Quality scenario | `qs-` | `QS-<n>` | 10 | a block | `scenario` |
| Risk item | `risk-` | `RISK-<n>` | 11 | a block | `risk` |
| Glossary term | `term-` | — | 12 | a row of the terms table | — |

- **Kind of an anchor.** An anchor names the kind whose prefix opens it. The prefix is matched without case, as an id's prefix is (*Numbers* below), so the alias `QG-01` and the fixed `qg-01` name the same kind. An adopted ADR prefix (`sys-014`) names a Decision only in chapter 9. `section-` opens no Entry.
- **Kind of an anchorless Entry.** A table row without an anchor takes the kind of the table form that holds it, else the one kind of its chapter. A row of a table form whose rows are no Entries (trade-offs, fitness functions, the 1.4 legend and avoid tables, Q42 tags) has no kind, not its chapter's. A column header never names a kind.
- **Kind of a chapter 3 row.** A row of the interface table is the Interface that its Interface cell anchors or links. A row whose Interface cell does neither is the Communication partner of its Partner cell. So a changed partner name is reported as a changed field of its rows.
- **Group anchor.** A heading anchored `scenarios-<goal anchor>` groups the Entries of the goal with that anchor (`scenarios-qg-01` belongs to `qg-01`). Every reader ties a group to its goal by this anchor, never by the heading's title.
- **Block role.** The `arc42-<kind>` role of an Entry written as a block ([section 13](#13-presentation)). An Entry written as a row has a table kind instead.
- **Name.** The Entry kind as the Change summary names it, English in every unit language in v1.

**Element keys.** The View chapters (3, 5, 6, 7) share one key space per unit: a key names one element, whatever its kind, and the same element has the same key in every view and diagram ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2)). The anchor is the kind's prefix plus the key: the key `payment` is `bb-payment` as a block and appears as `payment` in every diagram. Re-parenting a block keeps its key and anchor. A Shared element keeps its key in every unit that shows it ([section 7](#shared-elements)).

**Anchors** of items are lowercase, derived from the id, and never carry the `section-` prefix, which is reserved for chapters and sections. An anchor of adopted documentation (such as `[[QG-01]]`) stays as an alias; the skill adds the fixed anchor the first time it writes the item. An element or concept renamed, merged or split keeps its old anchor as an alias, forever; an alias is checked only for uniqueness. In the same place, the fixed anchor comes first and links use it.

**How an alias is written on a heading.** Every alias must render as an id, or links to it break.

- **Markdown:** each anchor on its own `<a id="…"></a>` line above the heading, the fixed one first. A generator's own heading slug is not affected.
- **AsciiDoc:** exactly one block anchor, the fixed one, on the lines above the heading (an attribute line such as `[.arc42-entry]` may sit between). Every alias is an inline anchor at the start of the title: `=== [[concept-old]][[logging]]Retries`. Asciidoctor keeps only the last block anchor of a block (`[[id]]`, `[[id,text]]`, `[#id]` and `[#id.role]` alike), so a second block anchor drops the first, the fixed one (CR-LNK-11). An inline anchor in a title is not part of the heading's text: chapter recognition, Labels and name comparisons read the title without it.
- **A further goal's heading** in chapter 10 carries two ids and neither is an alias: `scenarios-qg-nn`, its section (the block anchor), and `qg-nn`, the goal's own id (inline at the start of the title in AsciiDoc; the first anchor line in Markdown). Both are checked like any id.
- **Auto-generated ids (AsciiDoc).** A section heading (`==` and deeper) of adopted documentation with no explicit id has the id Asciidoctor generates from its title, unless `sectids` is unset; a page title (`= …`) has none. When a skill first adds the fixed anchor to such a heading, it keeps the generated id as an inline alias, because adding a block anchor replaces it. The skill computes it from the effective `idprefix` and `idseparator`, taking each attribute's value from the first of these that sets it: the playbook's `asciidoc.attributes` set hard (Antora's default), then `antora.yml`'s `asciidoc.attributes` set hard, then the page header, then a value set soft (ending in `@`) in `antora.yml`, then one set soft in the playbook, else Asciidoctor's defaults `_` and `_`. On a plain Site only the page header and the defaults apply. It keeps it always, without searching for links first: links from outside the repository cannot be searched.
- **Table cells** (partners, nodes, terms) are unchanged: the aliases follow the fixed anchor in the cell.

```asciidoc
[[section-quality-goals]]
== [[quality-goals]]Quality Goals
```

Adopted `== Quality Goals` under `idprefix: ''` and `idseparator: '-'`: the fixed anchor above, the generated id `quality-goals` kept inline.

**Numbers.** `<n>` is written with at least two digits (`QG-01`, `QS-01`, `ADR-01`, `SA-01`, `RS-01`, `RISK-01`) and grows past 99 (`QS-100`). Ids are compared by number, so `QG-2` and `QG-02` are the same id; writing both is a collision (CR-QG-02, CR-QS-02). An id in a title, a field, a cell or prose stands on its own: no letter, digit, `_` or `-` directly before or after it (backticks around it are allowed), so `QG-01` and `` `QG-01` `` are ids and `XQG-01`, `QG-01a` and the `qg-01` in `fitness-functions-qg-01` are not. The prefix is matched without case; a fixed anchor is the lower-case form, `qg-<n>`. Adopted documentation keeps its own width (`QG-3` continues with `QG-4`); padding is never rewritten in bulk. The check reads an ADR as a sub-heading of chapter 9 followed by at least one of the ADR form's five fields, or as an ADR page ([section 12](#adr-pages)); its id is the first `<PREFIX>-<digits>` in that heading or page title. ADR ids are compared as prefix and number without case, so `adr-9` and `ADR-09` are the same id.

Ids are unique within their unit only. References across units are always *(document, page, anchor)* (section 7), so `ADR-01` in a System documentation and `ADR-01` in a Subsystem documentation never collide.

"Never reused" is decided over the current document, never over git history: withdrawn goals and scenarios, and closed risk items, stay as tombstones, so their ids remain visible, and a skill's next free id is the highest id present plus one. Skills never delete a tombstone. **Accepted risk:** if a person deletes the tombstone of the highest id, its id can return, and only review catches that.

## 7. Links between units

ADR 0001. Units refer to each other by links only, never by includes. The one exception is the diagram style file (ADR 0006, see [conventions-and-diagrams.md](conventions-and-diagrams.md)).

**Link contract.** Every cross-document reference is stored as *(document, page, anchor)*, using the fixed anchors of section 5 and the ids of section 6, and rendered for the setup:

| Setup | Within one repository | Across repositories |
|---|---|---|
| plain AsciiDoc | relative `xref:` / `link:` to the page and anchor | absolute forge URL on the default branch |
| plain Markdown | relative link `page.md#anchor` | absolute forge URL on the default branch |
| Antora | `xref:<component>:<module>:<page>.adoc#<anchor>[]`, the module left empty for `ROOT` (`xref:system::quality-goals.adoc#qg-01[]`, `xref:system:adr:014-quality-model-q42.adoc[]`) | same |

Under Antora the *page* of a link and of a chapter-map entry is the Antora page id, including its module when that is not `ROOT` (`adr:014-quality-model-q42.adoc`).

**Within a unit.** A link to an anchor on another page of the same unit names that page, in the Site's form: Antora `xref:<page>.adoc#<anchor>[]` (with `<module>:` when the page is in another module), plain AsciiDoc the relative `xref:`, plain Markdown the relative `page.md#anchor`. An AsciiDoc `<<anchor>>` reaches only its own page (CR-LNK-13, [check-rules.md](check-rules.md)).

Links point at the latest version; units are not pinned to each other in v1 (Antora: an xref without a version).

**Direction.**
- Subsystem → System wherever a chapter builds on shared content.
- System → Subsystem only from the chapter 5 level-1 list, one entry per subsystem.

**Finding the System documentation from a subsystem.** The pointer comes from `arc42.yml` (`system:`) in plain setups, or from the playbook's content source under Antora. Skills resolve it in this order and never search the file system:

1. same repository (the pointer's path exists locally);
2. `system_checkout` in `arc42.local.yml`;
3. a read-only fetch through `git` or `gh`.

`arc42-check` uses its own resolution order (see [check-rules.md](check-rules.md#2-scope-of-a-run)).

**Attaching a subsystem.** When the System documentation is writable locally (same repository or local checkout), `arc42-setup` writes the subsystem's chapter 5 level-1 entry and, under Antora, its playbook content source. Otherwise it prints both for the user to add. When the System documentation sits in another repository, on either Site, the skill asks for a local checkout of it and, when the user names one, writes it as `system_checkout` in `arc42.local.yml` with its git-ignore entry; without one, the diagram helpers cannot read the system's style ([tool-package.md](tool-package.md#package), *The system's style, unread*). On the subsystem side, a scaffolded chapter 5 opens with the up-link ([section 12](#chapter-5-level-1-entry-strict)); an adopted chapter 5 without it gets the one-line up-link under its heading on the user's yes ([skill-arc42-setup.md](skill-arc42-setup.md#3-steps)). The plugin opens no pull requests.

**Moving a unit** (ADR 0022). `arc42-setup` Revise offers *move unit*: any unit, a System documentation shell included ([section 8](#8-scaffolding)), moves to another folder or repository. The skill updates every pointer and link to the unit that is in reach: the `system:` pointers of its subsystems, the playbook content sources, the chapter 5 down-links and up-links, and the cross-document links of section 7. In a content source, a literal start path entry ([section 2](#2-setup-record), Start paths) that names the unit's folder is rewritten to the new folder; an entry with a glob, a brace or a `!` exclusion stays as written. When no entry matches the new folder after the move, the skill adds it as a literal entry, the smallest change that keeps the unit published. Pointers and links out of reach are listed in the hand-off. An ADR folder outside the unit folder ([section 12](#adr-pages)) stays where it is on a move within the repository: the skill rewrites `adr_pages` and the chapter 9 links to it. Under Antora the ADR folder lies in the unit's component and moves with it; `adr_pages` stays as written. On a move to another repository it moves along into the unit folder, because it must stay in the unit's repository; every URL of the unit changes on such a move anyway.

**Antora.** `arc42-setup` writes the playbook at the root of the System documentation's repository, with one content source per unit. Playbooks use the `asciidoctor-kroki` extension and the default UI bundle; a content source in the playbook's own repository is written `url: '.'`, quoted. Each subsystem repository gets a preview playbook listing only the System documentation and that subsystem. Down-links to sibling subsystems do not resolve in a preview, and Antora reports them as warnings. **Known limitation:** a push to a subsystem repository does not rebuild the site; rebuild triggers are out of scope.

### Shared elements

ADR 0023. A Shared element has exactly one home, in the System documentation:

| Shared element | Home |
|---|---|
| subsystem | its level-1 entry in the system's chapter 5 (`bb-<key>`) |
| external Communication partner | its row in the system's chapter 3 (`cp-<key>`) |
| interface between them | its `if-<key>` row in the system's chapter 3 table (to a partner) or in its level-1 *Interfaces* table (between subsystems) |
| shared deployment node | its row in the system's chapter 7 (`node-<key>`) |

Every other unit that shows the element uses the same key and the same name, and links to the home. It never defines the element again.

- **A subsystem's name** is the label of its level-1 entry. The subsystem's title (on a plain Site the level-1 heading of the unit's navigation page, `README.<ext>`, where setup writes it; under Antora, the component's `title` in `antora.yml`) and the system's `bb-<key>` label agree. A unit without a navigation page, or an `antora.yml` without `title`, has no title to compare. `arc42-setup` writes both from one name when it attaches a subsystem or scaffolds the shell.
- **An interface's name** is the same in every diagram that shows the interface: as the label of its port, or after `via` on an edge where no port is drawn ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Ports). The data that crosses it (Input and Output, or Data) is written only at the home; a subsystem links to it.
- **A partner only one subsystem knows** still gets its home in the system's chapter 3. Until it has one, the check warns; the system's *from subsystems* round offers it.
- **Renames happen only at the home.** `arc42-views` then offers the same rename in every subsystem in reach, keeps the old anchor as an alias, and lists the subsystems out of reach in its hand-off. A renamed level-1 entry also renames the subsystem's title, which `arc42-setup` writes in that subsystem (hand-off). A subsystem's own anchor for an element the system promotes is replaced by the home link and not kept as an alias.

Rules: see [check-rules.md](check-rules.md) (CR-VIEW): an element that differs from its home is an error; an element with no home yet is a warning; both are undecided (CR-LNK-08) while the System documentation is out of reach.

## 8. Scaffolding

`arc42-setup` scaffolds a new unit. It proposes the folder `docs/arc42/` (Single-repo documentation) or `docs/<unit-name>/` (System or Subsystem documentation); the user may change it.

It creates one page per chapter:

| Setup | Pages | Navigation |
|---|---|---|
| Antora | `modules/ROOT/pages/index.adoc` for chapter 1 (the component's start page), `modules/ROOT/pages/<page-slug>.adoc` for the others | `modules/ROOT/nav.adoc`, plus `antora.yml` |
| plain | `NN-<page-slug>.<ext>` (`NN` = two-digit chapter number, `ext` = `adoc` or `md`) | `README.<ext>` in the unit folder, listing the chapters in order; GitHub shows it when the folder is opened |

A single-file layout is never scaffolded, but an existing one can be adopted through the chapter map. Every chapter is scaffolded; the user deletes what they do not want. A deleted page is a stale chapter-map entry: the next skill re-detects that entry and records `absent` once the user confirms.

**Page form** (strict: the marker decides *Not yet written*). Each page holds the fixed anchor, the heading Label, the `arc42:not-yet-written` marker, one visible line holding the Label `chapter.not-yet-written` ("Not yet written."), and the help text as a source comment. The help text comes from `shared/arc42-cc-by-sa/<lang>/help.md` (CC BY-SA), one section per chapter-map key; 1.4's help is plugin-written (MIT), in `shared/companion/help-1.4.md`. Only chapter-map keys get headings: the help of template sub-sections without a key (3.1, 3.2) is folded into the chapter's help. The fill-in forms of section 12 are written inside a comment as well. No rendered placeholder prose.

AsciiDoc:

```asciidoc
[[section-context-and-scope]]
== Context and Scope

// arc42:not-yet-written
Not yet written.

// Context and scope delimits your system from all its communication partners
// (neighbouring systems and users). …
```

Markdown:

```markdown
<a id="section-context-and-scope"></a>
## Context and Scope

<!-- arc42:not-yet-written -->
Not yet written.

<!--
Context and scope delimits your system from all its communication partners
(neighbouring systems and users). …
-->
```

Antora: the fixed anchor stands above the page title (`=`); sections 1.2–1.4 and 10.1–10.2 are `==` headings on their chapter's page. The anchor on a page title is not rendered under Antora (pages are embedded, as for ADR pages), and a link to it still opens the page; skills keep writing it, because the check and the chapter map read it.

**Heading levels.** Chapters are headings at the Site's chapter level (level 2 on a plain Site, the page title under Antora). Mapped sections sit one level below their chapter. An Entry heading sits one level below the heading that holds it: the chapter heading, or in chapters 1 and 10 the mapped section or group heading (a 1.2 goal block under 1.2, a 10.2 `QG-nn` group under 10.2); so an ADR is `==` under Antora and `###` on a plain Markdown Site. The blocks of a refined whitebox go one level deeper still. A level is never skipped: Asciidoctor warns on a section title out of sequence, and Markdown lint on a skipped level (MD001). Readers decide by relative levels, never by an absolute one.

**Subsystem up-link stub** (default). In a Subsystem documentation each optional chapter starts with a one-line stub that the user may delete, written as `label:subsystem.system-documentation: [label:chapter.N](…)`:

```markdown
System documentation: [Architecture Constraints](https://github.com/example/shop-system/blob/main/docs/system/02-architecture-constraints.md#section-architecture-constraints).
```

Chapters 1, 3 and 5 get no stub; chapter 5 opens with its up-link instead ([section 12](#chapter-5-level-1-entry-strict)).

**Also written by `arc42-setup`:** the 1.4 Documentation conventions section and the default guides if the user accepts them ([conventions-and-diagrams.md](conventions-and-diagrams.md)), with `site.presentation: styled` the entry stylesheet and its install hook ([conventions-and-diagrams.md](conventions-and-diagrams.md#9-entry-stylesheet)), the forms of section 12 as fill-in templates (the chapter 9 form keeps every field row, each with a hint saying when it is written, so the user deletes the rows that stay empty), the Antora playbooks (section 7), and on request one line in `AGENTS.md` or `CLAUDE.md` naming the units and their Setup records.

**System documentation shell** (ADR 0022). When `arc42-setup` starts a Subsystem documentation and no System documentation exists, it offers to scaffold one: in the same repository by default, or wherever the user picks. The shell is a normal System documentation unit (`mode: system`, its own `arc42.yml`) with every chapter Not yet written, except one entry: the subsystem's level-1 entry in the shell's chapter 5, in the strict form of [section 12](#chapter-5-level-1-entry-strict) (name, anchor, down-link). The subsystem's `system:` pointer and chapter 5 up-link point at the shell, so every link resolves and no Check rule changes; the shell's empty chapters are info gaps (CR-SET-07). The shell's 1.1 stays Not yet written: the Why gate applies to the unit being worked on. The shell moves later like any unit (*move unit*, [section 7](#7-links-between-units)).

## 9. Not yet written

ADR 0013, amended by ADR 0019. A section is in one of three states: **Not yet written**, **Not applicable**, or written. Written content may hold **Open points**. All three gap forms stay visible to readers.

A chapter whose page carries the marker `arc42:not-yet-written` (AsciiDoc `// arc42:not-yet-written`, Markdown `<!-- arc42:not-yet-written -->`) and no content is **Not yet written**. Content is anything beyond the heading, anchors, comments, the visible `chapter.not-yet-written` line and, in a subsystem, the up-link stub; AsciiDoc attribute lines and the official template's `ifdef::arc42help[]` blocks are not content either ([check-rules.md](check-rules.md#5-not-yet-written-and-adopted-chapters)).

- `arc42-setup` writes the marker and the visible line on every page it scaffolds. Every skill removes both when it first writes content into that chapter. Writing into a section removes that section's marker and the marker of every mapped section around it on the same page: writing into 1.2, 1.3 or 1.4 also removes chapter 1's, writing into 10.1 or 10.2 also removes chapter 10's.
- A page with the marker **and** content counts as written: its content rules run, and CR-SET-09 reports the leftover marker as a warning.
- A page without the marker counts as written. When `arc42-setup` adopts a document, it offers to add the marker to chapters that hold only official-template help (`ifdef::arc42help[]` blocks), on the user's yes.

- Content rules skip it. `arc42-check` lists such chapters in one info line per unit (CR-SET-07).
- Required chapters (CR-SET-04) must exist but may be *Not yet written*.
- Skills write only the chapters they were called for. A hand-off may mention another chapter once, as an option.

### Not applicable

**Strict.** A section the team has reached and leaves empty on purpose carries the marker `arc42:not-applicable` (AsciiDoc `// arc42:not-applicable`, Markdown `<!-- arc42:not-applicable -->`) under its heading, followed by one visible line: the Label `chapter.not-applicable` ("Not applicable"), a colon, and the reason. The reason names a fact about this system and holds at least one anchor: a link, an id or a glossary term.

```asciidoc
[[section-deployment-view]]
== Deployment View

// arc42:not-applicable
Not applicable: the shop runs as one process inside the xref:context-and-scope.adoc#cp-hosting-partner[Hosting partner]'s platform, which deploys it; see xref:architecture-constraints.adoc#con-02[CON-02].
```

```markdown
<a id="section-deployment-view"></a>
## Deployment View

<!-- arc42:not-applicable -->
Not applicable: the shop runs as one process inside the [Hosting partner](03-context-and-scope.md#cp-hosting-partner)'s platform, which deploys it; see [CON-02](02-architecture-constraints.md#con-02).
```

- The marker goes on a chapter-map key's section, or on the optional section 3.2 Technical context ([section 12](#chapter-3-interface-strict)).
- Content rules skip a Not applicable section as they skip a Not yet written one.
- Optional topics a unit does not need (an unused chapter 8 concept, an unused sub-section) are deleted, never marked. A Subsystem documentation leaves out an optional chapter (`absent`) instead of marking it.
- Rules: see [check-rules.md](check-rules.md) (CR-BP): a Not applicable section without an anchored reason is a warning.

### Open point

**Strict.** Something in a written section that the user cannot decide yet carries the marker `arc42:todo` at the place it concerns, followed by one visible line: the Label `open-point.lead` ("Open point"), a colon, and a short description of what is left.

```asciidoc
// arc42:todo
Open point: which team owns the contract with the payment provider is not decided.
```

```markdown
<!-- arc42:todo -->
Open point: which team owns the contract with the payment provider is not decided.
```

- Every stage a skill leaves `open` is an Open point. Where a field's own form allows the value `open` (a scenario's State `open: <what it waits on>`, a goal's Headline measure), that value is the Open point and carries no marker. Everywhere else, such as a missing Why or Limits of a concept, the skill writes the marker form in the place of the missing text.
- **Inside a table cell or a field** the marker cannot stand on a line of its own. In Markdown it stands inline at the start of the cell, before the visible text: `| Code | <!-- arc42:todo --> Open point: where the audit code will live is not decided |`. In AsciiDoc it is a comment line directly above the row or the field entry, and the cell or field holds the visible text. **Inside a paragraph with a bold lead word** (an ADR body part, a concept's *Why*, a risk item's *Consequence*), the Open point follows the lead word: `**Context.** <!-- arc42:todo --> Open point: …` in Markdown; in AsciiDoc the comment line stands above the paragraph. **Inside a list item** (one option of an ADR's options list, in any ADR template), the item keeps its own text, and the Open point follows it after a dash, the same visible text in both formats: `- *Nightly batch export* — <!-- arc42:todo --> Open point: why it was rejected.` in Markdown; in AsciiDoc the comment line stands directly above the item, with no blank line, so the list continues. **On a later line of a field, list item or paragraph** that has text of its own, the `// arc42:todo` line stands in AsciiDoc directly above the `Open point:` line, inside the block: Asciidoctor drops a line comment without splitting the paragraph.

  ```asciidoc
  Background:: ISOBUS is the standard between tractors and implements, …
  A real tractor terminal at the stand shows …
  // arc42:todo
  Open point: link the ISOBUS parts … once it exists.
  ```

  Its line, chapter and text are read as for any marker (below), so `todos` and CR-BP-09 list and count it like any other.
- **Fields that are never an Open point.** A field the check reads for an id, a date or a closed set of values (an ADR's *Winning goal*, *Date* and *Work items*, a risk item's *Work items*, a constraint's *Negotiable*) is never written as an Open point: when its value is unknown, the field is left out, or the skill asks for it once more at the end of the Entry and leaves it out on no answer.
- **A section whose only content is Open points** is written and in plugin form: its form holds no Entry yet. A skill may write a chapter's first Open point before its first Entry, for example a subsystem's chapter 10 intent while the system has no goal (ADR 0022).
- **Where an Open point sits.** Its chapter is the innermost chapter-map section that holds the marker (`1.2`, not `1`); its line is the marker's line. An inline marker (Markdown, in a cell or after a lead word) has its visible line on its own line: the text after the marker. A marker on a line of its own searches the lines after it, up to the first of: a blank line, the next `arc42:todo` marker, or the start of the next table row or field entry after the first line (the line of a row's first cell, an AsciiDoc `term::` entry, a Markdown `- **Label:**` item). Its visible line is the first searched line that carries the `open-point.lead` Label and its colon; with no such line, it is the first non-blank line after the marker. So a marker above a field whose Open point is a later line of that field still reads that line, and never a line of the next row or field. Its text is the visible line after the Label and its colon, or the whole visible line when it lacks the Label.
- **Text without markup.** Markup that wraps the Label or the whole visible line is not part of the text: an AsciiDoc role span `[.x]#…#`, a bare `#…#`, and emphasis `*…*`, `**…**`, `_…_`, `__…__`, in AsciiDoc and Markdown alike. A Label inside such a wrapper still counts as the Label: `[.x]#Open point:# link …`, `[.x]#Open point: link …#` and `*Open point:* link …` each have the text "link …". Markup inside the description (links, code, emphasis on a word) stays as written.
- `arc42-companion todos` lists the Open points of every unit in reach ([tool-package.md](tool-package.md)). Skills offer to continue the Open points in their own chapters first.
- A bare `TODO`, `TBD`, `FIXME` or "N/A" without its marker is a placeholder. Rules: see [check-rules.md](check-rules.md) (CR-BP).

## 10. Language and Labels

v1 ships English Labels only, from `shared/arc42-cc-by-sa/en/`. Skills and templates refer to Labels by key; adding a language is adding one folder `shared/arc42-cc-by-sa/<lang>/`. A key missing in a language falls back to English; `arc42-check` reports each fallback in a non-English unit (CR-SET-08).

**Label files.** One YAML file per language, `shared/arc42-cc-by-sa/<lang>/labels.yml`: a flat map from key to text. Keys are dotted `<area>.<name>`, lowercase kebab-case (`chapter.10`, `section.1.4`, `quality-goals.rules`, `scenario.environment`, `stakeholders.major`, `writing.avoid.word`). `en/labels.yml` defines which keys exist; every fixed text in a strict form has a key there. A key is never renamed, because `labels:` overrides in Setup records refer to it. In a text, `{link}` and `{count}` mark where a skill inserts a link or a number (translations keep them), and `*word*` marks emphasis, which a skill writes in the unit's format. Machine markers (`arc42:not-yet-written`, `arc42:not-applicable`, `arc42:todo`, `arc42:ignore`, `arc42:style`, "Generated by arc42-companion tree"), the literal values of fields (`accepted`, `High`, `usage`, `open`, `withdrawn`, …) and the `arc42-*` presentation classes ([section 13](#13-presentation)) are not Labels: they stay as written in every language. Labels are matched without case. Skills read the files through their `references/arc42/` copy; the package build includes the same files from the repository, so the check parses strict forms and decides CR-SET-08 from the same source.

**Documents not in English (best effort).** `language` records the detected language. Skills keep the document's existing headings, write prose in its language, and ask once for each Label the document lacks, storing the answer under `labels:` keyed by Label key. A Subsystem documentation reads its system's `labels:` and keeps none of its own.

**Q42 tags** are English by default. Translated tags are recorded only in the chapter 12 Q42 tags table of the System documentation (or Single-repo documentation), never in the record (section 12). Skills use the table when they find it; v1 has no flow that offers translation.

## 11. Adopted documentation

- Skills work inside an existing arc42 document using its Setup record; existing headings and page names stay.
- **Existing diagrams** (PlantUML, Mermaid, images, D2 without the Diagram guide's style) stay as they are. New diagrams are always D2. An existing diagram is converted only when its content must change and the user agrees. Unstyled D2 gets the style classes when it is edited. `arc42-check` lists them as info (CR-STY-07).
- A chapter not in plugin form yields one info finding naming the skill whose Sharpen mode converts it (CR-SET-06), not a pile of parse errors.

## 12. Forms

**Field syntax.** Every form writes its fields in one of two syntaxes, and the check reads a field only in its form's syntax, both to recognise the form (CR-SET-06) and to parse it:

- **Field block** (the fields of an Entry: an ADR, a quality goal block, a quality scenario, a risk item, a block or runtime entry): in Markdown a field table, a two-column table whose header row is empty, the field name in the first column; in AsciiDoc a description list, `Name:: value`.
- **Label line** (1.1's stages, a subsystem's 1.1 system line and chapter 5 up-link, a constraint's detail block): a line that opens with the Label and its colon, `**Success:** …` in Markdown, `Success:: …` in AsciiDoc.

A field written in the other syntax is not read, so a chapter that holds its Entry fields only as Label lines is not in plugin form, and Sharpen restructures it.

The forms of chapters 3–9, 11 and 12, written by their owning skills (ADR 0021): `arc42-views` (3, 5, 6, 7), `arc42-decisions` (4, 9), `arc42-concepts` (8), `arc42-risks` (11) and `arc42-glossary` (12). `arc42-setup` scaffolds them as fill-in templates inside the help comment. A chapter not in its form is CR-SET-06.

Each form names which fields are **strict** (the check reads them) and which are **required by the Refinement order**: the check does not read those, and a skill that cannot get the fact writes an Open point in their place ([section 9](#open-point)). Field names are Labels; the Label key is given with each new field. An Entry heading sits one level below the heading that holds it ([section 8](#8-scaffolding), *Heading levels*). The AsciiDoc examples are Antora pages and carry the presentation roles of [section 13](#13-presentation); Markdown carries none. The examples use one constructed system, a web shop with the subsystems Ordering and Payment.

Every diagram in these forms follows [conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), including the legend link under it, unless the 1.4 it would link to is recorded `absent` ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file), No 1.4, no legend link); the examples leave the style block and the legend link out.

### Chapter 3 interface (strict)

Under the chapter heading: the context diagram (diagram id `context-<subject key>`, the first D2 diagram of the chapter above the 3.2 sub-heading), its Notation line ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)), then one table, one row per interface with a Communication partner (ADR 0023). The interface table is what the check recognises as the chapter's strict form (CR-SET-06).

| Column | Label | Strict | Holds |
|---|---|---|---|
| Partner | `context.partner` | yes | in the partner's first row, its anchor `cp-<key>` and its name (the first anchor in the cell is the fixed one, later ones are aliases); in each further row, a link to that anchor with the same name |
| Interface | `context.interface` | yes | the interface's anchor `if-<key>` and its name; `—` when no partner of the system has a named interface |
| Started by | `context.started-by` | yes | who starts the interaction: the partner's name as in this row, or the system's name (the first line of the subject's label) |
| Input | `context.input` | yes | what the system receives over this interface, replies and callbacks included; `—` for nothing |
| Output | `context.output` | yes | what the system sends over this interface, replies and callbacks included; `—` for nothing |

- **One interface** stands for one purpose or contract with one partner, and carries traffic both ways. It is named after its purpose, never after its data or its direction ("Card payment", not "Payment result"). A reply or a callback that belongs to a call stays in the same interface, also when the partner opens the connection for it. When each side starts something for its own purpose, those are two interfaces. The callback rule is the plugin's own convention; sources differ on it.
- **Who has one.** Every external system has at least one named interface. A person has one too ("Storefront", "Admin console") as soon as any partner of the system has one.
- **Drawn.** One row is one port on the subject and one edge at that port, from the side that Started by names ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Ports). Input and Output never decide an arrow. A row without a named interface is an edge between the partner and the subject. Every partner's key is a shape in the context diagram, and every partner shape in it has a row.
- **Order.** The rows of one partner stand together. When its first row goes, the `cp-` anchor moves to the row that is now the first.
- **Started by** is what the architect says. It is never derived from an existing arrow, because an arrow drawn before may show the data flow.
- **Not named yet.** The Interface cell holds an Open point and no anchor. No name is invented.
- **Several partners at one interface**, such as a public API, get one row and one interface each, named after what that partner uses it for. A role that covers them ("API client") is one partner.
- **A subsystem's row.** In a Subsystem documentation, a Partner cell may hold a home link to the system's `cp-` anchor (or, for a sibling subsystem, its `bb-` anchor) instead of an anchor of its own, and an Interface cell links the home `if-` anchor the same way; the link's key is the key. In a row whose Interface cell is a home link, Input and Output stay empty: the data is written only at the home ([section 7](#shared-elements)), which that link opens. Started by names the partner or the subsystem and agrees with the home (CR-VIEW-01).
- **The former form.** A table without the column Started by, with one row per partner and an optional Interface column, is still recognised and read. It is one CR-VIEW-14 finding until `arc42-views` next writes the chapter.
- **Default, not read:** why a partner is one, where Input and Output do not make it plain; risks of an interface go to chapter 11 through `arc42-risks`, never into this table.
- **3.2 Technical context** is optional: the channel of each interface (protocol, network), written only with the *channel* stage. It is a sub-heading with the Label `context.technical-context` ("Technical Context"), then an `Interface | Channel` table (Labels `context.interface`, `context.channel`) whose Interface cells link the `if-` anchors of the interface table, adding no anchor: arc42's technical context maps the domain inputs and outputs to channels, and two interfaces with one partner can use two. A partner without a named interface is linked by its `cp-` anchor instead. A unit that does not need 3.2 leaves it out, or keeps its heading marked Not applicable ([section 9](#not-applicable)).
- **Technical context diagram** (optional): under the 3.2 sub-heading, above its table, one D2 diagram (diagram id `context-technical-<subject key>`) and its Notation line. It reuses the keys of the interface table: the subject, its ports and each partner carry the key, label and class they have in the context diagram (CR-STY-14, CR-STY-24). A channel may label an edge, as the technology in parentheses of the edge label ([conventions-and-diagrams.md](conventions-and-diagrams.md#8-shared-references-for-drawing)). *Drawn* holds as for the context diagram: the partner of every 3.2 row is a shape in it, and every partner shape in it has a row there.
- Rules: see [check-rules.md](check-rules.md) (CR-VIEW).

```asciidoc
[.arc42-table.arc42-partner,cols="2,2,2,3,3", options="header"]
|===
| Partner | Interface | Started by | Input | Output
| [[cp-customer,Customer]]Customer | [[if-storefront,Storefront]]Storefront | Customer | orders, cancellations | order status, receipts
| [[cp-payment-provider,Payment provider]]Payment provider | [[if-card-payment,Card payment]]Card payment | Shop | payment results | card payment requests
| <<cp-payment-provider,Payment provider>> | [[if-disputes,Disputes]]Disputes | Payment provider | chargeback notices | proof of delivery
|===
```

```markdown
| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders, cancellations | order status, receipts |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Shop | payment results | card payment requests |
| [Payment provider](#cp-payment-provider) | <a id="if-disputes"></a>Disputes | Payment provider | chargeback notices | proof of delivery |
```

The context diagram of this table, the style left out:

```d2
customer: "Customer\nbuys goods" {class: actor}
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
  if-disputes: "Disputes" {shape: port}
}
payment-provider: "Payment provider\nsettles card payments" {class: external}
customer -> shop.if-storefront: "places and cancels orders (HTTPS)" {class: flow}
shop.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
payment-provider -> shop.if-disputes: "reports a chargeback (REST)" {class: flow}
```

A row of Payment's own chapter 3, a Subsystem documentation:

```markdown
| [Payment provider](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#cp-payment-provider) | [Card payment](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#if-card-payment) | Payment | | |
```

### Chapter 4 Approach (strict)

ADR 0024. One block per Approach; the headings are the overview, so the chapter has no intro sentence and no summary table.

- **Heading:** `SA-<n> <the approach>` with the anchor `sa-<n>`. Strict.
- **Why:** the first paragraph, one sentence naming the mechanism. Required by the Refinement order.
- **Field line** (strict), one line, the two fields separated by ` · `:
  - *Serves* (Label `approach.serves`): links to QG ids in 1.2 or CON ids in chapter 2, with the goal's or constraint's name as link text. Only ids that exist.
  - *Details* (Label `approach.details`): links into chapter 5, 8 or 9. A linked ADR whose Status is not `accepted` is followed by its Status word.
- **Order:** by the best-ranked goal served, then by id; Approaches that serve only constraints come last.
- An Approach with no home in 5, 8 or 9 is not written as a block: it becomes a `proposed` ADR first, or an Open point.
- Rules: see [check-rules.md](check-rules.md) (CR-SOL).

```asciidoc
[#sa-01.arc42-entry.arc42-approach]
== SA-01 Charge cards only through the payment provider's hosted page

Card data goes from the customer's browser straight to the provider, so no shop component ever stores or sees a card number.

[.arc42-fieldline]
_Serves_: xref:index.adoc#qg-04[Secure payment data] · _Details_: xref:architecture-decisions.adoc#adr-03[ADR-03], xref:building-block-view.adoc#bb-payment[Payment]

[#sa-02.arc42-entry.arc42-approach]
== SA-02 Confirm orders from the provider's webhook, never from the browser redirect

A lost redirect then delays nothing: the order is confirmed when the provider reports the payment.

[.arc42-fieldline]
_Serves_: xref:index.adoc#qg-02[Availability] · _Details_: xref:architecture-decisions.adoc#adr-05[ADR-05] proposed
```

```markdown
<a id="sa-01"></a>
### SA-01 Charge cards only through the payment provider's hosted page

Card data goes from the customer's browser straight to the provider, so no shop component ever stores or sees a card number.

*Serves*: [Secure payment data](01-introduction-and-goals.md#qg-04) · *Details*: [ADR-03](09-architecture-decisions.md#adr-03), [Payment](05-building-block-view.md#bb-payment)
```

### Chapter 5 whitebox (default)

Each whitebox (the system's, and the one of each refined block) holds its D2 diagram and the Notation line under it, then one paragraph led by the Label `building-block.why-split` ("Why this split"): why the parts are cut this way. Required by the Refinement order. Then one entry per contained block, in the form below.

**The whitebox diagram** has the diagram id `level-1-<subject key>` at level 1 (the first D2 diagram of chapter 5) and `whitebox-<block key>` for a refined block. Its scope is one container with class `boundary`, keyed by the key the scope has in the view above (the subject key of chapter 3 at level 1, the block key for a refined block). The blocks sit inside it.

- **Chapter 3 interfaces** are ports on the container's border, with the key and label they have in the context diagram ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Ports): all of them at level 1, and those the block handles in a refined block's whitebox. Each port has one edge without a label to every block that handles the interface, in the direction of the context diagram.
- **Partners behind a port** are not drawn again, people included. The reader gets from the block's *Interfaces* field to the interface's row in chapter 3, which names the partner. A partner whose row has no named interface sits outside the container, with its chapter 3 key, label and class, and its edges end on a block.
- **Neighbouring blocks** of a refined block sit outside its container.
- Every edge ends on a block, a port or a partner, never on the container itself.
- With a port on it, the diagram sets `direction: right` for the board and for the container, so the ports stand on the left and right.

**Levels.** The level-1 blocks are the `bb-` entries at the shallowest heading level that holds a `bb-` entry in the chapter. A block is refined when `bb-` entries one heading level deeper follow it before the next entry of its own level.

```markdown
**Why this split.** Payment is separate because only it handles payment data, which keeps the audit scope of [Secure payment data](01-introduction-and-goals.md#qg-04) to one team.
```

The level-1 diagram of the shop, the style left out:

```d2
direction: right
shop: "Shop\nsells goods to customers" {
  class: boundary
  direction: right
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
  if-disputes: "Disputes" {shape: port}
  ordering: "Ordering\ntakes and tracks orders" {
    class: block
    if-order-payment: "Order payment" {shape: port}
  }
  payment: "Payment\ntakes card payments" {
    class: block
    if-order-payment: "Order payment" {shape: port}
  }
  if-storefront -> ordering: {class: flow}
  ordering.if-order-payment -> payment.if-order-payment: "requests payment" {class: flow}
  payment -> if-card-payment: {class: key}
  if-disputes -> payment: {class: flow}
}
```

Ordering and Payment each have their own documentation, so the interface between them is a port on both. The same port is on the border of each one's own context diagram.

### Chapter 5 level-1 interfaces (strict)

The level-1 whitebox holds one *Interfaces* table, one row per interface between its blocks. It is the home of these interfaces ([section 7](#shared-elements)); a Subsystem documentation links to a row and never restates its Data.

| Column | Label | Holds |
|---|---|---|
| Interface | `interfaces.interface` | the interface's anchor `if-<key>` and its name, after its purpose as in chapter 3 |
| Started by | `interfaces.started-by` | the key of the block that starts the interaction, linked to its `bb-` entry |
| With | `interfaces.with` | the key of the other block, linked to its `bb-` entry |
| Data | `interfaces.data` | what crosses the interface, in both directions |

An interface to a Communication partner has its row only in chapter 3. The block that handles it links that row in its *Interfaces* field. A table with the columns From and To instead of Started by and With is the former form: it is read, and it is one CR-VIEW-14 finding until `arc42-views` next writes the chapter, because From named the block that sends. The Labels `interfaces.from` and `interfaces.to` stay in the label files, only to recognise that form. Rules: see [check-rules.md](check-rules.md) (CR-VIEW).

```asciidoc
[.arc42-table.arc42-interface,cols="2,1,1,3", options="header"]
|===
| Interface | Started by | With | Data
| [[if-order-payment,Order payment]]Order payment | <<bb-ordering,ordering>> | <<bb-payment,payment>> | order id and amount; paid amount and result
|===
```

```markdown
| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-order-payment"></a>Order payment | [ordering](#bb-ordering) | [payment](#bb-payment) | order id and amount; paid amount and result |
```

### Chapter 5 level-1 entry (strict)

Fields:

| Field | Label | Strict | Holds |
|---|---|---|---|
| name and anchor | — | yes | the heading, with the anchor `bb-<key>` |
| *Responsibility* | `building-block.responsibility` | yes | what the block is for, in one or two sentences |
| *Interfaces* | `building-block.interfaces` | no | links to the `if-` entries the block provides or uses, every interface whose port it has an edge to at level 1 among them (CR-VIEW-15); a `cp-` entry only for a partner without a named interface |
| *Code* | `building-block.code` | read when present | the block's code location: a path relative to the repository root |
| *Subsystem documentation* | `building-block.subsystem-documentation` | yes, when present | the down-link to the block's Subsystem documentation |

Read by CR-LNK-03, CR-LNK-04 and the CR-VIEW rules ([check-rules.md](check-rules.md)). An entry written before *Responsibility* existed, or by `arc42-setup` when it attaches a subsystem or scaffolds the shell (name, anchor and down-link only), stays in form; `arc42-views` adds the Responsibility when it refines the block.

AsciiDoc:

```asciidoc
[#bb-payment.arc42-entry.arc42-block]
== Payment

[horizontal.arc42-fields]
Responsibility:: Takes card payments for orders and reports each result to Ordering.
Interfaces:: xref:context-and-scope.adoc#if-card-payment[Card payment], xref:context-and-scope.adoc#if-disputes[Disputes], <<if-order-payment,Order payment>>
Subsystem documentation:: xref:payment::index.adoc#section-introduction-and-goals[Payment]
```

Markdown:

```markdown
<a id="bb-payment"></a>
### Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |
| Interfaces | [Card payment](03-context-and-scope.md#if-card-payment), [Disputes](03-context-and-scope.md#if-disputes), [Order payment](#if-order-payment) |
| Subsystem documentation | [Payment](https://github.com/example/payment/blob/main/docs/payment/01-introduction-and-goals.md#section-introduction-and-goals) |
```

A subsystem's chapter 5 opens with the up-link to this entry:

```markdown
Level-1 entry in the System documentation: [Payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#bb-payment).
```

### Chapter 5 refined block (strict)

A block refined into a whitebox of its own carries one more field, *Why refined* (Label `building-block.why-refined`, strict): why this block is worth a deeper level. Its whitebox follows its entry, and the blocks inside use the level-1 entry form one heading level deeper. Rules: see [check-rules.md](check-rules.md) (CR-VIEW): a refined block without *Why refined* is a warning.

```markdown
<a id="bb-ordering"></a>
### Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |
| Code | `services/ordering/` |
| Why refined | Order state changes come from three sources (customer, provider webhook, warehouse), and their races are where most defects were found. |
```

### Chapter 6 runtime scenario (strict)

One block per selected scenario. A runtime scenario is a heading that opens with `RS-<n>` or carries the anchor `rs-<n>`; the next id is the highest RS id of the chapter plus one.

| Field | Label | Strict | Holds |
|---|---|---|---|
| id and anchor | — | yes | the heading `RS-<n> <scenario>`, with the anchor `rs-<n>` |
| *Why kept* | `runtime.why-kept` | yes | the criterion it was selected by, or the QG or QS ids it shows |
| sequence diagram | — | yes | one D2 sequence diagram, `layout: sequence` (diagram id `runtime-<short name>`) whose actors are element keys of chapters 3 and 5, each with the label and class of its home diagram copied exactly (CR-STY-14), then the Notation line |
| steps | — | no | a numbered list, only for what the diagram cannot show |
| partial-scenario note | — | no | one line naming what the scenario leaves out, when it shows only part of a flow |

Rules: see [check-rules.md](check-rules.md) (CR-VIEW): an unknown actor key, or a missing *Why kept*, is a warning.

```asciidoc
[#rs-01.arc42-entry.arc42-runtime]
== RS-01 Checkout when the provider's webhook arrives late

[horizontal.arc42-fields]
Why kept:: Shows how xref:index.adoc#qg-02[QG-02] holds while the provider is slow (xref:quality-requirements.adoc#qs-03[QS-03]).

[d2,runtime-late-webhook]
----
include::partial$diagram-style.d2[]
checkout: "Checkout when the webhook arrives late" {
  layout: sequence
  customer: "Customer\nbuys goods online" { class: actor }
  ordering: "Ordering\ntakes and tracks orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
  payment-provider: "Payment provider\nsettles card payments" { class: external }
  customer -> ordering: "submits order via Storefront (HTTPS)"
  ordering -> payment: "requests payment via Order payment"
  payment -> payment-provider: "creates hosted payment via Card payment (REST)"
  payment-provider -> payment: "reports result (webhook, up to 10 min late)"
  payment -> ordering: "confirms payment"
  ordering -> customer: "sends receipt"
}
----
```

```markdown
<a id="rs-01"></a>
### RS-01 Checkout when the provider's webhook arrives late

| | |
|---|---|
| Why kept | Shows how [QG-02](01-introduction-and-goals.md#qg-02) holds while the provider is slow ([QS-03](10-quality-requirements.md#qs-03)). |
```

The Markdown diagram is the same D2 in a fenced block ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2)).

### Chapter 7 deployment node (strict)

One table per environment that has a diagram, one row per node, under the environment's deployment diagram and its Notation line. The node table is what the check recognises as the chapter's strict form, in every mode.

| Column | Label | Strict | Holds |
|---|---|---|---|
| Node | `deployment.node` | yes | the node's anchor `node-<key>` and its name; a later anchor in the cell is an alias |
| Runs | `deployment.runs` | yes | links to the `bb-` anchors of the blocks deployed there, comma-separated |
| Why | `deployment.why` | yes | why these blocks run on this node |

- **Environments.** The first environment written is the reference: it stands directly under the chapter heading, led by a caption line naming it. Each further environment gets its own heading one level below the chapter heading, named after the environment, with no anchor, and its first line names the criterion it was picked by. It lists only how it differs, one line per difference starting with the node's link (a node added, removed or sized differently); it gets its own diagram and table only when its structure differs. A node already defined in the chapter keeps its one row: a further environment's table links that row instead of defining a second anchor.
- **The deployment diagram** has the diagram id `deployment-<subject key>` for the reference and `deployment-<environment key>` for a further environment with a structure of its own. Each node is a container with class `node`; the blocks that run there sit inside it with their chapter 5 key, label and class; partners sit outside every node. Edges run from node to node (or between a node and a partner), from the side that starts the interaction, as in chapters 3 and 5. When the other side opens the connection, the label says so ("delivers picking lists, fetched by the warehouse (SFTP)"). An edge that crosses a named interface names it after `via`.
- **Default, not read:** a node's quality features (size, redundancy), where a scenario depends on them.
- Rules: see [check-rules.md](check-rules.md) (CR-VIEW): an unknown *Runs* key, or a level-1 block that runs on no node, is a warning.

```asciidoc
[.arc42-table.arc42-node,cols="2,3,4", options="header"]
|===
| Node | Runs | Why
| [[node-shop-cluster,Shop cluster]]Shop cluster | xref:building-block-view.adoc#bb-ordering[Ordering], xref:building-block-view.adoc#bb-payment[Payment] | One managed cluster, because the two-person operations team runs no machines of its own (xref:architecture-constraints.adoc#con-02[CON-02]).
|===
```

```markdown
| Node | Runs | Why |
|---|---|---|
| <a id="node-shop-cluster"></a>Shop cluster | [Ordering](05-building-block-view.md#bb-ordering), [Payment](05-building-block-view.md#bb-payment) | One managed cluster, because the two-person operations team runs no machines of its own ([CON-02](02-architecture-constraints.md#con-02)). |
```

### Chapter 8 concept (strict)

One block per Concept, in this order:

- **Heading:** the concept's name, with the anchor `concept-<slug>`. Strict.
- **The rule** as it works here: what a developer of this system does. Required by the Refinement order.
- **Why** (Label `concept.why`) and **Limits** (Label `concept.limits`: where the rule stops working): one paragraph each, led by the Label. Required by the Refinement order.
- **Field line**, the two fields separated by ` · `:
  - *Applies to* (Label `concept.applies-to`, strict): links to the `bb-` anchors of the blocks that follow the rule, or the Label `concept.whole-system` ("whole system").
  - *Code* (Label `concept.code`, optional): a link to an example in the code. A short snippet goes in a code block under the field line; pasted configuration is Boilerplate.
- **Domain model** (optional): a concept whose D2 diagram labels its elements with chapter 12 terms only. Definitions stay in chapter 12.
- **Grouping:** only above about seven concepts, by arc42's concept categories, with no empty group.
- A Subsystem documentation links a system concept and never restates it; a deviation is a local ADR with *Deviates from*. Its chapter 8 may hold only such links, one line each with what is local (with or without own concepts): links to `concept-` anchors of its System documentation are in plugin form too (ADR 0019, link, don't restate).
- Rules: see [check-rules.md](check-rules.md) (CR-CPT).

```asciidoc
[#concept-idempotent-payment-calls.arc42-entry.arc42-concept]
== Idempotent payment calls

Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.

*Why.* The provider retries webhooks and our client retries timeouts, so the same payment can be requested twice.

*Limits.* Refunds are not idempotent at the provider; they go through the manual refund flow.

[.arc42-fieldline]
_Applies to_: xref:building-block-view.adoc#bb-payment[Payment], xref:building-block-view.adoc#bb-ordering[Ordering] · _Code_: https://github.com/example/shop/blob/main/services/payment/src/provider-client.ts[provider client]
```

```markdown
<a id="concept-idempotent-payment-calls"></a>
### Idempotent payment calls

Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.

**Why.** The provider retries webhooks and our client retries timeouts, so the same payment can be requested twice.

**Limits.** Refunds are not idempotent at the provider; they go through the manual refund flow.

*Applies to*: [Payment](05-building-block-view.md#bb-payment), [Ordering](05-building-block-view.md#bb-ordering) · *Code*: [provider client](../../services/payment/src/provider-client.ts)
```


### Chapter 9 ADR (strict)

Fields: id; *Status* `proposed` | `accepted` | `rejected: <one-line reason>` | `superseded` | `deprecated`; *Superseded by* (ADR id, required when `superseded`); optional *Date* (Label `adr.date`: the ISO 8601 date `YYYY-MM-DD` of the last status change); optional *Winning goal* (QG id); optional *Deviates from* (link to a System documentation item); optional *Work items* (Label `adr.work-items`, see below). Read by CR-QG-10, CR-QG-12, CR-LNK-05, CR-LNK-07, CR-LNK-09. The status is the text before the first `:`, compared without case, so `rejected: …` has the status `rejected`. A `rejected` ADR always carries its one-line reason, so the same proposal is not made again without new facts; no Check rule reads the reason or the Date. Optional rows are left out when empty: *Superseded by* appears only on a superseded ADR, *Deviates from* only on a deviation ADR, *Date* and *Work items* only when known. Existing ADRs stay valid: an ADR without a Date, or with empty rows written out, is read as before.

**Work items.** Links to the tracker items (Jira, GitHub, Azure DevOps, any tracker) where the follow-up work of the decision is tracked, comma-separated. A full URL always works. A short reference (`SHOP-123`, `#42`, `AB#123`) is allowed when the unit's `trackers` map names its prefix ([section 2](#2-setup-record)). The tracker owns the progress of the work: the ADR keeps its own *Status* and never copies an item's state. The plugin never creates or edits tracker items; with a tracker connector installed, a skill may look items up read-only to propose links. Rules: see [check-rules.md](check-rules.md): each entry is a well-formed link or a short reference with a pattern; the check never calls a tracker. A risk item's *Work items* field follows the same rules.

**Title.** The heading is the id and the decision as an imperative phrase: "ADR-07 Stop every pump on any Pod fault", not "ADR-07 Pump stop strategy". The title names the problem and the solution in one line. A judged rule, not a Check rule.

**Body.** The text below the fields is free for the check. Skills write it by the unit's effective ADR template (`adr_template`, [section 2](#2-setup-record)): one of the plugin's three body templates, which live in `shared/companion/adr-templates.md`, or the unit's custom ADR template file. Every template keeps the fields above; only the body differs.

| `adr_template` | Body parts, in order |
|---|---|
| `default` | a first sentence that states the decision, the goal it serves and the downside it accepts (a Y-statement); **Context** (two or three sentences, facts only); **Considered options**, each rejected option with the reason it was rejected; **Decision** ("Chosen: X, because …", naming the goal that lost and its Guarantee); **Consequences**, good and bad; **Confirmation** (the fitness function and the QS ids it measures) |
| `nygard` | **Context**, **Decision**, **Consequences** |
| `madr` | **Context and problem**, **Decision drivers**, **Considered options**, **Decision outcome**, **Consequences**, **Confirmation**, **Pros and cons of the options** |
| a path | the body skeleton of the custom ADR template file |

In the three plugin templates, each part opens with a bold lead word in the unit's `language`, not with a sub-heading, so chapter 9 keeps one heading per ADR. The lead words are not Labels: skills write them in the unit's `language`, and nothing checks them. In every template the body uses full sentences in active voice and stays within one or two pages, and follows one writing checklist: one decision per ADR; the context names the forces in tension; the decision is stated plainly; the consequences go both ways and name the follow-on ADRs they cause; what will go stale carries a date. A new ADR that replaces another names it in its body ("Supersedes [ADR-03](#adr-03)."); the old ADR names the new one in *Superseded by* (CR-LNK-07, CR-LNK-09). A considered option whose reason the architect cannot give keeps its list item, with an Open point after it ([section 9](#open-point)): "*Nightly batch export* — Open point: why it was rejected."; a whole body part the architect cannot give is an Open point after its lead word. An adopted chapter 9 keeps the body form its ADRs already use: `arc42-setup` records the matching template ([skill-arc42-setup.md](skill-arc42-setup.md#3-steps)), and new ADRs follow it.

**Custom ADR template file.** A project that needs its own form records the file's path in `adr_template`. `arc42-setup` writes the file from a starting point the user picks; once written, the user owns it, like the Writing guide. Location as for the style file ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)): under Antora `modules/ROOT/partials/adr-template.adoc` of the unit's component; otherwise `adr-template.<ext>` in the unit's `format`, in the same folder as the 1.4 page, or in the unit folder when 1.4 is `absent`. 1.4 links to it ("ADRs follow [the ADR template](…)."); under Antora 1.4 names the partial instead. The file holds:

- every field of the strict form above (*Status*, *Superseded by*, *Date*, *Winning goal*, *Deviates from*), written as the form writes them, with field names matched on the unit's Labels (CR-SET-10);
- the body skeleton, part by part;
- the project's guidance: when a decision needs an ADR here (it is architecturally significant, people not in the room need it, it has a real trade-off); who decides; the status lifecycle, including `rejected` with its reason; how the decision names the winning quality goal and the Guarantee the losing goal keeps; the Date rule; and supersede, don't edit: an accepted decision changes only through a new ADR, linked both ways.

Starting points for a custom file, besides the three plugin templates and, in Adopt, the existing ADRs' form: the template catalogue of the [architecture-decision-record skill](https://github.com/architecture-decision-record/architecture-decision-record/blob/main/skills/architecture-decision-record-skill/SKILL.md) and its `reference/templates.md` (Nygard, MADR, Tyree and Akerman, Y-statement (Alexandrian), Planguage, business case), or a template the team brings. The plugin names that catalogue and the writing checklist above as prior art and copies none of its text (CC BY-NC-SA, OGL).

AsciiDoc (`default` template):

```asciidoc
[#adr-07.arc42-entry.arc42-adr]
== ADR-07 Stop every pump on any Pod fault

[horizontal.arc42-fields]
Status:: [.arc42-status.status-accepted]#accepted#
Date:: 2026-11-20
Winning goal:: xref:index.adoc#qg-01[QG-01]
Work items:: https://example.atlassian.net/browse/POD-41[POD-41]

We stop every pump of every Pod when any Pod reports a fault, to keep Guests safe, and accept that the event pauses until the Operator clears the fault.

*Context.* A Pod fault can leave a pump running while the Station waits for a reply. Guests stand next to the pumps.

*Considered options.*

* _Stop every Pod_ (chosen).
* _Stop only the faulty Pod_: rejected, because a fault in the shared link is not always visible to the other Pods.

*Decision.* Chosen: stop every Pod, because it is the only option that holds QS-02 when the link itself fails. QG-01 wins over QG-03; QG-03 keeps its Guarantee: ready to serve again within 2 min of the Operator clearing the fault.

*Consequences.* Good: one stop path, testable on the rig. Bad: a single faulty Pod pauses the whole event.

*Confirmation.* HIL stop test on every release candidate (xref:quality-requirements.adoc#fitness-functions-qg-01[fitness functions of QG-01]), measuring QS-01 and QS-02.
```

Markdown (`default` template):

```markdown
<a id="adr-07"></a>
### ADR-07 Stop every pump on any Pod fault

| | |
|---|---|
| Status | accepted |
| Date | 2026-11-20 |
| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Work items | [POD-41](https://example.atlassian.net/browse/POD-41) |

We stop every pump of every Pod when any Pod reports a fault, to keep Guests safe, and accept that the event pauses until the Operator clears the fault.

**Context.** A Pod fault can leave a pump running while the Station waits for a reply. Guests stand next to the pumps.

**Considered options.**

- *Stop every Pod* (chosen).
- *Stop only the faulty Pod*: rejected, because a fault in the shared link is not always visible to the other Pods.

**Decision.** Chosen: stop every Pod, because it is the only option that holds QS-02 when the link itself fails. QG-01 wins over QG-03; QG-03 keeps its Guarantee: ready to serve again within 2 min of the Operator clearing the fault.

**Consequences.** Good: one stop path, testable on the rig. Bad: a single faulty Pod pauses the whole event.

**Confirmation.** HIL stop test on every release candidate ([fitness functions of QG-01](10-quality-requirements.md#fitness-functions-qg-01)), measuring QS-01 and QS-02.
```

A rejected proposal keeps its id, its body and its reason:

```markdown
<a id="adr-08"></a>
### ADR-08 Connect the Pods through a second USB hub

| | |
|---|---|
| Status | rejected: a second USB hub adds a fault path and saves no wiring |
| Date | 2026-11-24 |
```

Draft ADRs from the quality skills (a late goal of `arc42-quality-goals`, a late further goal of `arc42-quality-scenarios`) use this form with status `proposed`, *Winning goal* filled in, and the body of the unit's effective ADR template, because they record a goal and its trigger that only that session holds (ADR 0011). Every other skill (`arc42-constraints`, `arc42-views`, `arc42-concepts`, `arc42-risks`) hands draft ADR titles, one line each: the decision as an imperative phrase, and its source. A full draft from them would invite invented options (ADR 0024). Draft ADRs appear only in the hand-off list, for `arc42-decisions`, which refines each one like any other candidate before it writes chapter 9 (ADR 0021).

### ADR pages

**Strict.** Chapter 9 keeps its ADRs in one of two layouts: as sub-headings of the chapter 9 page (above), or, when the Setup record names an **ADR folder** (`adr_pages`, [section 2](#2-setup-record)), one ADR per **ADR page** in that folder, the common form of adr-tools, MADR, log4brains and Antora ADR modules. The chapter 9 page is then the index of the ADRs. Rules: see [check-rules.md](check-rules.md) (CR-LNK-12, CR-SOL-04).

- **The folder.** Its pages are read without its subfolders. On a plain Site the folder lies anywhere in the unit's repository. Under Antora it lies in the `pages/` folder of an existing module of the unit's component: a bare module name (`adr`) is that module's `pages/` folder, and `<module>/<folder>` (`ROOT/adr`) is the folder `<folder>` inside it; the first path segment is always the module. A missing module or folder is CR-SET-03.
- **Which pages are ADRs.** A page of the ADR folder is an ADR page when its file name starts with a number (`0007-use-postgresql.md`, `20210101-use-postgresql.md`), its title carries an ADR id, or the chapter 9 page links it. The chapter 9 page and the custom ADR template file never are; a README, index or template page without a number, an id or a link from chapter 9 is not read.
- **Form.** The page title is the ADR heading: the id and the decision as an imperative phrase (*Title*, above). The field rows follow right under the title, in the form above; the body follows them. The page title carries the fixed anchor `adr-<n>`, as a sub-heading would. Under Antora the anchor on a page title is not rendered (pages are embedded), and a link to it still opens the page.
- **Not in plugin form** (CR-SET-06): a page whose title carries no ADR id, or whose fields are in another form (Antora page attributes such as `:adr-status:`, YAML front matter, an adr-tools `## Status` section). `arc42-decisions` Sharpen restructures it in its first write: it adds the id from the file-name number, at that number's width (`0007-…` → `ADR-0007`); when the numbers are dates (eight digits, `yyyymmdd`), it proposes ids numbered in date order (`ADR-01`, `ADR-02`, …; ties by file name). It moves the fields into the field rows. A site part that renders the old fields (a header partial) goes to `user` in the hand-off.
- **Links.** A link to an ADR is always `<page>#adr-<n>`, in either layout. Under Antora `<page>` is the ADR page's page id as seen from the linking page ([section 7](#7-links-between-units), Within a unit): from a page in the same module `xref:<folder>/<page>.adoc#adr-<n>[]` (`xref:adr/0007-use-postgresql.adoc#adr-0007[]` for `ROOT/adr`), from another module `xref:<module>:<folder>/<page>.adoc#adr-<n>[]`; for a bare module name the `<folder>/` part is left out. The Superseded by field names the id, as on the chapter 9 page.
- **The index.** The chapter 9 page links every ADR page (CR-LNK-12), in id order, as a list or a table. A status shown beside a link follows CR-SOL-04.
- **A new ADR** is a new page in the ADR folder, named in the pattern of the pages already there: the next number at the folder's width and a slug of the title. In an empty folder: `<id in lower case>-<slug>`, such as `adr-08-charge-cards-through-the-hosted-page.adoc`. The same write adds its link to the index and, under Antora, its entry in the navigation file of the ADR folder's module, beside the other ADR pages, when that navigation lists them.
- **Not yet written.** Chapter 9 is written once its page or any ADR page has content. A marker left on the chapter 9 page while ADR pages exist is CR-SET-09.
- **Changing the layout.** `arc42-setup` sets or removes `adr_pages` only while chapter 9 holds no ADR. Moving existing ADRs between the layouts changes every ADR URL and is out of scope.

```markdown
<a id="adr-07"></a>
# ADR-07 Stop every pump on any Pod fault

| | |
|---|---|
| Status | accepted |
| Winning goal | QG-01 |
```

An ADR page `adr/adr-07-stop-every-pump-on-any-pod-fault.md`, named by the empty-folder pattern; its body follows as on the chapter 9 page.

### Chapter 11 risk item (strict)

One block per Risk item, risk or debt alike.

| Part | Label | Strict | Holds |
|---|---|---|---|
| heading and anchor | — | yes | `RISK-<n> <what might go wrong, or what is broken>`, with the anchor `risk-<n>` |
| *Kind* | `risk.kind` | yes | `risk` or `debt` |
| *Priority* | `risk.priority` | yes | `high`, `medium` or `low` |
| *Status* | `risk.status` | yes | `open`, `mitigated`, `accepted: <reason>`, `occurred` or `closed`; the status is the text before the first `:`, as for ADRs |
| *Source* | `risk.source` | yes, when present | a link into chapter 3, 9 or 10 where the item comes from |
| *Work items* | `risk.work-items` | as for ADRs | tracker links ([chapter 9 ADR](#chapter-9-adr-strict)) |
| cause | — | no | the first paragraph: the system-specific cause |
| *Consequence* | `risk.consequence` | no | what happens, naming a goal or Stakeholder where possible |
| *Measure* | `risk.measure` | no | what is done about it, and its owner |

The cause, *Consequence* and *Measure* are required by the Refinement order; *Consequence* and *Measure* are paragraphs led by their Label in bold, as in the example. The check reads a RISK id of any digit count; a skill writes at least two digits (section 6). Items are ordered by Priority, then id. An item is never deleted: a `closed` item stays at the end of the chapter as a tombstone. An `occurred` risk is usually followed by a `debt` item whose *Source* links back to it. Rules: see [check-rules.md](check-rules.md) (CR-RSK).

```asciidoc
[#risk-01.arc42-entry.arc42-risk]
== RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

[horizontal.arc42-fields]
Kind:: [.arc42-kind.kind-risk]#risk#
Priority:: [.arc42-priority.priority-high]#high#
Status:: [.arc42-status.status-open]#open#
Source:: xref:context-and-scope.adoc#if-card-payment[Card payment]
Work items:: https://example.atlassian.net/browse/SHOP-88[SHOP-88]

Ordering acknowledges the provider's webhook before it stores the result, and a deploy restarts Ordering several times a day.

*Consequence.* A paid order stays open, and the customer pays a second time, which breaks xref:index.adoc#qg-02[Availability] for the checkout.

*Measure.* Store each webhook before acknowledging it. Owner: Ordering team.
```

```markdown
<a id="risk-01"></a>
### RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |
| Source | [Card payment](03-context-and-scope.md#if-card-payment) |
| Work items | [SHOP-88](https://example.atlassian.net/browse/SHOP-88) |

Ordering acknowledges the provider's webhook before it stores the result, and a deploy restarts Ordering several times a day.

**Consequence.** A paid order stays open, and the customer pays a second time, which breaks [Availability](01-introduction-and-goals.md#qg-02) for the checkout.

**Measure.** Store each webhook before acknowledging it. Owner: Ordering team.
```

### Chapter 12 term (strict)

A `Term | Definition` table in both formats, as in the arc42 template, with an optional column `Avoid` (Label `glossary.avoid`): the words the documentation does not use for the term, comma-separated. Term and Definition lead; the Avoid column and any further columns may follow, in any order. `arc42-setup` scaffolds the table with the Avoid column. Further columns are kept and not read. A Term cell may hold more than one anchor: the first is the term's own, the others are aliases kept from a rename or merge; links use the first. In AsciiDoc the first anchor carries the term as its reference text (`[[term-pod,Pod]]`), so `<<term-pod>>` renders as the term. Read by CR-LNK-06, CR-GLO-01, CR-GLO-02 and CR-STY-04. Written by `arc42-glossary` ([skill-arc42-glossary.md](skill-arc42-glossary.md)).

```asciidoc
[.arc42-table.arc42-term,cols="1,3", options="header"]
|===
| Term | Definition
| [[term-pod,Pod]]Pod | A dispensing module holding up to four bottles.
|===
```

```markdown
| Term | Definition |
|---|---|
| <a id="term-pod"></a>Pod | A dispensing module holding up to four bottles. |
```

With the Avoid column and an alias anchor:

```markdown
| Term | Definition | Avoid |
|---|---|---|
| <a id="term-pod"></a><a id="term-module"></a>Pod | A dispensing module holding up to four bottles. | module, dispenser |
```

### Chapter 12 Q42 tags table (strict)

Only in a System or Single-repo documentation. One row per own tag; each own tag stands for exactly one Q42 tag (a dimension or a characteristic), so two Q42 tags never share a word. Read by CR-QG-08. The Q42 page of a dimension is `https://quality.arc42.org/tag-<dimension>`, of a characteristic `https://quality.arc42.org/qualities/<characteristic>`.

```markdown
| Own tag | Q42 tag | Q42 page |
|---|---|---|
| `#betriebssicher` | `#safe` | https://quality.arc42.org/tag-safe |
| `#angriffssicher` | `#secure` | https://quality.arc42.org/tag-secure |
```

```asciidoc
[.arc42-table.arc42-q42-tag,cols="1,1,2", options="header"]
|===
| Own tag | Q42 tag | Q42 page
| `#betriebssicher` | `#safe` | https://quality.arc42.org/tag-safe
| `#angriffssicher` | `#secure` | https://quality.arc42.org/tag-secure
|===
```

## 13. Presentation

ADR 0025. Where the documentation is read decides how Entries look; the source is the same either way.

| `site.presentation` | Means | `arc42-setup` |
|---|---|---|
| `styled` | the documentation is published by a site generator the team controls | installs the entry stylesheet into the generator's hook ([conventions-and-diagrams.md](conventions-and-diagrams.md#9-entry-stylesheet)) |
| `plain` | the documentation is read in the forge's file view, or published by a site another team owns | installs nothing |

`arc42-setup` proposes `styled` when it detects a generator (an Antora playbook, `mkdocs.yml`, `docusaurus.config.*`, `_config.yml`, an Asciidoctor build), and `plain` otherwise. The generator is not recorded, because its config file owns that fact (ADR 0009). Switching changes only the record and the installed files, never an Entry.

**Roles (strict, AsciiDoc only).** Skills write these in every AsciiDoc unit, whatever `site.presentation` says, so a stylesheet can be added later without touching a page. The forges strip them and show clean text. Roles add classes only: the visible text and the field order never change.

| Where | Role | Example |
|---|---|---|
| an Entry written as a block: on its heading's attribute line, together with its anchor | `arc42-entry arc42-<kind>`; kinds `goal` (a 1.2 goal block, a chapter 10 further goal), `approach`, `block`, `runtime`, `concept`, `adr`, `risk`, `scenario` | `[#adr-07.arc42-entry.arc42-adr]` |
| a constraint's detail block: its Entry block is its field list, so the anchor, the Entry roles and `arc42-fields` share the list's attribute line | `arc42-entry arc42-constraint arc42-fields` | `[horizontal#con-01.arc42-entry.arc42-constraint.arc42-fields]` |
| its field list | `arc42-fields` | `[horizontal.arc42-fields]` |
| a one-line field row (Approach, concept) | `arc42-fieldline` | `[.arc42-fieldline]` |
| a strict table: on its attribute line; rows and cells stay unmarked | `arc42-table arc42-<kind>`; kinds below | `[.arc42-table.arc42-stakeholder,cols="1,2,3,3,1",options="header"]` |
| a closed-vocabulary value: a chip holding only the word; a reason stays outside | `arc42-<field> <field>-<value>` | `[.arc42-status.status-rejected]#rejected#: <reason>` |
| each tag in a Q42 field (1.2 goal block, further goal, quality scenario) | `arc42-tag` | ``[.arc42-tag]#`#safe`#, [.arc42-tag]#`#reliable`#`` |

Table kinds:

| Table | Kind |
|---|---|
| 1.2 goal overview | `goal` |
| 1.2 trade-off pairs | `tradeoff` |
| Subsystem 1.2 (Goal, How) | `subsystem-goal` |
| 1.3 stakeholders | `stakeholder` |
| Subsystem 1.3 System stakeholders | `system-stakeholder` |
| Chapter 2 category tables | `constraint` |
| Chapter 3 interfaces | `partner` |
| Chapter 5 level-1 interfaces | `interface` |
| Chapter 7 deployment nodes | `node` |
| Chapter 10 fitness functions | `fitness-function` |
| Chapter 12 terms | `term` |
| Chapter 12 Q42 tags | `q42-tag` |

A stylesheet tells tables from cards by `.arc42-table` against `.arc42-entry`.

Chip fields: ADR *Status*; quality scenario *Kind*, *State* and *Headline* ([skill-arc42-quality-scenarios.md](skill-arc42-quality-scenarios.md)); risk item *Kind*, *Priority* and *Status*. The `<field>` and `<value>` parts are the English field name and the literal value, never translated, so the class set is the same in every language; the stylesheet scopes value classes by Entry kind. Ids, links, dates and free text are never chips. A Q42 tag is not a chip: tags are an open set (teams define their own in chapter 12), so `arc42-tag` has no value class.

**Missing roles.** A missing role is never a finding: adopted and older documents keep passing. A skill adds the roles when it next writes that Entry or table, never in a bulk rewrite.

**Local roles.** `arc42-` is reserved for the plugin. A team's own roles use any other name; the check ignores them.

**Markdown** carries no presentation markup: no `<span class>`, no attribute lists, because no class syntax is portable across the forges and generators. On a `styled` site, `arc42-entries.js` derives the same classes:

- from the prefix of an Entry's anchor (any of a heading's anchors, or a constraint detail block's anchor), its block role by the *Entry kinds* table ([section 6](#6-ids)): `qg-` yields `goal`, `con-` yields `constraint`;
- from the field Label and the literal value, its chips;
- from a table's header row, when its Labels match a strict table's header Labels (compared in lower case, with the script's per-language Label lists), `arc42-table arc42-<kind>`;
- in a field row labelled Q42, `arc42-tag` on each code span starting with `#`.

**Reading.** A role wrapper, a `<span>` tag or a leading emoji around a closed-vocabulary value is not part of the value, and a role wrapper around a Q42 tag is not part of the tag. A role line between an anchor and its heading does not separate them, and an anchor on a block's attribute line (`[#qg-01.arc42-entry.arc42-goal]`, `[horizontal#con-01.…]`) is read as the same anchor as a `[[qg-01]]` line above it. A table's role line is read as part of the table. Rules: see [check-rules.md](check-rules.md) (CR-STY): a value role that disagrees with its value is an error, presentation markup in Markdown a warning.
