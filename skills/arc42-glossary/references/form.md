# Chapter 12 term form

The strict form `arc42-glossary` writes. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed.

## Columns

| Column | Label | Cell |
|---|---|---|
| Term | `glossary.term` | the row's anchors, then the term as the documentation writes it |
| Definition | `glossary.definition` | one or two sentences on what the concept *is* (`companion/domain-modeling/term-practice.md`, Rules for a row); another term named in it links that term's first anchor |
| Avoid | `glossary.avoid` | the other words for the same concept, comma-separated; empty when there are none |

- **Choosing Avoid words.** `arc42-check` reports an Avoid word wherever it occurs in prose (CR-STY-04), with the term as replacement.
  - A **casing variant**, a word that equals the row's own term apart from case (`ISOBus` for `ISOBUS`), is an Avoid word too: propose it when the documentation or the repository spells the term with other casing. It is matched with case, so the term's own spelling is never reported.
  - A word that has other meanings in the documentation goes in only inside a phrase: `trade fair`, never `fair`.
- Term and Definition are the first two columns. A table you create has the Avoid column right after them, every row included, empty cells allowed.
- An adopted table keeps what it has: further columns (translations and the like) stay where they are, and new rows get an empty cell in each. An adopted table without the Avoid column gets it only through Sharpen, which adds it with an empty cell in every row.
- **Rows are alphabetical by term** (arc42 Tip 12-2), compared without case and markup; `arc42-check` reports a table out of order (CR-GLO-03). A new row goes into its alphabetical place. Only Sharpen's restructure write sorts an existing table, wording unchanged; Capture, which moves no row, adds a new row to an unsorted table at its end.
- The Q42 tags table of chapter 12 (`q42-tags.*` Labels) is no term table: leave it as found.
- Existing headings stay: keep the section's heading text and level, and keep the chapter-map anchor (`section-glossary` unless the record says otherwise) on it.

## Anchors

- A term's own anchor is `term-<kebab-case term>`: lower case, spaces and punctuation as `-` (`Pump tube` → `term-pump-tube`).
- A Term cell may hold several anchors. The **first** is the term's own; the others are **aliases** kept from a rename or merge. Every new link uses the first anchor; aliases only keep old links working.
- In AsciiDoc the first anchor carries the term as its reference text, `[[term-pod,Pod]]`, so `<<term-pod>>` renders as `Pod`. Aliases have none.
- In a Subsystem documentation, a row repeats a System documentation's term only for a deliberate local meaning (SKILL.md, Subsystem). A system term is otherwise used through a link to the system's anchor, rendered as `skill-behaviour.md` "Write by the conventions" says.

## Markdown

```markdown
<a id="section-glossary"></a>
## label:chapter.12

| label:glossary.term | label:glossary.definition | label:glossary.avoid |
|---|---|---|
| <a id="term-pod"></a><a id="term-module"></a>Pod | A dispensing unit that holds up to four bottles and is mounted on a [Station](#term-station). | module, dispenser |
| <a id="term-pump-tube"></a>Pump tube | A silicone hose that carries one liquid from a bottle to its pump. | |
| <a id="term-station"></a>Station | A frame that carries the [Pods](#term-pod) and the pumps. | rack |
```

## AsciiDoc

The table's attribute line carries the presentation roles `arc42-table arc42-term`, whatever `site.presentation` says; rows and cells carry none.

```asciidoc
[[section-glossary]]
== label:chapter.12

[.arc42-table.arc42-term,cols="1,3,1", options="header"]
|===
| label:glossary.term | label:glossary.definition | label:glossary.avoid
| [[term-pod,Pod]][[term-module]]Pod | A dispensing unit that holds up to four bottles and is mounted on a <<term-station>>. | module, dispenser
| [[term-pump-tube,Pump tube]]Pump tube | A silicone hose that carries one liquid from a bottle to its pump. |
| [[term-station,Station]]Station | A frame that carries the <<term-pod,Pods>> and the pumps. | rack
|===
```

## Operations on rows

Every anchor present before a rename, merge or split is present after it. A remove takes its row's anchors with it.

| Operation | Row change |
|---|---|
| add | a new row with its own anchor, in its alphabetical place |
| edit | Definition or Avoid cell changes; Term and anchors stay |
| rename | the Term cell gets the new term and its new own anchor first; the old own anchor stays behind it as an alias; the old word moves into Avoid |
| merge | the surviving row takes every anchor of the other row as aliases and its term into Avoid; the other row is removed |
| split | new rows for the new terms; the old term's anchors stay on the row the user picks |
| remove | only when no page of the unit links any of the row's anchors (search every page for `term-<…>` of each anchor); then the row and its anchors go |
