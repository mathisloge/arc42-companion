# Scaffold forms

The files `arc42-setup` writes for a unit, in both formats and on both Sites. What depends on the unit's Site is in its **Site reference**, `sites/plain.md` or `sites/antora.md`, cited here by section number. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed.

## Contents

1. [Chapters and page slugs](#1-chapters-and-page-slugs)
2. [Setup record](#2-setup-record)
3. [Page form](#3-page-form)
4. [Chapter 1 and chapter 10 pages](#4-chapter-1-and-chapter-10-pages)
5. [Fill-in forms for chapters 3 to 9, 11 and 12](#5-fill-in-forms-for-chapters-3-to-9-11-and-12)
6. [Subsystem additions](#6-subsystem-additions)
7. [Agent pointer line](#7-agent-pointer-line)
8. [System documentation shell](#8-system-documentation-shell)

## 1. Chapters and page slugs

One page per chapter, named by the Site from its slug (Site reference section 1). Sections 1.1–1.4 sit on the chapter 1 page, 10.1–10.2 on the chapter 10 page.

| Key | Heading | Fixed anchor | Page slug |
|---|---|---|---|
| `1` | `label:chapter.1` | `section-introduction-and-goals` | `introduction-and-goals` |
| `1.1` | `label:section.1.1` | `section-requirements-overview` | (chapter 1 page) |
| `1.2` | `label:section.1.2` | `section-quality-goals` | (chapter 1 page) |
| `1.3` | `label:section.1.3` | `section-stakeholders` | (chapter 1 page) |
| `1.4` | `label:section.1.4` | `section-documentation-conventions` | (chapter 1 page) |
| `2` | `label:chapter.2` | `section-architecture-constraints` | `architecture-constraints` |
| `3` | `label:chapter.3` | `section-context-and-scope` | `context-and-scope` |
| `4` | `label:chapter.4` | `section-solution-strategy` | `solution-strategy` |
| `5` | `label:chapter.5` | `section-building-block-view` | `building-block-view` |
| `6` | `label:chapter.6` | `section-runtime-view` | `runtime-view` |
| `7` | `label:chapter.7` | `section-deployment-view` | `deployment-view` |
| `8` | `label:chapter.8` | `section-concepts` | `concepts` |
| `9` | `label:chapter.9` | `section-design-decisions` | `architecture-decisions` |
| `10` | `label:chapter.10` | `section-quality-scenarios` | `quality-requirements` |
| `10.1` | `label:section.10.1` | `section-quality-requirements-overview` | (chapter 10 page) |
| `10.2` | `label:section.10.2` | `section-quality-scenarios-by-goal` | (chapter 10 page) |
| `11` | `label:chapter.11` | `section-technical-risks` | `technical-risks` |
| `12` | `label:chapter.12` | `section-glossary` | `glossary` |

Anchors and page slugs are the same in every language.

## 2. Setup record

`<unit-folder>/arc42.yml`, header comment verbatim, every key quoted, every value typed:

```yaml
# Setup record of this arc42 documentation unit, written by the arc42-companion skills.
# Every value was confirmed by the user. Edit by running a skill, or by hand with care.
version: 1
mode: <single-repo | system | subsystem>
format: <markdown | asciidoc>
site: <the Site's block, Site reference section 2>
language: <BCP-47 tag>
chapters:
  "1":    { page: <introduction-and-goals>, anchor: section-introduction-and-goals }
  "1.1":  { page: <introduction-and-goals>, anchor: section-requirements-overview }
  "1.2":  { page: <introduction-and-goals>, anchor: section-quality-goals }
  "1.3":  { page: <introduction-and-goals>, anchor: section-stakeholders }
  "1.4":  { page: <introduction-and-goals>, anchor: section-documentation-conventions }
  "2":    { page: <architecture-constraints>, anchor: section-architecture-constraints }
  "3":    { page: <context-and-scope>, anchor: section-context-and-scope }
  "4":    { page: <solution-strategy>, anchor: section-solution-strategy }
  "5":    { page: <building-block-view>, anchor: section-building-block-view }
  "6":    { page: <runtime-view>, anchor: section-runtime-view }
  "7":    { page: <deployment-view>, anchor: section-deployment-view }
  "8":    { page: <concepts>, anchor: section-concepts }
  "9":    { page: <architecture-decisions>, anchor: section-design-decisions }
  "10":   { page: <quality-requirements>, anchor: section-quality-scenarios }
  "10.1": { page: <quality-requirements>, anchor: section-quality-requirements-overview }
  "10.2": { page: <quality-requirements>, anchor: section-quality-scenarios-by-goal }
  "11":   { page: <technical-risks>, anchor: section-technical-risks }
  "12":   { page: <glossary>, anchor: section-glossary }
labels: {}
diagram_bridge: <true | false>
```

`<slug>` is the page the Site names from that slug (Site reference section 1): `01-introduction-and-goals.md` on a plain Site, `index.adoc` under Antora.

- `labels:` holds only the Label texts the user gave for a non-English unit, keyed by Label key; `{}` otherwise. A Subsystem documentation keeps none (it reads its system's).
- The Site's own fields and files: `diagram_bridge`, `diagram_style`, a Subsystem documentation's system pointer and `arc42.local.yml` (Site reference section 2).
- `adr_template: <default | nygard | madr | path>` goes last, with the value confirmed in the combined proposal. A subsystem that inherits from its system leaves the line out; write it only when the user overrides. A custom path is relative to the unit folder, at the location `companion/adr-templates.md` section 5 gives.
- `adr_pages: <folder or module>` after `adr_template`, only when the user chose an ADR folder (SKILL.md Start step 1, item 8): a folder path relative to the unit folder on a plain Site, anywhere in the unit's repository (`adr`, `../../doc/adr`); under Antora a module of the unit's component (`adr`, pages in `modules/adr/pages/`) or a folder inside one written `<module>/<folder>` (`ROOT/adr`, pages in `modules/ROOT/pages/adr/`). Never inherited: a subsystem writes its own or none. A new folder is created with a `.gitkeep` (under Antora `modules/adr/pages/.gitkeep` or `modules/ROOT/pages/adr/.gitkeep`), so it exists for CR-SET-03 before the first ADR page; `arc42-decisions` writes the ADR pages and the index (chapter 9 keeps its fill-in form and marker until then).
- `trackers:` only after a yes to the trackers offer (SKILL.md Start step 2, offer 7), after `adr_template`: one entry per accepted prefix, the prefix quoted, mapped to its URL pattern holding `{id}` (`"SHOP-": https://example.atlassian.net/browse/SHOP-{id}`, `"#": https://github.com/<owner>/<repo>/issues/{id}`, `"AB#": https://dev.azure.com/<org>/<project>/_workitems/edit/{id}`). A subsystem inherits its system's map and writes only the prefixes it adds or overrides; no `trackers:` key when it adds none. *Work items* fields of ADRs and risk items use these short references (CR-LNK-10). The plugin never creates or edits tracker items.

## 3. Page form

Every page: the fixed anchor, the heading, the marker, then the help text of its key from `arc42/en/help.md` (1.4: `companion/help-1.4.md`) as a comment, copied line by line. No rendered placeholder prose.

**The marker** is two lines: the `arc42:not-yet-written` comment, and under it the visible line `label:chapter.not-yet-written` followed by a full stop ("Not yet written."), so a reader sees the gap. Wherever this skill scaffolds a page or removes a marker (for a guide, a custom ADR template link, the system's chapter 5), both lines go together. Adopt adds the comment alone to an existing chapter that holds only help or nothing (`adopt.md` section 4, item 2), both lines in place of a placeholder-only body (the same item) and in a 1.1 section it adds (`adopt.md` section 5), and removes a visible line only together with its comment.

**Heading levels.** Chapters are headings at the Site's chapter level (Site reference section 1: level 2 on a plain Site, level 1 under Antora). Sections 1.1–1.4 and 10.1–10.2 sit one level below their chapter. An entry heading (a chapter 5 level-1 entry, an ADR, a concept) sits one level below the heading that holds it: the chapter heading, or in chapters 1 and 10 its section or group heading; so an ADR is `###` / `===` on a plain Site and `==` under Antora. A level is never skipped (Asciidoctor warns "section title out of sequence", Markdown lint MD001). The forms in this file show the plain levels.

Markdown:

```markdown
<a id="section-context-and-scope"></a>
## label:chapter.3

<!-- arc42:not-yet-written -->
label:chapter.not-yet-written.

<!--
<help text of key 3, line by line>
-->
```

AsciiDoc (every help line behind `// `):

```asciidoc
[[section-context-and-scope]]
== label:chapter.3

// arc42:not-yet-written
label:chapter.not-yet-written.

// <help text of key 3, line by line>
```

## 4. Chapter 1 and chapter 10 pages

Each mapped section gets its own anchor, heading, marker and help. Chapter 1's own marker and help sit between the chapter heading and the 1.1 anchor; chapter 10's between its heading and the 10.1 anchor. Markdown shown; AsciiDoc follows section 3.

```markdown
<a id="section-introduction-and-goals"></a>
## label:chapter.1

<!-- arc42:not-yet-written -->
label:chapter.not-yet-written.

<!--
<help text of key 1>
-->

<a id="section-requirements-overview"></a>
### label:section.1.1

<!-- arc42:not-yet-written -->
label:chapter.not-yet-written.

<!--
<help text of key 1.1>
-->

<a id="section-quality-goals"></a>
### label:section.1.2

<!-- arc42:not-yet-written -->
label:chapter.not-yet-written.

<!--
<help text of key 1.2>
-->

<a id="section-stakeholders"></a>
### label:section.1.3

… marker and help of 1.3

<a id="section-documentation-conventions"></a>
### label:section.1.4

… marker and help of 1.4, or the guides (below)
```

**1.4 with guides.** When the user accepts a guide, write it into 1.4 (the Writing guide in the one style the user chose) in place of 1.4's marker and help, and remove chapter 1's own marker too (the chapter now has content). Guide text: `companion/default-conventions.md`. The style file goes where the Site puts it (Site reference section 4); an AsciiDoc unit gets it with or without the guides. When the user declines both guides, 1.4 keeps its marker and help.

Chapter 10: the same shape with `label:chapter.10`, then 10.1 and 10.2.

## 5. Fill-in forms for chapters 3 to 9, 11 and 12

Each goes into a second comment after the page's help comment, so it stays out of the rendered page. Markdown wraps the whole form in one `<!-- -->`; AsciiDoc puts `// ` before every line. A user fills a form in by copying it out of the comment. Each form follows the owning skill's form (documentation-structure.md section 12); a diagram stays a placeholder line, because a D2 block inside a comment would be read as a diagram. Entry headings follow the heading levels of section 3.

**Chapter 3, interfaces** (written by `arc42-views`; one row per interface with a communication partner; a partner's further rows link its `cp-` anchor):

```markdown
<the context diagram, diagram id `context-<subject key>`, with its Notation line>

| label:context.partner | label:context.interface | label:context.started-by | label:context.input | label:context.output |
|---|---|---|---|---|
| <a id="cp-<key>"></a><Partner> | <a id="if-<key>"></a><Interface name> | <the partner or the system, whoever starts the interaction> | <what the system receives over it, or —> | <what the system sends over it, or —> |
```

```asciidoc
<the context diagram, diagram id `context-<subject key>`, with its Notation line>

[.arc42-table.arc42-partner,cols="2,2,2,3,3", options="header"]
|===
| label:context.partner | label:context.interface | label:context.started-by | label:context.input | label:context.output
| [[cp-<key>,<Partner>]]<Partner> | [[if-<key>,<Interface name>]]<Interface name> | <the partner or the system, whoever starts the interaction> | <what the system receives over it, or —> | <what the system sends over it, or —>
|===
```

**Chapter 4, Approach** (written by `arc42-decisions`; one block per Approach):

```markdown
<a id="sa-<nn>"></a>
### SA-<nn> <the approach in a few words>

<One sentence: what the system does, so that the goal holds.>

*label:approach.serves*: [<goal or constraint name>](<link to its QG or CON id>) · *label:approach.details*: [<ADR id, block or concept>](<link to its adr-, bb- or concept- anchor>)
```

```asciidoc
[#sa-<nn>.arc42-entry.arc42-approach]
=== SA-<nn> <the approach in a few words>

<One sentence: what the system does, so that the goal holds.>

[.arc42-fieldline]
_label:approach.serves_: <link to its QG or CON id>[<goal or constraint name>] · _label:approach.details_: <link to its adr-, bb- or concept- anchor>[<ADR id, block or concept>]
```

**Chapter 5, level-1 entry** (one per level-1 building block). The `label:building-block.subsystem-documentation` row only in a System documentation, for each subsystem:

```markdown
<a id="bb-<key>"></a>
### <Building block name>

| | |
|---|---|
| label:building-block.subsystem-documentation | [<Subsystem name>](<link to the subsystem's chapter 1>#section-introduction-and-goals) |
```

```asciidoc
[#bb-<key>.arc42-entry.arc42-block]
=== <Building block name>

[horizontal.arc42-fields]
label:building-block.subsystem-documentation:: <link to the subsystem's chapter 1>[<Subsystem name>]
```

In AsciiDoc the entry heading sits exactly one level below the heading above it: `===` right under the chapter heading (`==`), `====` under a level-1 heading of its own such as the template's whitebox heading. Asciidoctor warns "section title out of sequence" when a level is skipped.

**Chapter 6, runtime scenario** (written by `arc42-views`; one block per selected scenario):

```markdown
<a id="rs-<nn>"></a>
### RS-<nn> <the scenario>

| | |
|---|---|
| label:runtime.why-kept | <the criterion it was selected by, or the QG or QS ids it shows, linked> |

<the sequence diagram, diagram id `runtime-<short name>`, with its Notation line>
```

```asciidoc
[#rs-<nn>.arc42-entry.arc42-runtime]
=== RS-<nn> <the scenario>

[horizontal.arc42-fields]
label:runtime.why-kept:: <the criterion it was selected by, or the QG or QS ids it shows, linked>

<the sequence diagram, diagram id `runtime-<short name>`, with its Notation line>
```

**Chapter 7, deployment nodes** (written by `arc42-views`; one table per environment that has a diagram, one row per node):

```markdown
<the deployment diagram, diagram id `deployment-<subject key>`, with its Notation line>

| label:deployment.node | label:deployment.runs | label:deployment.why |
|---|---|---|
| <a id="node-<key>"></a><Node> | [<Block>](<link to its bb- anchor>), … | <why these blocks run on this node> |
```

```asciidoc
<the deployment diagram, diagram id `deployment-<subject key>`, with its Notation line>

[.arc42-table.arc42-node,cols="2,2,4", options="header"]
|===
| label:deployment.node | label:deployment.runs | label:deployment.why
| [[node-<key>,<Node>]]<Node> | <link to its bb- anchor>[<Block>], … | <why these blocks run on this node>
|===
```

**Chapter 8, concept** (written by `arc42-concepts`; one block per concept, the Code field optional):

```markdown
<a id="concept-<slug>"></a>
### <The concept's name, naming the rule>

<The rule: what a developer of this system does.>

**label:concept.why.** <The force in this system that makes the rule necessary.>

**label:concept.limits.** <Where the rule stops working and what is done there instead.>

*label:concept.applies-to*: [<Block>](<link to its bb- anchor>), … · *label:concept.code*: [<example>](<link into the code>)
```

```asciidoc
[#concept-<slug>.arc42-entry.arc42-concept]
=== <The concept's name, naming the rule>

<The rule: what a developer of this system does.>

*label:concept.why.* <The force in this system that makes the rule necessary.>

*label:concept.limits.* <Where the rule stops working and what is done there instead.>

[.arc42-fieldline]
_label:concept.applies-to_: <link to its bb- anchor>[<Block>], … · _label:concept.code_: <link into the code>[<example>]
```

**Chapter 9, ADR**: the fields and title of `companion/adr-templates.md` section 2, then the body parts of the unit's effective ADR template (section 1 there), each as its lead word and a one-line hint. The form keeps every field row, each hint saying when the row is written, so the user deletes the rows that stay empty. With `default`:

```markdown
<a id="adr-<nn>"></a>
### ADR-<nn> <the decision as an imperative phrase>

| | |
|---|---|
| label:adr.status | proposed, accepted, rejected: <reason>, superseded or deprecated |
| label:adr.superseded-by | <ADR id; only on a superseded ADR> |
| label:adr.date | <YYYY-MM-DD of the last status change> |
| label:adr.winning-goal | <link to the QG id; only when goals were traded> |
| label:adr.deviates-from | <link to the system item; only on a deviation> |
| label:adr.work-items | <links to the tracker items of the follow-up work; only when tracked> |

<One sentence: the decision, the goal it serves, the downside it accepts.>

**Context.** <Two or three sentences of facts.>

**Considered options.** <The chosen option first; each other option with the reason it was rejected.>

**Decision.** <Chosen: X, because …; the goal that lost and its Guarantee.>

**Consequences.** <Good: … Bad: …>

**Confirmation.** <The fitness function and the QS ids it measures.>
```

```asciidoc
[#adr-<nn>.arc42-entry.arc42-adr]
=== ADR-<nn> <the decision as an imperative phrase>

[horizontal.arc42-fields]
label:adr.status:: proposed, accepted, rejected: <reason>, superseded or deprecated
label:adr.superseded-by:: <ADR id; only on a superseded ADR>
label:adr.date:: <YYYY-MM-DD of the last status change>
label:adr.winning-goal:: <link to the QG id; only when goals were traded>
label:adr.deviates-from:: <link to the system item; only on a deviation>
label:adr.work-items:: <links to the tracker items of the follow-up work; only when tracked>

<One sentence: the decision, the goal it serves, the downside it accepts.>

*Context.* <Two or three sentences of facts.>

*Considered options.* <The chosen option first; each other option with the reason it was rejected.>

*Decision.* <Chosen: X, because …; the goal that lost and its Guarantee.>

*Consequences.* <Good: … Bad: …>

*Confirmation.* <The fitness function and the QS ids it measures.>
```

With `nygard` or `madr`, the body parts of that template replace the six above. With a custom file, the chapter 9 form is a copy of the file's form: its ADR heading (with the anchor line), its field rows and its body skeleton, word for word as the file writes them. The file's guidance stays in the file, which 1.4 links to.

**Chapter 11, risk item** (written by `arc42-risks`; one block per risk or debt; Source and Work items only when they apply):

```markdown
<a id="risk-<nn>"></a>
### RISK-<nn> <what might go wrong, or what is broken>

| | |
|---|---|
| label:risk.kind | risk or debt |
| label:risk.priority | high, medium or low |
| label:risk.status | open, mitigated, accepted, occurred or closed |
| label:risk.source | <link to the chapter 3, 9 or 10 item it comes from> |
| label:risk.work-items | <links to the tracker items> |

<The cause: what makes this part of the system fragile.>

**label:risk.consequence.** <What happens when it occurs, naming the goal or Stakeholder it hits.>

**label:risk.measure.** <What is done about it.> Owner: <role or team>.
```

```asciidoc
[#risk-<nn>.arc42-entry.arc42-risk]
=== RISK-<nn> <what might go wrong, or what is broken>

[horizontal.arc42-fields]
label:risk.kind:: risk or debt
label:risk.priority:: high, medium or low
label:risk.status:: open, mitigated, accepted, occurred or closed
label:risk.source:: <link to the chapter 3, 9 or 10 item it comes from>
label:risk.work-items:: <links to the tracker items>

<The cause: what makes this part of the system fragile.>

*label:risk.consequence.* <What happens when it occurs, naming the goal or Stakeholder it hits.>

*label:risk.measure.* <What is done about it.> Owner: <role or team>.
```

**Chapter 12, terms** (written by `arc42-glossary`; the Avoid column lists the other words for the term, comma-separated, and may stay empty):

```markdown
| label:glossary.term | label:glossary.definition | label:glossary.avoid |
|---|---|---|
| <a id="term-<kebab-case term>"></a><Term> | <Definition> | <other words, comma-separated> |
```

```asciidoc
[.arc42-table.arc42-term,cols="1,3,1", options="header"]
|===
| label:glossary.term | label:glossary.definition | label:glossary.avoid
| [[term-<kebab-case term>,<Term>]]<Term> | <Definition> | <other words, comma-separated>
|===
```

**Chapter 12, Q42 tags** (Single-repo and System documentation only; one row per own tag, each standing for exactly one Q42 tag):

```markdown
| label:q42-tags.own-tag | label:q42-tags.q42-tag | label:q42-tags.q42-page |
|---|---|---|
| `#<own tag>` | `#<q42 tag>` | https://quality.arc42.org/tag-<dimension> |
```

```asciidoc
[.arc42-table.arc42-q42-tag,cols="1,1,2", options="header"]
|===
| label:q42-tags.own-tag | label:q42-tags.q42-tag | label:q42-tags.q42-page
| `#<own tag>` | `#<q42 tag>` | https://quality.arc42.org/tag-<dimension>
|===
```

## 6. Subsystem additions

Links to the System documentation take the Site's form (Site reference section 7). The system's page names come from its chapter map.

- **Chapter 5** opens, right after its heading, with the up-link to its level-1 entry, then the marker and help:

  ```markdown
  label:building-block.level-1-entry: [<Subsystem name>](<system chapter 5 page>#bb-<key>).
  ```

  ```asciidoc
  label:building-block.level-1-entry: <system chapter 5 link>#bb-<key>[<Subsystem name>].
  ```

  `<key>` is the short kebab-case diagram key of this subsystem, confirmed in the proposal.
- **Optional chapters** (2, 4, 6, 7, 8, 9, 10, 11, 12) open with a one-line up-link stub the user may delete:

  ```markdown
  label:subsystem.system-documentation: [label:chapter.<N>](<system chapter N page>#<chapter N anchor>).
  ```

  ```asciidoc
  label:subsystem.system-documentation: <system chapter N link>#<chapter N anchor>[label:chapter.<N>].
  ```

  In AsciiDoc, `<system chapter N link>` is a link macro without its text: `xref:system::building-block-view.adoc` under Antora, `xref:` with the relative page (`xref:../system/05-building-block-view.adoc`) in one repository on a plain Site, otherwise the forge URL. Each line is a paragraph of its own, not a heading: it adds no section level.

- **1.4** holds the link to the system's 1.4 (`companion/default-conventions.md`, Subsystem 1.4) instead of marker and help, and chapter 1 then carries no own marker (its help comment stays). The system's style file reaches the subsystem as the Site shares it (Site reference section 4).
- Chapters 1 and 3 get no stub. No Q42 tags table in chapter 12.

## 7. Agent pointer line

On yes, one line in the repository's `AGENTS.md`, or `CLAUDE.md` when only that exists, naming every unit and its Setup record:

```markdown
- Architecture documentation (arc42): `<unit-folder>/`, set up in `<unit-folder>/arc42.yml`. Read it before changing the architecture; change it with the arc42-companion skills.
```

With several units, one line listing each as `` `<unit-folder>/` (<mode>) ``.

## 8. System documentation shell

A System documentation scaffolded for a Subsystem documentation that comes first (ADR 0022), so every link of the subsystem resolves from day one. It is a normal System documentation unit: later skills write it like any other, and *move unit* moves it (`move-unit.md`).

**Offered** in Start of a Subsystem documentation when step 0 finds no System documentation: no unit with `mode: system` in this repository, and the user names no repository that holds one. The combined proposal carries it as one item: "No System documentation exists yet: shall I scaffold its shell in `docs/system/` of this repository, with every chapter Not yet written and <Subsystem name> as its first level-1 entry? You can move it later." The folder may be any folder of this repository, or of a local checkout of another repository the user names. On no, the subsystem's pointer is still needed: ask for it as Start item 7 does.

**The shell's record** (section 2), from the confirmed proposal:

- `mode: system`; the subsystem's `format`, Site and `site.presentation` (one system uses one format and one Site); `language` as confirmed.
- The full chapter map of section 2, every key mapped.
- `labels:` with the Label texts of a non-English unit (the subsystem keeps none and reads the shell's), `adr_template: default`, and `trackers:` with the prefixes accepted in offer 7, so the subsystem inherits them and writes none of its own.
- In AsciiDoc, `diagram-style.d2` with the default style (Site reference section 4), and under Antora `diagram_style: diagram-style.d2`, so the subsystem copies or includes it.
- `diagram_bridge: false` on a plain Site: the shell has no diagram yet; the bridge is offered when the system gets one (`arc42-setup` Revise).

**The shell's pages:** every chapter in the page form (sections 3 and 4) with the fill-in forms of section 5 in their comments, every chapter Not yet written, and the navigation (Site reference section 3) titled with the system's title from the proposal. No guide, bridge or agent-pointer offer is made for the shell: its 1.4 stays Not yet written until the user revises the shell, and the subsystem's 1.4 still links to it. Its 1.1 stays Not yet written too: the Why gate applies to the subsystem being set up, and `arc42-purpose` writes the shell's Why when someone works on the system.

**The one entry:** Attach writes the subsystem's level-1 entry into the shell's chapter 5 (section 5, name, anchor `bb-<key>` and the `label:building-block.subsystem-documentation` down-link, no Responsibility), and removes chapter 5's marker and visible line; chapter 5's help comment stays. The level-1 entry's name and the subsystem's title are the one name confirmed in the proposal (ADR 0023).

**The subsystem points at the shell:**

- Plain Site: `system:` holds this repository's remote URL, its default branch and the shell's folder. A shell in another local repository: that repository's URL and branch, and `arc42.local.yml` with `system_checkout` naming the checkout (Site reference section 2).
- Antora: the playbook goes at the root of the shell's repository with one content source per unit (Site reference section 6); the subsystem's `site.playbook` names it, and a subsystem in another repository gets its preview playbook and `arc42.local.yml` with `system_checkout` naming the shell's checkout (Site reference section 2).
- The subsystem's chapter 5 up-link, up-link stubs and 1.4 link lead to the shell's pages (section 6).

**Presentation:** with `styled`, the shell is the System documentation of `presentation.md`: its folder gets the stylesheet files and the generator's hook (section 6 there); a subsystem with its own site build gets the exact copy.

**Check:** both units report no error and no warning. The shell shows one CR-SET-07 info listing every chapter but 5; the subsystem its own CR-SET-07.
