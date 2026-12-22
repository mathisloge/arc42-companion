# Antora Site

The Site of a unit with `site.kind: antora`: an Antora playbook builds the units of a system into one site. Each unit is an Antora component, units are joined by `xref:`s, and the diagrams include the style file as a partial. Antora needs `format: asciidoc`. `SKILL.md`, `scaffold.md` and `adopt.md` point at a section here by number; `plain.md` beside this file has the same sections. `label:<key>` and `<…>` as in `scaffold.md`.

## Contents

1. [Pages](#1-pages)
2. [Setup record](#2-setup-record)
3. [Navigation](#3-navigation)
4. [Diagram style](#4-diagram-style)
5. [Renderer](#5-renderer)
6. [Site files and offers](#6-site-files-and-offers)
7. [Links and reaching the System documentation](#7-links-and-reaching-the-system-documentation)
8. [Attach](#8-attach)
9. [Adopt](#9-adopt)
10. [Moving to Antora](#10-moving-to-antora)

## 1. Pages

The unit folder is the component's root, one of its content source's start paths (section 9, Start paths), and holds `arc42.yml` beside `antora.yml`:

```text
<unit-folder>/
  arc42.yml
  antora.yml
  modules/ROOT/nav.adoc
  modules/ROOT/pages/index.adoc            # chapter 1 with 1.1-1.4, the start page
  modules/ROOT/pages/<page-slug>.adoc      # chapters 2-12, slugs from scaffold.md section 1
  modules/ROOT/partials/diagram-style.d2   # System or Single-repo documentation, always (section 4)
```

- The chapter map names each page by its Antora page id: `index.adoc` for keys 1, 1.1, 1.2, 1.3, 1.4; `<page-slug>.adoc` for the others (`building-block-view.adoc`, `quality-requirements.adoc` for 10, 10.1, 10.2). A page in another module carries it: `adr:014-quality-model-q42.adoc`.
- Each page opens with the fixed anchor and the chapter heading as the page title: chapters are level-1 headings (`=`).

  ```asciidoc
  [[section-context-and-scope]]
  = label:chapter.3

  // arc42:not-yet-written
  // <help text of key 3, line by line>
  ```

- A new page for a missing section (Adopt) is `<section-slug>.adoc` in `modules/ROOT/pages/`.

## 2. Setup record

```yaml
site:
  kind: antora
  playbook: <path from the unit folder to the playbook that builds it>
  presentation: <plain | styled>
```

- `format: asciidoc`.
- `site.presentation` from the combined proposal (`../presentation.md` section 2).
- `diagram_bridge: false`: Antora renders D2 itself (section 5).
- `diagram_style: <file name of the style partial in modules/ROOT/partials/>` in every System or Single-repo documentation: `diagram-style.d2` from Start, the answer of the style-partial item from Adopt and Revise (section 9). A Subsystem documentation holds none: it is ignored there (CR-STY-34).
- A Subsystem documentation has **no** `system:` key: its system pointer is the playbook's content source. `site.playbook` names the System documentation's playbook when both sit in one repository, otherwise this repository's preview playbook (section 6). In the combined proposal, item 4 also asks the component name: the unit folder's last part, kebab-case.
- When the System documentation sits in another repository, item 7 also asks for a local checkout of that repository. When the user names one, write `<unit-folder>/arc42.local.yml` holding `system_checkout: <path relative to the unit folder>`, and add `<unit-folder>/arc42.local.yml` to the repository's `.gitignore`. The checkout stands in for the playbook's remote content source of that repository, so `d2`, `d2 read-back`, `d2 preview` and the previews of `changes` read the system's style partial there without fetching. Without a checkout they cannot read it.

## 3. Navigation

`antora.yml` in the unit folder:

```yaml
name: <component name, confirmed in the proposal>
version: ~
title: <Unit title>
start_page: index.adoc
nav:
- modules/ROOT/nav.adoc
```

`modules/ROOT/nav.adoc`, one line per chapter page in chapter order:

```asciidoc
* xref:index.adoc[]
* xref:architecture-constraints.adoc[]
…
* xref:glossary.adoc[]
```

## 4. Diagram style

- **System or Single-repo documentation:** the style file is the partial in `modules/ROOT/partials/` that `diagram_style` records, never the one the diagrams happen to include. Start writes `diagram-style.d2`, a byte-for-byte copy of `companion/diagram-style.d2` unless the user picked another look (`diagram-look.md`), with or without the Diagram guide. Antora cannot link to a partial, so the Diagram guide's first line reads: "Every diagram is D2 inside its page and uses only the classes of the partial `diagram-style.d2`, included with `include::partial$diagram-style.d2[]`."
- **Subsystem documentation:** no copy. Each diagram includes the partial the system records, `include::<system component>:ROOT:partial$<system's diagram_style>[]`; `arc42-check` checks that it exists (CR-STY-03). While the system records none, the subsystem's style is not decided: hand off "`arc42-setup` in <system>: Revise, <message>", quoting the `style:` message of `d2 read-back` (`companion/skill-behaviour.md`, Write by the conventions).

## 5. Renderer

Antora renders D2 through Kroki. Its version: Kroki's `/health` at the playbook's `kroki-server-url`. When `/health` reports no D2 version, the second sources: a Kroki image pinned in a CI workflow (`yuzutech/kroki:<version>`), with any D2 version noted beside it. The remedy for an old one: build the Kroki image with `--build-arg D2_VERSION=<target>`. When `kroki-server-url` is the public `https://kroki.io`, that image cannot be rebuilt: name self-hosting Kroki instead, a CI service or a compose service built with `--build-arg D2_VERSION=<target>`, with `kroki-server-url` pointing to it ("kroki.io ships D2 0.9.0 and cannot be rebuilt; self-host Kroki, for example as a CI service built with `--build-arg D2_VERSION=0.12.0`, and point `kroki-server-url` at it.").

## 6. Site files and offers

Antora adds no offer.

**Playbook.** One `antora-playbook.yml` at the root of the System documentation's repository, with one content source per unit of the system. Quote `'.'`: arc42-companion reads playbooks as YAML 1.1, where a bare `.` is not text.

```yaml
site:
  title: <system title>
  start_page: <system component>::index.adoc
content:
  sources:
  - url: '.'
    branches: HEAD
    start_path: <System documentation's unit folder>
  - url: '.'                      # a Subsystem documentation in the same repository
    branches: HEAD
    start_path: <its unit folder>
  - url: <repository URL>         # a Subsystem documentation in another repository
    branches: <its default branch>
    start_path: <its unit folder>
asciidoc:
  extensions:
  - asciidoctor-kroki
ui:
  bundle:
    url: https://gitlab.com/antora/antora-ui-default/-/jobs/artifacts/HEAD/raw/build/ui-bundle.zip?job=bundle-stable
    snapshot: true
```

When a playbook already exists, add only the missing content sources and leave every other line as it is. A unit whose folder one of the existing entries already resolves to (section 9, Start paths; `docs/*` covers `docs/payment`) has its content source.

**Preview playbook.** Each subsystem repository that does not hold the System documentation gets `antora-playbook.yml` at its root: the same form, titled "<Subsystem title> (preview)", `start_page: <subsystem component>::index.adoc`, with exactly two content sources: this repository's unit (`url: '.'`) and the System documentation's (its repository URL, default branch, unit folder). Links from the system to sibling subsystems do not resolve in a preview; Antora reports them as warnings, which is expected.

Files outside the unit folder: the playbook or preview playbook.

## 7. Links and reaching the System documentation

Every link into a unit is `xref:<component>:<module>:<page>.adoc#<anchor>[<text>]`, the module left empty for `ROOT` (`xref:system::building-block-view.adoc#bb-payment[Payment]`), in one repository and across repositories alike. A level-1 entry links to the subsystem's chapter 1 as `xref:<subsystem component>::index.adoc#section-introduction-and-goals[<name>]`; the subsystem's 1.4 links to the system's 1.4 as `xref:<system component>::index.adoc#section-documentation-conventions[label:subsystem.system-documentation, label:section.1.4]`.

The System documentation is writable locally when it is a local content source of the playbook, or in the local checkout of `arc42.local.yml` (section 2).

## 8. Attach

Besides the level-1 entry, the subsystem's content source in the system's playbook (section 6), when missing. When the System documentation is not writable locally, print it with the level-1 entry.

## 9. Adopt

| Value | Source |
|---|---|
| units | every `antora-playbook.yml` (or other playbook) in the repository: each folder a content source's start paths resolve to (Start paths, below) that holds an `antora.yml` is one unit, named by its component. A source in another repository is a unit too: adopt it only when the user names a local checkout of that repository (its record is then written there); otherwise list it in the proposal and hand it off ("run `arc42-setup` in <repository>"). |
| site | `antora` when the unit is a playbook content source (`site.playbook`: the path from the unit folder to that playbook) |
| mode | one unit: `single-repo`, proposed with System documentation as the alternative for subsystems in other repositories that will attach later (SKILL.md A2). Several units of one system: the unit the others link up to, or whose content source the playbook lists first and names in `start_page`, is `system`, each other unit `subsystem`. |
| system pointer | none: the playbook's content source is the pointer |
| renderer | section 5 |
| chapter map | the Antora page id of the page holding the heading, module included when not `ROOT` |

**Start paths.** A content source's start paths are its `start_paths`, else its `start_path`, else the repository root; when both keys are set, only `start_paths` counts. `start_paths` is a string, a comma-separated string (`start_paths: docs, more-docs` is two entries; a comma inside braces is not a separator) or an array. Resolve the entries in order against the source's repository, as Antora does: a glob (`docs/*`) matches folders one level deep, braces (`docs/{system,payment}`) expand, and an entry starting with `!` (`'!docs/*-draft'`) drops the folders the entries before it matched. Never read `docs, more-docs` as one folder, and never skip a `!` entry.

**Style partial** (System or Single-repo documentation; ADR 0029). The record names the style file; the diagrams' includes never decide it. Adopt's combined proposal always holds one style-partial item, and Revise offers the same item whenever CR-STY-16 (no `diagram_style`) or CR-STY-33 (`none`, or a partial that does not exist) reports the unit.

- **One included partial:** when the unit's D2 diagrams include exactly one `.d2` partial, propose it: "Style partial: `d2-style.d2` (every diagram includes it)".
- **Otherwise** list the candidates and "add `diagram-style.d2` (the default style)". A candidate is a `.d2` partial of the unit's component, in any module, that no `d2::` block macro of the unit renders as a whole diagram (`d2::partial$quality-tree.d2[svg]` is a whole diagram, never a style). Propose the candidate that holds `classes`, else "add". Example: "Style partial: 1 `d2-style.d2` (holds the classes, proposed), 2 `shared-nodes.d2`, 3 add `diagram-style.d2` (the default style)?" Or, with only whole-diagram partials: "Style partial: **add `diagram-style.d2`** with the default style (`quality-tree.d2` and `solution-overview.d2` are whole diagrams rendered by `d2::` macros, so neither is a style; proposed)".
- **Recorded:** the answer as `diagram_style: <file name>`; "add" also writes `modules/ROOT/partials/diagram-style.d2` (section 4). Every answer names a file: there is no "none". In Revise only the `diagram_style` line of the record changes.
- **Outside ROOT.** The style partial sits in `modules/ROOT/partials/`. When the chosen partial sits in another module, the item's action is "move `<module>:partial$<name>` to `modules/ROOT/partials/<name>` and rewrite its includes on <pages>", naming every page it rewrites. Every `include::` of that partial on the unit's pages becomes `include::partial$<name>[]` on a ROOT page and `include::ROOT:partial$<name>[]` on a page of another module; no page includes the old place afterwards.
  - **A name taken in ROOT:** when `modules/ROOT/partials/<name>` exists, ask for a new name and propose `<module>-<name>`; the move, the rewrites and `diagram_style` use it.
  - **Subsystems:** a subsystem including `<system component>:<module>:partial$<name>` would break. Rewrite each one in reach to `<system component>:ROOT:partial$<name>` in the same write; each one out of reach gets the hand-off line "`arc42-setup` in <subsystem>: Revise, rewrite the style include to `<system component>:ROOT:partial$<name>`".
  - **Undo:** the old path is a file of the write, so a **no** in its Write review restores the old file and deletes the new one.
- **Existing diagrams:** recording or writing a style file can raise CR-STY-01 and CR-STY-09 on diagrams the unit already has. Leave them; the hand-off names the repair per page (SKILL.md, Hand-off list).
- **A Subsystem documentation** gets no item; a `diagram_style` line in its record is removed in Revise (CR-STY-34).

## 10. Moving to Antora

Revise, from plain (`plain.md`), AsciiDoc units only:

- Each chapter page moves unchanged to `modules/ROOT/pages/<page-slug>.adoc`, chapter 1 to `index.adoc` (section 1); the chapter map's pages and `site:` change with it.
- An ADR folder inside the unit folder moves with the pages into `modules/ROOT/pages/`, its pages unchanged: `adr_pages: adr` becomes `ROOT/adr`, and the links to its pages become `xref:adr/<page>.adoc#adr-<n>[]` (`arc42-decisions` `form.md` section 7).
- `antora.yml`, `nav.adoc` (section 3) and the playbook (section 6) are added.
- `diagram-style.d2` moves to `modules/ROOT/partials/`, its includes change to `partial$diagram-style.d2`, and a System or Single-repo documentation records it as `diagram_style: diagram-style.d2`. A unit without `diagram-style.d2` gets the style-file item (section 9) in the same run.
- The Diagram bridge is removed (`plain.md` section 6, bridge off).
- A Subsystem documentation loses `system:`. Its `arc42.local.yml` and the `.gitignore` entry stay when the System documentation sits in another repository (section 2); otherwise both are deleted.
