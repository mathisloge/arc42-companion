# Plain Site

The Site of a unit with `site.kind: plain`: pages are read where they are committed, units are joined by relative links and forge URLs, and no site generator builds them. `SKILL.md`, `scaffold.md` and `adopt.md` point at a section here by number; `antora.md` beside this file has the same sections. `label:<key>` and `<…>` as in `scaffold.md`.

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
10. [Moving to plain](#10-moving-to-plain)

## 1. Pages

- One page per chapter in the unit folder, `NN-<page-slug>.<ext>` (`ext` is `md` or `adoc`; slugs in `scaffold.md` section 1): `01-introduction-and-goals.md`, `05-building-block-view.adoc`.
- The chapter map names each page by that file name.
- Chapters are level-2 headings (`##` / `==`).
- A new page for a missing section (Adopt) is `NN-<section-slug>.<ext>`, `NN` its chapter's number.

## 2. Setup record

```yaml
site:
  kind: plain
  playbook: null
  presentation: <plain | styled>
```

- Either format.
- `site.presentation` from the combined proposal (`../presentation.md` section 2).
- `diagram_bridge` from the bridge offer (section 6); no `diagram_style`.
- A Subsystem documentation adds the system pointer after `language:`. In the combined proposal it is item 7: the repository URL, branch and folder of the System documentation's unit, and, when that repository is another one, a local checkout of it. Without a checkout, `d2`, `d2 read-back`, `d2 preview` and the previews of `changes` cannot read the system's style file, because they never fetch.

  ```yaml
  system:
    repo: <repository URL of the System documentation, without a trailing .git>
    branch: <its default branch>
    path: <folder of the System documentation's unit in that repository>
  ```

- When the user named a local checkout of the system's repository, write `<unit-folder>/arc42.local.yml` holding `system_checkout: <path relative to the unit folder>`, and add `<unit-folder>/arc42.local.yml` to the repository's `.gitignore`.

## 3. Navigation

`<unit-folder>/README.md` or `README.adoc`, the chapters in order:

```markdown
# <Unit title>

1. [label:chapter.1](01-introduction-and-goals.md)
2. [label:chapter.2](02-architecture-constraints.md)
…
12. [label:chapter.12](12-glossary.md)
```

```asciidoc
= <Unit title>

. xref:01-introduction-and-goals.adoc[label:chapter.1]
. xref:02-architecture-constraints.adoc[label:chapter.2]
…
. xref:12-glossary.adoc[label:chapter.12]
```

## 4. Diagram style

- **System or Single-repo documentation:** the style file is `diagram-style.d2` beside the 1.4 page (the unit folder in a scaffolded unit), a byte-for-byte copy of `companion/diagram-style.d2`.
- **Subsystem documentation:** keeps a copy of the system's style file below the source header (`companion/default-conventions.md`, Subsystem 1.4), at the same place; `arc42-check` compares the two (CR-STY-03). Reach the system's file as `companion/skill-behaviour.md` says. When it cannot be reached, leave the copy out and say so in the hand-off. When the system has no style file yet (a System documentation shell, whose 1.4 is Not yet written), leave the copy out too; the hand-off says to copy it once the system's Diagram guide is written.

## 5. Renderer

`d2 --version` when `d2` is on `PATH`. GitHub renders no D2; the Diagram bridge (section 6) commits an SVG beside each diagram.

## 6. Site files and offers

**Offer** (Start offer 3): "Turn on the Diagram bridge? GitHub cannot render D2, so each diagram is also committed as an SVG, with a check-only CI workflow `.github/workflows/diagram-bridge.yml` and a `.gitattributes` entry. (y/n)"

**Bridge on** writes:

- `diagram_bridge: true` in the record;
- `.github/workflows/diagram-bridge.yml`, a copy of `companion/diagram-bridge-workflow.yml` with `main` changed to the repository's default branch;
- one line in the repository's `.gitattributes` (create the file when missing): `<unit-folder>/diagrams/*.svg linguist-generated=true`;
- and, when 1.4 holds the Diagram guide, its bridge line.

On no: `diagram_bridge: false` and none of the files.

**Bridge off** (Revise): delete the `arc42:d2` markers, the image and wrapper lines around each D2 block (the D2 source stays), `diagrams/*.svg`, the `.gitattributes` entry, the workflow and the bridge line of the Diagram guide; `diagram_bridge: false`.

Files outside the unit folder: the repository's `.gitignore` (the `arc42.local.yml` entry), `.gitattributes` and `.github/workflows/diagram-bridge.yml`.

## 7. Links and reaching the System documentation

Links between units follow the plain row of the link table in `companion/skill-behaviour.md`: relative within one repository, otherwise the absolute forge URL of `system.repo` on `system.branch` (GitHub: `<repo>/blob/<branch>/<path>/<page>#<anchor>`). Page names come from the other unit's chapter map.

The System documentation is writable locally when it is in this repository or in the local checkout of `arc42.local.yml`.

## 8. Attach

The level-1 entry in the system's chapter 5 is all Attach adds in the System documentation.

## 9. Adopt

| Value | Source |
|---|---|
| units | every folder whose pages reach the arc42 threshold (detection procedure, step 1). A single-file document is one unit; its chapters are anchors on its one page. |
| site | `plain`: the unit is no content source of an Antora playbook |
| mode | one unit: `single-repo`. Several units of one system: the unit the others link up to is `system`, each other unit `subsystem`. |
| system pointer | a subsystem: the repository, branch and folder its up-links lead to |
| renderer | `d2 --version` |
| chapter map | the page file holding the heading |

## 10. Moving to plain

Revise, from Antora (`antora.md`):

- Each chapter page moves to `NN-<page-slug>.adoc` (section 1); the chapter map's pages and `site:` change with it.
- An ADR folder `ROOT/<folder>` moves back with the pages: `adr_pages: ROOT/adr` becomes `adr`, and the links to its pages become relative paths (`arc42-decisions` `form.md` section 7).
- The style partial moves back beside the 1.4 page as `diagram-style.d2` with its includes changed to match. A partial under another name is renamed, since the plain name is fixed; the rename is in the diff. `diagram_style` is removed.
- A `README.adoc` navigation page (section 3); `antora.yml` and `nav.adoc` are deleted; the unit's content source is removed from the playbook.
- A Subsystem documentation gets `system: { repo, branch, path }` (section 2), proposed from the System documentation's content source in the playbook and confirmed in R1. Its `arc42.local.yml` and the `.gitignore` entry stay; a unit without one gets them when the System documentation sits in another repository and the user names a local checkout of it (section 2).
- Then offer the bridge (section 6).
