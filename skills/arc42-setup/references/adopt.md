# Adopt: detecting an existing arc42 document

What Adopt reads, what it proposes, and the only changes it may make to pages that already exist. The detection procedure itself is in `companion/skill-behaviour.md`; this file adds what `arc42-setup` needs beyond it. What depends on the Site (how units are found, the site, mode and system pointer, the renderer, page names) is in section 9 of each Site reference, `sites/plain.md` and `sites/antora.md`.

## Contents

1. [Find the units](#1-find-the-units)
2. [Mode, format, site, language](#2-mode-format-site-language)
3. [Chapter map](#3-chapter-map)
4. [What may change in existing pages](#4-what-may-change-in-existing-pages)
5. [Missing chapters](#5-missing-chapters)
6. [Existing conventions](#6-existing-conventions)
7. [Below the threshold](#7-below-the-threshold)
8. [Chapters not in plugin form](#8-chapters-not-in-plugin-form)

## 1. Find the units

- Each Site finds units its own way (Site reference section 9, units): Antora first, through the repository's playbooks, then plain in every folder no playbook claims.
- A folder that already holds `arc42.yml` is not adopted: it is a Revise.

## 2. Mode, format, site, language

| Value | Source |
|---|---|
| site, mode | Site reference section 9 |
| format | the page files: `.adoc` → `asciidoc`, `.md` → `markdown` |
| language | the language of the pages' prose, as a BCP-47 tag (`de` for German headings and prose) |
| system pointer | Site reference section 9 |
| building-block key | from the system's chapter 5 level-1 heading for this subsystem, else from its name |
| ADR template | the body parts of the existing chapter 9 ADRs (lead words or sub-headings, in any language), matched against `companion/adr-templates.md` section 4: Context, Decision, Consequences only → `nygard`; Context and problem, Decision drivers, Considered options, Decision outcome … → `madr`; a first-sentence summary, Context, Considered options, Decision, Consequences, Confirmation → `default`. Parts that match none of the three → custom, starting from their form. ADRs in more than one form → name each form with its ADR ids and ask which one new ADRs follow. No ADRs → `default`. A subsystem → "inherit from the system" first. |
| ADR layout | an **ADR folder** when ADRs sit one per page: the folder (under Antora, the module, or the folder inside a module) of the pages chapter 9 links as ADRs; else a folder in the unit's repository whose pages start with a number and are titled as decisions (adr-tools `doc/adr/`, MADR `docs/decisions/`, an Antora ADR module or `modules/ROOT/pages/adr/`). Name it with the pages that told (`doc/adr/0001-record-architecture-decisions.md`, `0002-use-postgresql.md`, …) and propose `adr_pages` as the path relative to the unit folder (plain), or under Antora the module name (`adr`) or `<module>/<folder>` for a folder inside a module (`ROOT/adr`). A page of the folder is an ADR page when its file name starts with a number, its title carries an ADR id, or chapter 9 links it; the chapter 9 page and the custom ADR template file never are. This is the rule the check reads the folder by, so every other page (an ADR template, an index or a README without a number, an id or a link from chapter 9) is excluded, and the proposal names each one as excluded (`doc/adr/README.md`, `doc/adr/template.md`: not ADR pages, not read). The ADR template row reads their body parts as it reads chapter 9's. No such folder → all ADRs on the chapter 9 page, no `adr_pages`. |
| renderer | Site reference section 5 |

Each value goes into the proposal with its source file.

## 3. Chapter map

- Recognise each chapter by its heading: its arc42 number (`== 1. Einführung und Ziele`, `= 5 Building Block View`) or its arc42 title in the document's language. Sections 1.1–1.4 and 10.1–10.2 are recognised the same way, on their chapter's page or on a page of their own (`quality-goals.adoc` → 1.2).
- The map entry is the page holding the heading, as the Site names it (Site reference section 9, chapter map), and the fixed anchor of `scaffold.md` section 1.
- Pages that are not arc42 chapters (`hardware.adoc`, `safety.adoc`) stay unmapped and untouched; name them in the proposal.
- **Chapter 9 from an ADR folder's index page.** When no page carries a recognisable chapter 9 heading and the ADR folder (section 2) has an index page (Antora `index.adoc`; plain `README.<ext>` or `index.<ext>`) whose title, compared without case and without a leading number, is one of "Architecture Decision Records", "Architecture Decision Log", "Decision Log", "Decisions", "ADRs", or `label:chapter.9` in the document's language, that page is chapter 9: map it (under Antora by its page id: `adr:index.adoc` for the module `adr`, `adr/index.adoc` for `ROOT/adr`) and add chapter 9's fixed anchor above its title, as for any mapped chapter. It stays excluded from the ADR pages. No other title qualifies, and a page with a real chapter 9 heading wins: the index page then stays unmapped. In the proposal: "Chapter map: `adr:index.adoc` ('Architecture Decision Records') is chapter 9; I add `[[section-design-decisions]]` above its title."
- A chapter with no recognisable heading is missing (section 5).

## 4. What may change in existing pages

Every page that existed before stays byte-identical except:

1. **Fixed anchors.** On the line above each mapped heading, the fixed anchor (`[[section-…]]` / `<a id="section-…"></a>`). Every id the heading rendered before stays on it as an alias, written as "An alias on a heading" in `skill-behaviour.md` says. In Markdown, an existing anchor line stays below the fixed one. In AsciiDoc the fixed anchor is the heading's only block anchor: an existing block anchor (`[[quality-goals]]`, `[#quality-goals]`) moves inline to the start of the title (roles it carried stay in an attribute line), and a section heading (`==` and deeper) with no explicit id keeps its generated id inline unless `sectids` is unset (a page title, `= …`, has no generated id and gets none). Compute the generated id from the title with the effective `idprefix` and `idseparator`, each taken from the first of these that sets it (Antora's precedence): the playbook's `asciidoc.attributes` set hard (a plain value, Antora's default), then `antora.yml`'s `asciidoc.attributes` set hard, then the page header, then a value set soft (ending in `@`) in `antora.yml`, then one set soft in the playbook, else Asciidoctor's defaults `_` and `_`; on a plain Site only the page header and the defaults apply (`== Quality Goals` → `_quality_goals`; under `idprefix: ''` and `idseparator: '-'`, `quality-goals`). Keep it always, without searching for links first: links from outside the repository cannot be searched. So `== Quality Goals` becomes `[[section-quality-goals]]` above `== [[quality-goals]]Quality Goals`, and CR-LNK-11 reports nothing on the adopted pages. These are part of the confirmed proposal. On an ADR page whose title carries an ADR id (`<PREFIX>-<digits>`, such as `ADR-07`; an adr-tools title `1. …` carries none), the anchor `adr-<n>` goes on its title the same way: the id in lower case, its digits as the id writes them (`ADR-07` → `adr-07`, `ADR-0007` → `adr-0007`; a kept prefix stays, `SYS-014` → `sys-014`); an ADR page changes in nothing else (no id added, no field moved: that is `arc42-decisions` Sharpen, through the hand-off).
2. **Markers the user accepted.** Each offer is its own yes or no in the combined proposal; on no, the page stays as it is.
   - A chapter that holds only official-template help (`ifdef::arc42help[]` blocks) or nothing below its heading is offered the `arc42:not-yet-written` marker comment alone, written on the line after the heading (in chapter 5 of a subsystem, after the up-link of item 4).
   - A chapter or section whose content (as `companion/skill-behaviour.md`, Not yet written, defines it; its sub-sections count) is nothing but **placeholder words** is offered the marker in place of them, naming the words found ("Chapter 11 holds only `TBD`: replace it with the Not-yet-written marker? (y/n)"). The placeholder words are those of CR-BP-03: `TODO`, `TBD` and `FIXME` in upper case only, `N/A` in any case (`n/a`, `N/a`). Each content line holds one such word as a whole word, with at most a list marker before it (`-`, `*`, `.`, `1.`) and punctuation around it (`TBD.`, `TODO:`, `(N/A)`). Any other word on such a line (`TODO: describe the risks`), and a lower-case `tbd`, `todo` or `fixme`, is other content: the section is not offered. On yes, the first placeholder line becomes the marker comment and under it the visible line `label:chapter.not-yet-written` followed by a full stop, and every other placeholder line of the section is deleted; headings, anchors, comments, help blocks and the up-link stay where they are. The section then counts as Not yet written. On no, CR-BP-03 keeps reporting the words and the section counts as written, so a chapter with a strict form also draws CR-SET-06 and its Sharpen item (section 8). A placeholder word beside other content is never touched.
3. **One navigation line per new page** in the existing navigation page (`README`, `index`, `nav.adoc`), at its chapter's place.
4. **The chapter 5 up-link the user accepted** (Subsystem documentation only). When the subsystem's chapter 5 lacks the up-link to its level-1 entry, the combined proposal offers it; on yes, the one line of `scaffold.md` section 6 goes on the line after chapter 5's heading, before any `arc42:not-yet-written` marker, as in a scaffolded chapter 5. On no, the line goes to `user (chapter 5)` in the hand-off. The same holds in Revise when attaching.
5. **The 1.1 section, when chapter 1 has no 1.1 heading**: its fixed anchor, heading, marker and visible line on chapter 1's page (section 5, A missing 1.1). Not a choice: Adopt always adds it.

Everything else Adopt writes is a new file. Headings, prose, existing diagrams (PlantUML, images, D2 in another style) and ids such as `QG-1` or `AE-1` stay as they are, in the document's language.

## 5. Missing chapters

| Missing | Proposal |
|---|---|
| a required chapter of a Subsystem documentation (1, 3, 5) | scaffold it; the proposal says that declining leaves CR-SET-04 (error) |
| 1.1, when chapter 1's page exists | a **fixed item, not a choice**: never offered as `absent`, never in the group below (A missing 1.1, below) |
| any other chapter or section | all of them as **one group**, scaffold yes or no; on no, each is `absent` in the chapter map |

**A missing 1.1.** 1.1 holds the Why every other writing skill needs (the Why gate), so Adopt never records `"1.1": absent`. When chapter 1's page has no 1.1 heading, the proposal names it as a fixed item ("1.1 is missing: I add its heading on chapter 1's page, Not yet written; `arc42-purpose` writes it next"). It gets **no page of its own**. On chapter 1's page, one level below the chapter heading, before chapter 1's first sub-heading (at the end of the page when it has none), add the section with its fixed anchor, its heading, the marker and the visible line, with a blank line before and after, as `scaffold.md` section 3 writes them (no help text). Under Antora, where chapter 1's heading is the page title (`= …`):

```asciidoc
[[section-requirements-overview]]
== label:section.1.1

// arc42:not-yet-written
label:chapter.not-yet-written.
```

On a plain Site the heading is one level below chapter 1's `==` heading (`=== label:section.1.1`; Markdown `### label:section.1.1` under `<a id="section-requirements-overview"></a>`, with `<!-- arc42:not-yet-written -->`). The chapter map's `1.1` is chapter 1's page with the anchor `section-requirements-overview`. Besides the fixed anchors (section 4), these lines are the only addition to chapter 1's page; the hand-off names `arc42-purpose` for its content.

A scaffolded chapter is a new page in the page form of `scaffold.md`, named by the Site from its page slug (Site reference section 1). A missing section other than 1.1 whose chapter page exists becomes a page of its own with the section as its top heading, named by the Site from its section slug (Site reference section 1), with these slugs: 1.2 `quality-goals`, 1.3 `stakeholders`, 1.4 `documentation-conventions`, 10.1 `quality-requirements-overview`, 10.2 `quality-scenarios`. Headings on new pages, and a 1.1 heading Adopt adds, are Labels: in a non-English unit, ask once for each Label the document lacks (offer 5 of Start).

## 6. Existing conventions

Pages or sections holding writing, naming or diagram rules (`diagram-conventions.adoc`, `naming-conventions.adoc`, "Konventionen") are existing conventions. In the proposal, offer for 1.4:

1. **Link** (recommended): 1.4 holds one link to each conventions page; the pages stay where they are.
2. **Move**: 1.4 holds the text of those pages; the old pages stay untouched, and the hand-off names them for the user to delete.
3. Neither: 1.4 as it is, or the default guide offers (Start offers 1 and 2) when there is no 1.4 content at all.

A 1.4 that does not exist yet is a missing section (section 5). An existing Antora style partial under another name (`partials/d2-style.d2`) keeps its name, recorded as `diagram_style`; the Diagram guide offer then does not add a second style file.

Every AsciiDoc unit gets a style file, and the Site's style-file item settles it (Site reference section 9): under Antora one style-partial item, always, with no "none" answer; on a plain Site, writing a missing `diagram-style.d2` as a fixed item.

**Diagram guide with adopted diagram sources.** When the unit keeps adopted diagram sources (D2 files rendered through `d2::` macros, or another notation such as Structurizr, PlantUML or Mermaid), the Diagram guide you write opens with one sentence that names them as kept and edited in place, in place of the default first sentence: "New diagrams are D2 inside their page and use only the classes of the partial `diagram-style.d2`; the adopted diagrams in `partials/quality-tree.d2`, `partials/solution-overview.d2` and the Structurizr views stay where they are and are edited in place." Without adopted sources, the default sentence stays.

## 7. Below the threshold

Documentation that does not reach the arc42 threshold is never restructured: "This doesn't look like arc42; start a new unit in `docs/arc42/`?" On yes, run Start in that new folder. The existing files stay untouched.

## 8. Chapters not in plugin form

Adopt never restructures a chapter, also when the user asks it to "rework everything": the owning skill's Sharpen mode does that, starting with one write that only restructures and changes no wording. Adopt's part is the hand-off.

- **Which:** exactly the CR-SET-06 findings of the check run at the end of Adopt (step A5, `check --offline --unit <unit>`, read as printed): each names its chapter or section in its message (`chapter 1.2 is not in plugin form`, or an ADR page) and its owner after the arrow. Nothing you judge yourself becomes a Sharpen item: a chapter CR-SET-06 does not report gets none, whatever else you noticed in it, and another finding you could not fix goes under its owner with its rule id (`companion/hand-off.md`). Only when the check could not run at all, judge each written chapter as CR-SET-06 does (not Not yet written, and without the fixed elements of its strict form: its table header Labels, its field names or its entry id anchors), and say so in the `user` item that names the steps not validated: "Sharpen items judged without the check".
- **Item:** one per chapter or section, under the owner the finding names, with the mode first: "Sharpen <key>, not in plugin form yet." The key is the section's key (`1.2`) or, for a whole chapter, "chapter N": "`arc42-quality-goals`: Sharpen 1.2, not in plugin form yet." and "`arc42-risks`: Sharpen chapter 11, not in plugin form yet." ADR pages CR-SET-06 reports go into one chapter 9 item, named after a comma before the full stop: "`arc42-decisions`: Sharpen chapter 9, not in plugin form yet, ADR pages `0002-use-postgresql.md`, `0003-use-kafka.md`."
- **Order:** the hand-off chain order of `companion/hand-off.md` (`arc42-stakeholders` before `arc42-quality-goals`), and one owner's items by ascending key (`arc42-views`: 3, then 5).

Worked example F: 1.2 is a prose list of goals and 1.3 a bullet list of roles; the hand-off holds, in this order:

```markdown
- `arc42-stakeholders`: Sharpen 1.3, not in plugin form yet.
- `arc42-quality-goals`: Sharpen 1.2, not in plugin form yet.
```
