# Default Documentation conventions

The defaults every skill writes by when a unit's 1.4 holds no Writing guide or Diagram guide, and the default drafts `arc42-setup` offers for 1.4.
Once a guide is written into 1.4, the user owns it and it overrides these defaults; Labels and each skill's structural form rules stay fixed.

In the drafts below, `label:<key>` stands for the Label text (see `skill-behaviour.md`, Keep the document's form).
Each draft is given in Markdown (below a `###` 1.4 heading) and in AsciiDoc (below a `===` 1.4 heading); write the one in the unit's format.

## Writing guide (default draft)

The draft comes in two styles. `arc42-setup` proposes one and writes only the one the user picks. With no Writing guide in 1.4, skills write by the standard style.

| Style | Propose when | Draft |
|---|---|---|
| **Standard** | everyone who writes or reads the documentation is a native speaker of the unit's `language` | below |
| **Controlled** (STE-like) | some of them are not | [Controlled style](#controlled-style) |

The standard style:

```markdown
#### Writing guide

**Voice.** Active voice, present tense. "We" is the team that builds the system.

**Sentences.** Short sentences. One sentence per line in the source. No semicolons, no dash breaks.

**Terms.** One term per concept. Every term is defined in chapter 12 and never restated elsewhere.

**Ids and links.** Every mention of an id links to its definition, the id as plain link text (`[QG-01](01-introduction-and-goals.md#qg-01)`). An id that stands unlinked (its own definition, a temporary id) is written in code font (`QG-01`, `security-officer`).

**Avoid.**

| label:writing.avoid.word | label:writing.avoid.replacement |
|---|---|
| simply | (delete) |
| should (in a requirement) | shall |

A row with a qualifier in parentheses is for writers and is not checked by `arc42-check`.
```

The avoid list is strict: two columns whose headers are those two Labels. `arc42-check` reports every listed word it finds in prose, except a row with a qualifier in parentheses, which only the writing skills apply (CR-STY-04).

### Controlled style

The controlled style follows the writing rules of ASD-STE100 Simplified Technical English. It is "STE-like": it copies no STE dictionary entry and claims no STE conformance.
It is the standard draft with **Sentences**, **Terms** and **Avoid** replaced; the five sections keep their order.
In a unit whose `language` is not English, translate the rules and fill the Avoid table with that language's words of the same kind (filler words, vague modal verbs, long verb phrases), each with its replacement.

```markdown
#### Writing guide

**Voice.** Active voice, present tense. "We" is the team that builds the system.

**Sentences.** One topic per sentence and one instruction per sentence. At most 20 words in an instruction, 25 in a description. One sentence per line in the source. No semicolons, no dash breaks.

**Terms.** One word for one meaning, and always the same word for it. Every term is defined in chapter 12 and never restated elsewhere. Simple verb forms only: present, simple past, future, imperative. No phrasal verb where a one-word verb exists. Keep the articles. No noun cluster of more than three words.

**Ids and links.** Every mention of an id links to its definition, the id as plain link text (`[QG-01](01-introduction-and-goals.md#qg-01)`). An id that stands unlinked (its own definition, a temporary id) is written in code font (`QG-01`, `security-officer`).

**Avoid.**

| label:writing.avoid.word | label:writing.avoid.replacement |
|---|---|
| simply | (delete) |
| should (in a requirement) | shall |
| utilize | use |
| leverage | use |
| in order to | to |
| carry out | do |

A row with a qualifier in parentheses is for writers and is not checked by `arc42-check`.
```

## Diagram guide (default draft)

The Diagram guide is the style file plus a legend.
The default style file is `diagram-style.d2` beside this file: copy it byte for byte.
It sets the layout engine, the themes and one palette each for light and dark pages, and is the only source of D2 `classes`.
One accent colour marks `subject`, `boundary` and `key`; fill, line width and dashes carry the same meaning in greyscale: `subject` is the one filled block, `external` has no fill and a dashed border.

```markdown
#### Diagram guide

Every diagram is D2 inside its page and uses only the classes of [`diagram-style.d2`](diagram-style.d2).
TALA is the default layout engine.
A diagram may switch to ELK or dagre in its own `vars` block when TALA lays it out badly.

| label:diagram-guide.class | label:diagram-guide.meaning |
|---|---|
| `subject` | The system or subsystem this diagram is about |
| `block` | A building block inside it |
| `external` | A neighbouring system we do not build |
| `actor` | A person or role |
| `boundary` | A grouping: a system boundary or a level of the quality tree |
| `node` | A deployment target |
| `flow` | A connection: the arrow points from the side that starts the interaction, and the label says what it does |
| `key` | The one connection the diagram is about, read like `flow` |
```

### The same drafts in AsciiDoc

Standard style:

```asciidoc
==== Writing guide

*Voice.* Active voice, present tense. "We" is the team that builds the system.

*Sentences.* Short sentences. One sentence per line in the source. No semicolons, no dash breaks.

*Terms.* One term per concept. Every term is defined in chapter 12 and never restated elsewhere.

*Ids and links.* Every mention of an id links to its definition, the id as plain link text (`xref:index.adoc#qg-01[QG-01]`). An id that stands unlinked (its own definition, a temporary id) is written in code font (`QG-01`, `security-officer`).

*Avoid.*

[cols="1,1", options="header"]
|===
| label:writing.avoid.word | label:writing.avoid.replacement
| simply | (delete)
| should (in a requirement) | shall
|===

A row with a qualifier in parentheses is for writers and is not checked by `arc42-check`.
```

Controlled style:

```asciidoc
==== Writing guide

*Voice.* Active voice, present tense. "We" is the team that builds the system.

*Sentences.* One topic per sentence and one instruction per sentence. At most 20 words in an instruction, 25 in a description. One sentence per line in the source. No semicolons, no dash breaks.

*Terms.* One word for one meaning, and always the same word for it. Every term is defined in chapter 12 and never restated elsewhere. Simple verb forms only: present, simple past, future, imperative. No phrasal verb where a one-word verb exists. Keep the articles. No noun cluster of more than three words.

*Ids and links.* Every mention of an id links to its definition, the id as plain link text (`xref:index.adoc#qg-01[QG-01]`). An id that stands unlinked (its own definition, a temporary id) is written in code font (`QG-01`, `security-officer`).

*Avoid.*

[cols="1,1", options="header"]
|===
| label:writing.avoid.word | label:writing.avoid.replacement
| simply | (delete)
| should (in a requirement) | shall
| utilize | use
| leverage | use
| in order to | to
| carry out | do
|===

A row with a qualifier in parentheses is for writers and is not checked by `arc42-check`.
```

```asciidoc
==== Diagram guide

Every diagram is D2 inside its page and uses only the classes of link:diagram-style.d2[`diagram-style.d2`].
TALA is the default layout engine.
A diagram may switch to ELK or dagre in its own `vars` block when TALA lays it out badly.

[cols="1,3", options="header"]
|===
| label:diagram-guide.class | label:diagram-guide.meaning
| `subject` | The system or subsystem this diagram is about
| `block` | A building block inside it
| `external` | A neighbouring system we do not build
| `actor` | A person or role
| `boundary` | A grouping: a system boundary or a level of the quality tree
| `node` | A deployment target
| `flow` | A connection: the arrow points from the side that starts the interaction, and the label says what it does
| `key` | The one connection the diagram is about, read like `flow`
|===
```

### Notes

With the Diagram bridge on, add one line after the engine lines: "Each diagram is also committed as an image in `diagrams/`, because GitHub cannot render D2."
The link to the style file is relative to the 1.4 page; the style file sits in the same folder as the 1.4 page.

**Legend rule (strict, CR-STY-02).** One legend row per class of the style file, and no row without a class.
The user may reword the `flow` row, but it always says what the arrow direction means: readers disagree on whether an arrow shows data flow or the call.
A skill that needs a new class proposes it in the style file and its legend row in the same change, never inline in a diagram.

## Subsystem 1.4

A Subsystem documentation keeps no guides of its own. Its 1.4 holds one link to the system's 1.4, and nothing is copied or included:

```markdown
[label:subsystem.system-documentation, label:section.1.4](<link to the system's 1.4>)
```

```asciidoc
<link to the system's 1.4>[label:subsystem.system-documentation, label:section.1.4]
```

The link is rendered by the link table in `skill-behaviour.md` (AsciiDoc: `xref:` within one repository, the forge URL across repositories).

In a plain setup the subsystem keeps a verbatim copy of the system's `diagram-style.d2`, in its unit folder, below this source header (CR-STY-03 compares the copy without the header):

```d2
# Copy of <forge URL of the system's diagram-style.d2 on the default branch>
# Do not edit here. Change the system's file and refresh this copy.
```

Subsystems add no classes or writing rules. A missing class goes into the system's style file, and the copies are refreshed.
