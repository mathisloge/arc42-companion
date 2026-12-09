# Chapter 2 forms

The strict forms `arc42-constraints` writes. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed. The words `fixed` and `negotiable` stay in English in every language.

## Contents

1. [Parts](#1-parts)
2. [System or Single-repo documentation](#2-system-or-single-repo-documentation)
3. [Subsystem documentation](#3-subsystem-documentation)

## 1. Parts

One section per category, in the order `label:constraints.technical`, `label:constraints.organisational`, `label:constraints.legal`, `label:constraints.conventions`, one heading level below the chapter. A category with no constraint has no heading. Each section holds a summary table, then one detail block per constraint, both in id order. A table holds only short cells, so it reads on GitHub, where Markdown tables have no column widths.

| Part | Content |
|---|---|
| Summary row | `label:constraints.id`: the id, linked to its detail block · `label:constraints.constraint`: a few words · `label:constraints.imposed-by`: first `fixed` or `negotiable` in bold, then ` · ` and who imposed it; for a negotiable one, with whom it can be negotiated · `label:constraints.shapes`: links to the ADRs and quality goals it shapes, or `—` |
| Detail block | the anchor `con-<nn>` and a bold line with the id and the constraint, then two fields: `label:constraints.background` (with a link to the source document where one exists) and `label:constraints.consequence` |
| Lifted constraints | last in the chapter, under `label:constraints.lifted` at the category level: one list item per lifted constraint, its anchor, id and constraint, then the date and a one-line reason |

The chapter holds nothing else: no prose between the sections, no further tables.

## 2. System or Single-repo documentation

Markdown:

```markdown
<a id="section-architecture-constraints"></a>
## label:chapter.2

### label:constraints.technical

| label:constraints.id | label:constraints.constraint | label:constraints.imposed-by | label:constraints.shapes |
|---|---|---|---|
| [CON-01](#con-01) | Runs on a Raspberry Pi 4 | **fixed** · Product owner | [ADR-03](09-architecture-decisions.md#adr-03), [QG-02](01-introduction-and-goals.md#qg-02) |

<a id="con-01"></a>**CON-01 Runs on a Raspberry Pi 4**

- **label:constraints.background:** The Pods' mechanics are built around its GPIO layout ([hardware spec](https://github.com/example/cocktail-maker/blob/main/docs/hardware.md)).
- **label:constraints.consequence:** At most 4 GB RAM and no GPU, so on-device inference is out.

### label:constraints.organisational

| label:constraints.id | label:constraints.constraint | label:constraints.imposed-by | label:constraints.shapes |
|---|---|---|---|
| [CON-03](#con-03) | First sale by the end of 2027 | **negotiable** · Investors, with the managing director | — |

<a id="con-03"></a>**CON-03 First sale by the end of 2027**

- **label:constraints.background:** The second funding round depends on it.
- **label:constraints.consequence:** Only one Pod type in the first release; the recipe editor waits.

### label:constraints.lifted

- <a id="con-02"></a>CON-02 Python 3.9 only: lifted 2026-11-04, the operations platform moved to Python 3.12.
```

In Markdown the anchor stays inline at the start of the bold line; on a line of its own it renders an empty line.

AsciiDoc always carries the presentation roles, whatever `site.presentation` says: `arc42-table arc42-constraint` on each summary table's attribute line, and on each detail block, whose Entry block is its field list, one attribute line with the anchor, `arc42-entry arc42-constraint` and `arc42-fields`. A styled site then shows each constraint as a card titled by its block title.

AsciiDoc:

```asciidoc
[[section-architecture-constraints]]
== label:chapter.2

=== label:constraints.technical

[.arc42-table.arc42-constraint,cols="1,4,3,3",options="header"]
|===
| label:constraints.id | label:constraints.constraint | label:constraints.imposed-by | label:constraints.shapes
| <<con-01,CON-01>> | Runs on a Raspberry Pi 4 | *fixed* · Product owner | xref:09-architecture-decisions.adoc#adr-03[ADR-03], xref:01-introduction-and-goals.adoc#qg-02[QG-02]
|===

[horizontal#con-01.arc42-entry.arc42-constraint.arc42-fields]
.CON-01 Runs on a Raspberry Pi 4
label:constraints.background:: The Pods' mechanics are built around its GPIO layout (link:https://github.com/example/cocktail-maker/blob/main/docs/hardware.md[hardware spec]).
label:constraints.consequence:: At most 4 GB RAM and no GPU, so on-device inference is out.

=== label:constraints.lifted

* [[con-02]]CON-02 Python 3.9 only: lifted 2026-11-04, the operations platform moved to Python 3.12.
```

Links to other pages are rendered for the setup (`companion/skill-behaviour.md`, Write by the conventions): the plain examples above, `xref:` under Antora.

## 3. Subsystem documentation

The first line under the chapter heading inherits the system's constraints; then the local constraints in the form of section 2, with ids of their own. A system constraint is never copied; one that matters especially here may be linked from a local constraint's Background.

```markdown
<a id="section-architecture-constraints"></a>
## label:chapter.2

label:constraints.inherits [the cocktail maker](https://github.com/example/cocktail-maker/blob/main/docs/system/02-architecture-constraints.md#section-architecture-constraints).

### label:constraints.technical

| label:constraints.id | label:constraints.constraint | label:constraints.imposed-by | label:constraints.shapes |
|---|---|---|---|
| [CON-01](#con-01) | Pumps from the existing supplier | **fixed** · Purchasing | — |

<a id="con-01"></a>**CON-01 Pumps from the existing supplier**

- **label:constraints.background:** A framework contract until 2028.
- **label:constraints.consequence:** Dosing accuracy is limited to ±2 ml per pour.
```

In AsciiDoc the inherit line reads `label:constraints.inherits xref:system::architecture-constraints.adoc#section-architecture-constraints[the cocktail maker].` under Antora.
