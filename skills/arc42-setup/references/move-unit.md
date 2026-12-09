# Move unit

Revise moves one Documentation unit, a System documentation shell included, to another folder or repository (ADR 0022). The unit's files move unchanged; only the pointers and links to and from it change, so every unit in reach still passes CR-SET-03, CR-LNK-01, CR-LNK-02 and CR-LNK-03. `SKILL.md` (R1 item 10, R2) points here. Link forms are the link table of `companion/skill-behaviour.md` and Site reference section 7.

## Contents

1. [Ask](#1-ask)
2. [Find what is in reach](#2-find-what-is-in-reach)
3. [Draft the move](#3-draft-the-move)
4. [Out of reach](#4-out-of-reach)
5. [Verify](#5-verify)

## 1. Ask

One question with your proposal: the unit and its new place, a folder of this repository or of a local checkout of another repository. "Move the System documentation `docs/system/` to `architecture/system/`? Its subsystem Payment's pointer and links change with it." A new repository must already exist as a local checkout; the skill creates no repository and pushes nothing. Ask for the new repository's URL and default branch when its checkout has no `origin`.

**Done when** the unit, its new folder and, across repositories, the new repository's checkout, URL and branch are confirmed.

## 2. Find what is in reach

The units in reach are the units of this repository, of the new repository's checkout, and of every local checkout a record names (`system_checkout` in an `arc42.local.yml`, a local content source of the playbook). List, before drafting:

- **The ADR folder** when `adr_pages` names one outside the unit folder: the folder, and every link between it and the unit's pages.
- **Links into the unit** on every page of the other units in reach: links whose target resolves into the old folder (relative links, forge URLs of the old repository and path); under Antora, xrefs into the unit's component stay as they are, because the component name moves with `antora.yml`.
- **Links out of the unit**: its relative links into other units, and its forge URLs of the repository it leaves or enters (a link within one repository is relative, across repositories the forge URL on the default branch).
- **Pointers:** the `system:` pointers of its subsystems (moving a System documentation); the unit's own `system:` and `system_checkout` (moving a Subsystem documentation; a relative checkout path changes with the folder); the playbook content sources (each `start_path` or `start_paths` entry that resolves to the old folder, `sites/antora.md` section 9, Start paths; and `url` across repositories) in the playbook and in every preview playbook; `site.playbook` of each unit whose path to the playbook changes.
- **Files outside the unit that name its folder:** the `.gitignore` entry for `arc42.local.yml`, the `.gitattributes` entry for `diagrams/*.svg`, the agent pointer line in `AGENTS.md` or `CLAUDE.md`, and the entry stylesheet's hook entries (`presentation.md` section 4: `supplemental_files` `contents:`, `docinfo.html` build steps, `extra_css`, `customCss`, Sass load paths).

**Done when** every link and pointer to or from the unit is listed with its file and line, in reach or out of reach.

## 3. Draft the move

- Every file of the unit folder moves to the new folder unchanged, `arc42.yml` included (its chapter map is relative to the unit folder). Move them without staging; on the yes of the Write review, `git add` on the old and the new paths records each as a rename (git detects it by content), so history follows.
- **An ADR folder outside the unit folder** (`adr_pages` with `../`): within one repository it stays where it is; `adr_pages` gets its path relative to the new unit folder, and the links between the chapter 9 (and chapter 4) page and the ADR pages get their new relative targets, on both sides. Into another repository it moves along into the new unit folder (it must stay in the unit's repository), `adr_pages` becomes that path, and the links change the same way. An ADR folder inside the unit folder moves with it, and `adr_pages` stays.
- Each listed link and pointer gets its new target, in the form its new position needs: relative ↔ forge URL when the unit changes repository. Only the link target changes; the link text and every other byte of the line stay.
- **Antora start paths.** A literal entry naming the old folder (`start_path: docs/system`, or `docs/system` in `start_paths`) is rewritten to the new folder, in the form the key already has (one item of a comma-separated string or of an array changes, the rest stays). An entry with a glob, braces or a leading `!` (`docs/*`, `docs/{system,payment}`, `'!docs/legacy'`) stays as written. When, after the move, no entry of the content source resolves to the new folder (a glob that matched `docs/system` does not match `architecture/system`, or an `!` entry now excludes it), add the new folder as one literal entry at the end of that source's `start_paths`, in the form the key already has (`start_paths: docs/*` becomes `start_paths: docs/*, architecture/system`): the smallest change that keeps the unit published, and last, so no `!` entry before it drops it. A `start_path` is always literal, so it is rewritten, never extended.
- The out-of-unit files of section 2 get their new paths; a line for the old folder goes, a line for the new folder comes.
- A site build that finds pages by a pattern or a source folder (`asciidoctor -R docs 'docs/**/*.adoc'`, MkDocs' `docs_dir`, a Docusaurus docs path) names no unit folder, but still decides what is published. When the new folder falls outside it, propose the smallest change that keeps the unit published (one more pattern or source) with the published pages in the same folder layout as the sources, so relative links between units still resolve on the site, with every copy step it implies, in the same write; a build file another team owns gets it as a hand-off instead (`presentation.md` section 5).
- Moving into another repository: the old repository keeps nothing of the unit; `.gitignore`, `.gitattributes` and agent pointer entries move to the new repository's files. A Diagram bridge workflow moves too when no other unit of the old repository uses it.

Take the move through one Write review (`skill-behaviour.md`): `changes` and the diff view show that the moved files differ only in the updated links. On no, delete the new files and `git restore` the old ones.

**Done when** every listed item in reach is drafted, and no moved file differs from its original but in an updated link.

## 4. Out of reach

A unit whose files are not in reach (a subsystem in another repository without a local checkout) keeps its old links. The hand-off lists each, as `user`: the repository, the file and line, the old target and the new one ("payment-service `docs/payment/arc42.yml`: `system.path` `docs/system` → `architecture/system`"). Across repositories, add that the new repository must be pushed before forge links to it resolve: until then `arc42-check` reports them unverified (CR-LNK-08) or, for a branch that does not exist yet, CR-LNK-02.

**Done when** every item out of reach is in the hand-off with its new target.

## 5. Verify

Run the check in each repository that holds a changed unit. Every unit in reach shall report no CR-SET-03, CR-LNK-01, CR-LNK-02 or CR-LNK-03. Fix every such finding in the links you changed, then run the check again. Findings the unit had before the move stay theirs.

**Done when** those four rules report nothing for any unit in reach, or each remaining finding is a link out of reach listed in section 4.
