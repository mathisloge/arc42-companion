# Chapter 1.3 forms

The strict forms `arc42-stakeholders` writes. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed. Literal values (`High`, `Medium`, `None`) stay in English in every language.

## Contents

1. [Rows and ids](#1-rows-and-ids)
2. [System or Single-repo documentation](#2-system-or-single-repo-documentation)
3. [Subsystem documentation](#3-subsystem-documentation)
4. [Serves cells](#4-serves-cells)

## 1. Rows and ids

| Column | Label | Present | Cell |
|---|---|---|---|
| ID | `stakeholders.id` | always | the row anchor `sh-<id>` plus the id in code font |
| Role | `stakeholders.role` | always | a role, team or organisation, then a colon and one clause on what it does: `Operator: runs the machine at an event, without a technical background` |
| Concerns | `stakeholders.concerns` | always | what the role wants from the *system* |
| Expectations | `stakeholders.expectations` | always | what the role needs from the *architecture documentation*: content, form, level of detail |
| Contact | `stakeholders.contact` | when the unit uses it | a team handle (`@shop/ops`); a personal name only after the user's yes; never an email address |
| Approval relevance | `stakeholders.approval-relevance` | when the unit uses it; never in a subsystem | `High`, `Medium` or `None` |

- **Id:** lowercase kebab-case slug of the role (`security-officer`), unique in the unit. Once written it is never renamed and never given to another role.
- Columns stay in the order above. One table, nothing else in the section but the heading, its anchor, the table and, without the Approval relevance column, the Major stakeholders line or the Open point in its place (section 2).
- Existing headings stay: keep the section's heading text and level as found, and make sure the chapter-map anchor (`section-stakeholders` unless the record says otherwise) sits on it.

## 2. System or Single-repo documentation

Markdown:

```markdown
<a id="section-stakeholders"></a>
### label:section.1.3

| label:stakeholders.id | label:stakeholders.role | label:stakeholders.concerns | label:stakeholders.expectations | label:stakeholders.contact |
|---|---|---|---|---|
| <a id="sh-operator"></a>`operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle, changing a tube and calibrating can be done alone in a few minutes, and are never dangerous | Step-by-step service procedures per Pod type, with the safe-state precondition at the top; which faults the Operator may clear and which need a maintainer | `@shop/ops` |

label:stakeholders.major: [Operator](#sh-operator), [Guest](#sh-guest)
```

AsciiDoc (the roles `arc42-table arc42-stakeholder` on the table's attribute line, whatever `site.presentation` says; one `cols` entry per column present, ID and Approval relevance narrow):

```asciidoc
[[section-stakeholders]]
=== label:section.1.3

[.arc42-table.arc42-stakeholder,cols="1,2,3,3,1", options="header"]
|===
| label:stakeholders.id | label:stakeholders.role | label:stakeholders.concerns | label:stakeholders.expectations | label:stakeholders.approval-relevance
| [[sh-operator]]`operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle, … | Step-by-step service procedures per Pod type, … | High
|===
```

**Major stakeholders.** Exactly one of the two, never both:

- the Approval relevance column (Major stakeholder = `High`), or
- the line under the table: `label:stakeholders.major: <links>`, each role linked to its row anchor, with its role name (the Role cell's text before the colon) as plain link text (AsciiDoc: `label:stakeholders.major: <<sh-operator,Operator>>, <<sh-guest,Guest>>`).

When the user declines both, an Open point stands in the line's place, under the table. It records no Major stakeholders (CR-STK-06 stays):

```markdown
<!-- arc42:todo -->
label:open-point.lead: Major stakeholders are not named yet.
```

```asciidoc
// arc42:todo
label:open-point.lead: Major stakeholders are not named yet.
```

## 3. Subsystem documentation

Two tables under the section heading, in this order. No Approval relevance column and no Major stakeholders line: a subsystem has no quality goals.

1. **`label:stakeholders.system`** (a heading one level below the section): references to roles the System documentation's 1.3 defines. Columns `label:stakeholders.stakeholder | label:stakeholders.concerns-here | label:stakeholders.expectations-here`. The Stakeholder cell links to the system's `sh-<id>` anchor, rendered for the setup (`companion/skill-behaviour.md`, Write by the conventions); at least one of the two other cells is filled with what is specific to this subsystem. Nothing is restated from the system row.
2. **`label:stakeholders.subsystem`**: the subsystem's own roles and its sibling subsystem teams, in the form of section 2 without Approval relevance. No id here equals an id the system defines.

```markdown
<a id="section-stakeholders"></a>
### label:section.1.3

#### label:stakeholders.system

| label:stakeholders.stakeholder | label:stakeholders.concerns-here | label:stakeholders.expectations-here |
|---|---|---|
| [`operator`](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#sh-operator) | Swapping a Station pump tube takes one tool | Calibration steps for the Station's pumps |

#### label:stakeholders.subsystem

| label:stakeholders.id | label:stakeholders.role | label:stakeholders.concerns | label:stakeholders.expectations |
|---|---|---|---|
| <a id="sh-station-maintainer"></a>`station-maintainer` | Station maintainer: repairs the Station between events | Every pump can be replaced in under 30 minutes | Wiring and pump layout per Station revision |
| <a id="sh-mechanics-team"></a>`mechanics-team` | The team building the mechanics subsystem | The Station's mounting points stay stable | Interface drawings of the mounting points |
```

In AsciiDoc the two headings are `====` under a `===` section, each table in the section 2 AsciiDoc form, the System stakeholders table with the roles `arc42-table arc42-system-stakeholder`; an Antora link reads `xref:system::index.adoc#sh-operator[`operator`]`.

## 4. Serves cells

The only text outside 1.3 this skill changes, and only on merge, split, remove or a role's rename: the Serves field of a goal block in 1.2 and of a further-goal block in chapter 10. Keep the field's form; change only the links: their target `sh-<id>`, and their text, the role name. A rename changes only the text.

```markdown
| Serves | [Guest](#sh-guest), [Operator](#sh-operator) |
```

```asciidoc
Serves:: <<sh-guest,Guest>>, <<sh-operator,Operator>>
```

A link to a 1.3 row on another page uses the relative page link (`01-introduction-and-goals.md#sh-operator`, `xref:index.adoc#sh-operator[]` in Antora).
