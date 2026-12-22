# Conventions and diagrams

How a system's **Documentation conventions** (the **Writing guide** and the **Diagram guide**) are recorded and applied, how skills write D2, how the **Diagram bridge** shows diagrams on hosts that cannot render D2, the shared references for drawing and sketch intake, and the entry stylesheet.
Forms are marked **strict** or **default** as in [documentation-structure.md](documentation-structure.md).

## Contents

1. [1.4 Documentation conventions](#1-14-documentation-conventions)
2. [Writing guide](#2-writing-guide)
3. [Diagram guide and style file](#3-diagram-guide-and-style-file)
4. [Subsystems](#4-subsystems)
5. [Writing D2](#5-writing-d2)
6. [Diagram bridge](#6-diagram-bridge)
7. [What every writing skill does](#7-what-every-writing-skill-does)
8. [Shared references for drawing](#8-shared-references-for-drawing)
9. [Entry stylesheet](#9-entry-stylesheet)

## 1. 1.4 Documentation conventions

1.4 (anchor `section-documentation-conventions`) is reader-facing documentation content, not plugin configuration. It sits in the System documentation or Single-repo documentation and holds the Writing guide and the Diagram guide, or links to the page that does. On multi-page sites it may be its own page linked from chapter 1.

- Both guides are optional. `arc42-setup` offers a default draft of each (sections 2 and 3); once written, the user owns it.
- Without guides, skills follow the same defaults.
- **Precedence.** The user's Writing guide overrides the plugin's prose defaults. Labels and each skill's structural format rules stay fixed.
- **ADR template.** When the unit's `adr_template` names a custom ADR template file, 1.4 links to it ("ADRs follow [the ADR template](…)."). Under Antora 1.4 names the partial instead of linking to it, because a page cannot link to a partial. The file sits where the style file sits (section 3), and the user owns it ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)).
- **Adopted documentation.** 1.4 holds the guides or links to an existing conventions page, and skills follow that link. `arc42-setup` offers to move existing conventions into 1.4 and never forces it. Rules outside the documentation (such as a repository-local skill) are not picked up.

## 2. Writing guide

Five sections, in this order. The default draft (**default** form) that `arc42-setup` offers:

```markdown
### Writing guide

**Voice.** Active voice, present tense. "We" is the team that builds the system.

**Sentences.** Short sentences. One sentence per line in the source. No semicolons, no dash breaks.

**Terms.** One term per concept. Every term is defined in chapter 12 and never restated elsewhere.

**Ids and links.** Every mention of an id links to its definition. A linked id is the plain link text (`[QG-01](01-introduction-and-goals.md#qg-01)`, `xref:index.adoc#qg-01[QG-01]`), because the forms are read strictly and a code span inside link text renders differently across renderers; the link already marks it. An id that stands unlinked (its own definition cell or heading, a temporary id, a hand-off line) is written in code font (`QG-01`, `security-officer`). An existing Writing guide is the user's and keeps its own rule.

**Avoid.**

| Word | Replacement |
|---|---|
| simply | (delete) |
| should (in a requirement) | shall |
| seamless | (delete, or name what fits together) |
| leverage | use |
| cutting-edge | (name the technology and its version) |
| state-of-the-art | (name the technology and its version) |
| holistic | (name what it covers) |
| robust (without a measure) | (state the measure) |
```

The last six rows are filler words typical of generated text (ADR 0019).

**Avoid list (strict).** A two-column table whose headers are the Labels `writing.avoid.word` and `writing.avoid.replacement`, so a script can parse it in any language. CR-STY-04 reports each listed word found in a unit's prose, with its replacement. A word followed by a qualifier in parentheses (`should (in a requirement)`) applies only where the qualifier says; a script cannot tell where that is, so CR-STY-04 skips such a row, and the writing skills follow it when they write. The default guides say so under the table. Voice and sentence rules are not checked by script.

### Writing styles

The default draft comes in two styles. `arc42-setup` proposes one (step 4 of [skill-arc42-setup.md](skill-arc42-setup.md#3-steps)) and writes only the one the user picks.

| Style | Propose when | Draft |
|---|---|---|
| **Standard** | the people who write and read the documentation are native speakers of its `language` | the draft above |
| **Controlled** | some of them are not | the draft above, with **Sentences**, **Terms** and **Avoid** replaced as below |

The controlled style follows the writing rules of ASD-STE100 Simplified Technical English. It is "STE-like": it copies no STE dictionary entry, claims no STE conformance, and applies the same rules to a document in another language (the Avoid table then lists that language's words). In another language the skill translates the rules and proposes Avoid words of the same kind; the user sees them in the Write review. Its sections (**default** form):

```markdown
**Sentences.** One topic per sentence and one instruction per sentence. At most 20 words in an instruction, 25 in a description. One sentence per line in the source. No semicolons, no dash breaks.

**Terms.** One word for one meaning, and always the same word for it. Every term is defined in chapter 12 and never restated elsewhere. Simple verb forms only: present, simple past, future, imperative. No phrasal verb where a one-word verb exists. Keep the articles. No noun cluster of more than three words.

**Avoid.**

| Word | Replacement |
|---|---|
| simply | (delete) |
| should (in a requirement) | shall |
| utilize | use |
| leverage | use |
| in order to | to |
| carry out | do |
| seamless | (delete, or name what fits together) |
| cutting-edge | (name the technology and its version) |
| state-of-the-art | (name the technology and its version) |
| holistic | (name what it covers) |
| robust (without a measure) | (state the measure) |
```

Both styles keep the five sections in the same order. A skill that writes prose follows whichever style 1.4 holds (section 7). Only the Avoid list is checked by script (CR-STY-04).

## 3. Diagram guide and style file

The Diagram guide is the one diagram style of a system: the style file `diagram-style.d2` plus a legend.

**Location.**
- Under Antora: the partial `modules/ROOT/partials/<name>` of the unit's component, `<name>` being the Setup record's `diagram_style` (ADR 0029). It is pinned to the ROOT module because a subsystem includes it as `system:ROOT:partial$<name>`, so one path serves every reader. An adopted style partial of another module is moved there, with its includes rewritten, when setup records it. The record is the only source, and the diagrams' includes never decide it. `arc42-setup` writes `modules/ROOT/partials/diagram-style.d2` and records it. An adopted unit may keep its own partial under its own name, and setup records that name ([skill-arc42-setup.md](skill-arc42-setup.md#2-modes), Style file). Without the field the style file is not decided (CR-STY-16). A Subsystem documentation's style file is the partial its System documentation's record names, in the system's component (section 4).
- Otherwise: `diagram-style.d2`, in the same folder as the 1.4 page, or in the unit folder when 1.4 is `absent`. The name is fixed.

**Every AsciiDoc unit has a style file** (ADR 0029). An AsciiDoc diagram takes the style only through `include::` (section 5), so a unit without the file would publish its diagrams unstyled. `arc42-setup` writes the style file in every AsciiDoc unit, whether or not the user takes the Diagram guide; the Diagram guide offer covers the guide and the legend in 1.4. An AsciiDoc unit whose style file does not exist is CR-STY-33, and `tree` and `d2` stop there until `arc42-setup` writes it ([tool-package.md](tool-package.md#package), The unit's style, not decided). A Markdown unit needs no file: its fences paste the default style when it has none.

**Contents.** The style file is the only source of D2 `classes`, and the only place that sets the layout engine and themes. Nothing else in a diagram sets them, except a per-diagram `layout-engine` override (section 5).

**Default style file** (default form, ADR 0030). The palette is set once for light and once for dark pages, because a class cannot switch its colour. Each palette is one line, so the block a Markdown fence carries stays short. One accent colour marks `subject`, `boundary` and `key` and is legible on both backgrounds. Fill, line width and dashes carry every meaning without it:

```d2
vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
    theme-overrides: {N1: "#172033"; N2: "#475569"; N3: "#94a3b8"; N4: "#cbd5e1"; N5: "#e2e8f0"; N6: "#f1f5f9"; N7: "#ffffff"; B1: "#51617a"; B2: "#51617a"; B3: "#dbe4f0"; B4: "#eaf0f8"; B5: "#f3f6fb"; B6: "#ffffff"; AA2: "#51617a"; AA4: "#dbe4f0"; AA5: "#eaf0f8"; AB4: "#dbe4f0"; AB5: "#eaf0f8"}
    dark-theme-overrides: {N1: "#e8edf5"; N2: "#b3bfd0"; N3: "#64748b"; N4: "#475569"; N5: "#334155"; N6: "#1b2536"; N7: "#0d1422"; B1: "#8fa1ba"; B2: "#8fa1ba"; B3: "#2a3850"; B4: "#141e30"; B5: "#1a263b"; B6: "#223049"; AA2: "#8fa1ba"; AA4: "#2a3850"; AA5: "#1a263b"; AB4: "#2a3850"; AB5: "#1a263b"}
  }
}
classes: {
  subject: {shape: rectangle; style: {fill: "#0f766e"; stroke: "#0d9488"; font-color: "#ffffff"; stroke-width: 3; border-radius: 10}}
  block: {shape: rectangle; style: {border-radius: 10}}
  external: {shape: rectangle; style: {fill: transparent; stroke-dash: 4; border-radius: 10}}
  actor: {shape: person; label.near: outside-top-center; style: {fill: "#5b6b82"; stroke: "#8291a8"}}
  boundary: {shape: rectangle; style: {stroke: "#0d9488"; stroke-width: 1.5; stroke-dash: 2; border-radius: 14; font-size: 20}}
  node: {shape: rectangle; style: {3d: true; border-radius: 0}}
  flow: {style: {stroke-width: 1.5}}
  key: {style: {stroke: "#0d9488"; stroke-width: 3; bold: true}}
}
```

Node classes: `subject` (the system or subsystem the diagram is about), `block`, `external`, `actor`, `boundary`, `node` (deployment target). Edge classes: `flow`, and `key` for the one highlighted connection.

- `node` is a 3D box, the UML deployment node; a cylinder reads as a database.
- `subject` is the one filled block. `external` has no fill and a dashed border, so it reads as not ours, also in greyscale. `boundary` is used for containers only.
- `actor` puts its name above the figure, because edges run through a name below it.

**Own colours** (ADR 0030). The user can replace the look in two ways, both through `arc42-setup`:

- **Brand colours.** One accent, and optionally one neutral. The accent replaces the default's accent in `subject` (fill and stroke), `boundary` and `key`, and the subject's text becomes white or the light palette's `N1`, whichever has the higher contrast on it. The neutral replaces the line colours `B1`, `B2` and `AA2` in both palettes. Everything else stays as in the default.
- **A complete style file of their own.** It sets the layout engine and both themes, and defines the eight classes `subject`, `block`, `external`, `actor`, `boundary`, `node`, `flow` and `key`, because skills draw with these names. Each further class has a legend entry (CR-STY-02).

Setup warns when a colour the user brings has a low contrast on the light or the dark background (text under 4.5:1, lines and borders under 3:1), and does not block. The ratios come from `arc42-companion contrast`. Lines and borders are measured on the page background of each palette (`N7`), text on the fill it stands on. A style file that exists is never replaced unasked, a new default style included: Revise offers it.

**Legend (strict).** The Diagram guide renders every class with its meaning, one entry per class, and no entry without a class (CR-STY-02). Colour is never the only cue.

```markdown
| Class | Meaning |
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

The `flow` entry always says what the arrow direction means; the user may change the wording, never leave the meaning out, because readers disagree on whether an arrow shows data flow or the call. An arrow means the same in every view of chapters 3, 5 and 7 (ADR 0023).

**Legend link (default).** One text line under every diagram links to the legend, so every diagram has a reachable key: the Label `diagram.notation` ("Notation"), a colon, and a link to 1.4 (`section-documentation-conventions`; in a Subsystem documentation, the system's 1.4). With the Diagram bridge on, the line stands after the `arc42:d2 end` marker.

```markdown
Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)
```

**No 1.4, no legend link.** When the 1.4 the line would link to is recorded `absent` in the chapter map (the unit's own; in a Subsystem documentation, the System documentation's), a skill writes no Notation line, because the link would have no target. It adds one item to its hand-off instead: "`arc42-setup`: Revise, scaffold 1.4 with the Diagram guide" (in a subsystem, "`arc42-setup` in <system>: …"). A mapped 1.4 keeps the line, also while it is Not yet written or Not applicable.

The default Diagram guide also carries a short "when ELK or dagre" note that the user owns. It records no D2 or renderer version: the renderer is environment and would go stale there. `arc42-setup` reads the version each time it runs (section 5), and the `d2` subcommand reports the version it used.

**New classes.** A skill never invents a class inline. A new class is added to the style file together with its legend entry, in one change, by `arc42-setup`, which owns the style file (in the System documentation; subsystem copies stay exact, ADR 0006). A skill other than `arc42-setup` never adds a class: it draws with the nearest existing class and hands the proposed class and its legend entry to `arc42-setup`, which writes both in one change; the view is redrawn with the new class later.

## 4. Subsystems

ADR 0006. One Writing guide and one Diagram guide per system.

- A subsystem's 1.4 links to the system's 1.4. Prose is never copied or included.
- **Plain-link setups:** the subsystem keeps a verbatim copy of `diagram-style.d2` with a source header; `arc42-check` reports drift (CR-STY-03).

  ```d2
  # Copy of https://github.com/example/shop-system/blob/main/docs/system/diagram-style.d2
  # Do not edit here. Change the system's file and refresh this copy.
  ```

- **Antora:** the subsystem includes the system component's partial that the System documentation's `diagram_style` names, `include::system:ROOT:partial$diagram-style.d2[]`; `arc42-check` verifies only that the target exists (CR-STY-03). The subsystem's own record holds no `diagram_style`. While the system's record holds none, the subsystem's style is not decided either.
- Subsystems add no classes or writing rules of their own. A missing class is added to the system's style file and the copies are refreshed.

## 5. Writing D2

**Inline source** (ADR 0007). Every diagram is D2 inside the page. Skills never write separate `.d2` files; `diagram-style.d2` is the one exception.

AsciiDoc: the second positional attribute is the diagram's stable id, so rendered outputs keep their names. The style comes in through `include::`, which is resolved before D2 sees the text.

```asciidoc
[d2,context-shop]
----
include::partial$diagram-style.d2[]
shop: "Shop" {
  class: subject
  if-card-payment: "Card payment" { shape: port }
}
payment-provider: "Payment provider" { class: external }
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
----
```

(Plain AsciiDoc includes the style file by relative path instead of `partial$`.) A skill writes the include with every new block. `d2 <page>` writes the style file's include as the first line of an inline AsciiDoc block that uses a class of the style file that it does not define in its own `classes`, and includes no `.d2` partial. A block that includes any other `.d2` partial is left alone and stays CR-STY-09, a Sharpen item for the page's owner. `d2` never changes an include that exists, so blocks written before the unit had a style file are repaired by one `d2` run per page (ADR 0029). `tree --write` differs because it regenerates its own 10.1 block: there it writes the style include and replaces any other `.d2` include ([tool-package.md](tool-package.md#subcommands)).

**Adopted D2 files.** An adopted AsciiDoc page may reference a D2 source file through a Kroki block macro: `d2::partial$quality-tree.d2[svg]` under Antora, or a path relative to the page. The check reads that file as the diagram's source: every D2 rule applies to it, its findings point at the file's own lines, and its classes are compared with the style file as for an inline block. Kroki receives the file as it is, with no AsciiDoc include resolved, so the file is self-contained like a Markdown fence:
- **Style block.** When the file uses a class of the unit's effective style (its style file, which every AsciiDoc unit has, [section 3](#3-diagram-guide-and-style-file)) that it does not define in its own `classes` outside the block, it carries that style's text between `# arc42:style begin` and `# arc42:style end`, after the comment lines that open the file and before everything else (CR-STY-09). D2 merges a class the file defines again with the block's, the file's own keys winning, so a hand-made file keeps its look where it differs from the style. A file that defines every class it uses needs no block; `d2` neither adds nor removes one.
- **Who writes it.** `d2 <page>` and `tree --write` write and refresh the block. While the unit's style is not decided ([check-rules.md](check-rules.md#sty-style-and-diagrams)), both stop with a usage error and write nothing ([tool-package.md](tool-package.md#package), The unit's style, not decided). In `tree --write` that error comes before the one for an unterminated block below, because it concerns the whole unit. **An unterminated block:** a `# arc42:style begin` with no `# arc42:style end` after it, in an adopted file or a Markdown fence, opens no block. Readers take the source as written: line positions, CR-STY-21, Read as published and the Markdown hash. The tools write nothing into that file or fence:
  - `d2` prints its line as `<file>:<line>  <id>  left alone, its style block has no end marker`, still formats and validates the page's other diagrams, and its exit code does not change for it;
  - `tree --write` stops with `<file>:<line>: its style block has no end marker` as a usage error;
  - CR-STY-09 reports it, and CR-QS-06 decides nothing for that file or fence.

  A `# arc42:style end` with no begin before it is an ordinary comment. `tree --write` keeps the file's opening comment lines (Its source, below; an `arc42:ignore` among them), then writes the block when the tree uses a class, then the tree; the tree is generated, so the file's own `classes` do not survive it.
- **Its source.** For every rule and helper that reads the source as written (CR-QS-06, CR-STY-21, line positions), the file's source is the file without its style block, as for a Markdown fence. CR-QS-06 also leaves out the file's **opening comment lines**, which `tree --write` keeps. They are the lines before the first line that is neither blank nor a `#` comment, or before `# arc42:style begin`, whichever comes first. Blank lines and indented `#` lines among them count; a `"""` block string ends them.
- **Naming.** An adopted file's diagram has no id: `--id` never selects it, and it is named by its position on the page (`diagram <n>` in `d2 read-back`, `<page-stem>-<n>` in the files of `d2 preview`). A `d2::` macro is never inside a Diagram bridge.
- **One file, several pages.** A file referenced from several pages is checked once, its findings owned by the owner of the first page that references it, units in report order, pages in chapter-map order. A file referenced by units whose effective styles differ cannot match both: CR-STY-09 reports it once, and `d2` leaves its block as it is.

A macro whose file cannot be resolved is listed by CR-STY-07. A skill that changes such a diagram edits the file in place and does not move it inline; the inline rule above governs new diagrams. A finding in the file is suppressed by a `# arc42:ignore <rule-id> <reason>` line in the file itself ([check-rules.md](check-rules.md#4-suppressions)).

Markdown: each fence is self-contained. The style is pasted between markers and refreshed whenever a skill writes the fence. A block that differs from the unit's effective style (its style file, else the default style) is CR-STY-09. So is a block with no end marker, which no tool writes into (Adopted D2 files, Who writes it).

````markdown
```d2
# arc42:style begin
vars: { d2-config: { layout-engine: tala; theme: 0; dark-theme: 200 } }
classes: { … }
# arc42:style end
shop: "Shop" {
  class: subject
  if-card-payment: "Card payment" { shape: port }
}
payment-provider: "Payment provider" { class: external }
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
```
````

**Read as published.** Every reader of a D2 diagram (the check's rules, `d2` validation, `d2 read-back`, `d2 preview`) reads it with the style its published form sees: an AsciiDoc block with the file its include names, a Markdown fence or an adopted D2 file with its style block's own text as written, and with no style when it carries none. A diagram is never expanded with a style it does not carry, so a preview cannot show a style the site will not render, and a stale or missing style block shows as such. The class names a diagram uses stay on its shapes and edges whether or not a class is defined (D2 keeps them), so the rules that read classes read them either way.

**Version** (ADR 0008). Skills write the syntax of one target D2 version, pinned once in the shared reference (currently 0.12.0) and moved forward by plugin releases, 1.0 included. Skills never fall back to older syntax. `arc42-setup` reads the renderer's version (`d2 --version`, or Kroki `/health`); when it is older than the target, it names the remedy: for a self-hosted Kroki, an image built with `--build-arg D2_VERSION=<target>`; for the public instance (`kroki-server-url` on `kroki.io`), which cannot be rebuilt, self-hosting Kroki built that way, as a CI service or a compose service, with `kroki-server-url` pointing to it. On a bump, `arc42-check` warns on deprecated syntax with its replacement (CR-STY-05), and a skill rewrites it the next time it touches that diagram. Nothing is rewritten in bulk.

**One static board.** All of a diagram's meaning is in labels and the legend. No `tooltip`, layers, scenarios, steps or animation, no `layout: cycle`, and no connection that starts or ends at another connection (CR-STY-10). `link` is used only for drill-down to another page or unit (for example a chapter 5 level-1 block linking to its Subsystem documentation), and each such link is repeated as a text link next to the diagram.

**Annotations** (ADR 0031). A diagram may carry at most two `annotation`s, in any view: a mark with a short note on a shape or an edge, to point at what the page is about, such as a risk or a timeout. The marks are `circle`, `box`, `cross` and `arrow`, and `trace` on an edge. An annotation on a shape that holds other shapes names its mark, because D2 otherwise draws a `brace` there. Each note points at a fact the text of the page already states, so no fact lives only in the picture; the skill judges that, and CR-STY-10 checks the number and the marks. No `lasso` and no annotation on the board itself. A mark can cover a label nearby, so the skill looks for that in the preview. D2 marks annotations as alpha: their syntax may change with a later target version.

```d2
payment-provider -> payment: "reports result (webhook)" {
  class: flow
  annotation: "up to 10 min late"
  annotation.shape: trace
}
```

**Keys.** Short, stable, glossary-derived kebab-case keys. The same element has the same key in every view (chapters 3, 5, 6, 7), in one key space per unit, and a Shared element has the same key in every unit ([documentation-structure.md](documentation-structure.md#6-ids)). A key is the element's anchor without its prefix (`payment` for `bb-payment`), or a stakeholder slug; the label carries the readable name. A rename is its own deliberate change, applied to every diagram using the key; a Shared element is renamed only at its home.

**Ports** (ADR 0023). A named interface is drawn as a port, `if-<key>: "<interface name>" { shape: port }`: its key is the interface's anchor, its label the interface's name, and it has no class. The same port appears with the same key and label in every view that can show it.

| View | Where the port sits | Its edges |
|---|---|---|
| Context (3), technical context (3.2) | on the subject | exactly one, outside the subject, from the side that starts the interaction, with a verb phrase and the technology: `shop.if-card-payment -> payment-provider: "requests card payment (REST)"` |
| Level 1 and refined blocks (5) | on the `boundary` container | one to each block inside that handles the interface, in the direction of the context diagram, without a label |
| Between blocks (5) | on each of the two blocks that has its own Subsystem documentation, and in that unit on the subject | one, from the side that starts, with a verb phrase; it joins the two ports when both blocks have one: `ordering.if-order-payment -> payment.if-order-payment: "requests payment"` |

- An edge at a port does not repeat the interface's name.
- A view with ports on its `boundary` sets `direction: right` for the board and for the container. The context diagram keeps the default direction, where its labels overlap less.

**Interface edges without a port.** Ordinary blocks get no port, and D2 allows none in a sequence diagram. There, and in a deployment diagram, an edge or a message that crosses a named interface keeps its verb phrase and names the interface after `via`, with the technology in parentheses: `"requests card payment via Card payment (REST)"`. In a sequence diagram the first message that crosses an interface names it, and the later ones, replies and callbacks do not repeat it. In an edge label `via` is used for nothing else, and the name is compared with the interface's entry (CR-VIEW-16).

**Sequence diagrams** (chapter 6). A runtime scenario is one `layout: sequence` board; `shape: sequence-diagram` is the deprecated spelling (CR-STY-05). Its actors are element keys of chapters 3 and 5, declared first, in reading order, each with the label and class of its home diagram copied exactly. Lifelines are not edges. The target version numbers the messages by itself, and alternatives may branch. A group of messages or an alternative carries `shape: edge-group`. Notes are allowed: a `shape: page` note on an actor, and an `annotation` on a message, within the limit of two. Public Kroki may ship a D2 too old for sequence diagrams; the remedy is ADR 0008's (*Version*, above).

**Layout.** TALA by default. A diagram may override only `layout-engine` (`elk` or `dagre`), in its own `vars` block after the style. `layout: hierarchical` on a container is allowed for a view that is really layered, and `layout: grid` for real zones. Skills switch engine only when the user asks, a Diagram guide rule says so, or a rendered preview shows a problem the skill names.

**After writing a diagram.** The skill runs the tool package's `d2` subcommand ([tool-package.md](tool-package.md)), which uses the embedded D2.js: write or refresh a copied style block, `d2 fmt`, `d2 validate`, and with the bridge on, render the SVG and update the hash. The skill fixes validate errors before handing back. To read a diagram back, a skill uses `arc42-companion d2 read-back` (counts and one sentence per edge, from the compiled graph; [tool-package.md](tool-package.md)), never its own reading of a picture. When the tool package cannot run, it writes the source anyway, says nothing was validated, and leaves the bridge stale for CI to catch.

`arc42-check` reports diagram problems through the CR-STY rules ([check-rules.md](check-rules.md#sty-style-and-diagrams)).

## 6. Diagram bridge

ADR 0007. Only for setups without a site generator (`site.kind: plain`) and with `diagram_bridge: true`. `arc42-setup` turns it off and removes it once a site layer exists. The bridge exists until GitHub renders D2; removing it means deleting the markers, the wrapper, the SVGs and the `.gitattributes` entry, while the D2 source stays unchanged.

Inline SVG is not an option: GitHub's sanitizer strips inline `<svg>` and `data:` image URIs from rendered pages, so the bridge is a committed file.

**Diagram guide line.** With the bridge on, the Diagram guide holds one line: each diagram is also committed as an image in `diagrams/`, because GitHub cannot render D2. Removing the bridge removes the line.

**Files.** One SVG per bridged diagram at `<unit-folder>/diagrams/<diagram-id>.svg`, linked from the page as `diagrams/<diagram-id>.svg` (plain-layout pages sit in the unit folder). The SVG is rendered with the light and the dark theme of the style file, so `<img>` follows the reader's colour scheme.

**Markers (strict),** the same in both formats: `arc42:d2 begin id=<diagram-id> src=<hash>` … `arc42:d2 end`, around the image and the source wrapper.

AsciiDoc:

```asciidoc
// arc42:d2 begin id=context-shop src=3f9a1c07be52
ifdef::env-github[]
image::diagrams/context-shop.svg[Context of the shop]
endif::[]
ifndef::env-github[]
[d2,context-shop]
----
include::diagram-style.d2[]
…
----
endif::[]
// arc42:d2 end
```

Markdown (the fence wrapped in `<details>`):

````markdown
<!-- arc42:d2 begin id=context-shop src=3f9a1c07be52 -->
![Context of the shop](diagrams/context-shop.svg)

<details><summary>D2 source</summary>

```d2
…
```

</details>
<!-- arc42:d2 end -->
````

**Hash.** The first 12 hex characters of SHA-256 over the LF-normalised text of `diagram-style.d2`, one newline, then the LF-normalised diagram source as written in the page (for Markdown, without the pasted style block). LF-normalised turns CRLF and a lone CR into LF; each text keeps its own final newline. A unit without a style file hashes with the default style (section 3); a Subsystem documentation hashes with its own copy of the style file, source header included, else with its system's file, and its hashes are not decided when that file cannot be reached offline. Hashes compare without case. The `d2` subcommand writes it; `arc42-companion bridge verify` recomputes it.

**Who writes what.** The skill writes the markers and the wrapper; the `d2` subcommand fills the hash and renders `diagrams/<id>.svg` for the marker's `id=` ([tool-package.md](tool-package.md#subcommands)).

**Verify.** `bridge verify` fails on a stale hash, a missing SVG, or an orphan: an SVG in `diagrams/` that no marker references. A marker with no `src=` hash counts as a stale hash, and markers that hold no D2 diagram fail as well. The same conditions are CR-STY-06.

**Diffs.** When `arc42-setup` turns the bridge on, it adds `diagrams/*.svg linguist-generated=true` for the unit's folder to `.gitattributes`, so GitHub collapses SVG diffs in reviews; it removes the entry with the bridge.

**CI workflow.** `arc42-setup` offers one check-only workflow, copied into the user's repository as `.github/workflows/diagram-bridge.yml`, that runs `bridge verify` and fails on a stale hash. It never commits. It is the only workflow `arc42-setup` offers. Its template is `shared/companion/diagram-bridge-workflow.yml`; its run command carries the version pin, so the release process moves it ([packaging-and-releases.md](packaging-and-releases.md#5-versions-and-releases)).

## 7. What every writing skill does

The shared reference copied into every skill carries these steps for any page it writes:

1. Read 1.4 (through the chapter map) before writing. Follow a link from 1.4 to an existing conventions page.
2. Write prose by the Writing guide, or by the defaults in section 2 when there is none.
3. Draw only with classes from the style file, or, in a Markdown unit without one, the defaults in section 3, and put the legend link under every diagram; when that 1.4 is recorded `absent`, write no legend link and hand off to `arc42-setup` (section 3, No 1.4, no legend link). **While the unit's style is not decided** (CR-STY-16, CR-STY-33), `d2` and `tree` stop with a usage error. A skill that draws therefore probes first: at Orient it runs `d2 read-back` on a page of the unit (the state is the unit's), which is read-only and prints a `style:` line when the style is not decided or cannot be read ([tool-package.md](tool-package.md#package)). With that line, the skill draws nothing in this run, writes only what does not hang on a diagram, and adds one hand-off item that quotes the `style:` message and names its owner: for a style that is not decided, "`arc42-setup`: Revise, <message>" (in a subsystem whose system records none, "`arc42-setup` in <system>: …"); for a system style that cannot be read, "`user`: <message>", whose fix is the user's, such as naming `system_checkout`. When `d2` stops later on a page the probe could not cover, the same hand-off follows. It never writes a diagram and takes it back. This differs from a CLI that cannot run (section 5, After writing a diagram), where the skill still writes the source: here the source would have no style file to include.
4. Write ids and links as the Writing guide says, every link as *(document, page, anchor)*.

## 8. Shared references for drawing

Two plugin-written references in `shared/companion/`, for agents. Each skill named below points to them from its `SKILL.md`. ADR 0021 retires a diagram skill in their favour.

| File | Read by | Holds |
|---|---|---|
| `d2-practice.md` | `arc42-views`, `arc42-concepts`, `arc42-setup` (the style file and legend) | how to draw a good architecture diagram in D2 |
| `sketch-intake.md` | `arc42-views`, `arc42-concepts` | how to take the architect's sketch or description as input |

Neither repeats this file or `d2-target.md`; each links them. One exception: a skill ships only its references, not this spec, so `d2-practice.md` is the shipped home of the drawing rules of sections 3 and 5 that skills apply: the `key` edge, the legend link and the sequence-diagram rules.

**`d2-practice.md`** holds, as instructions:

1. **When to draw:** only when structure or interaction is the point. A diagram never repeats the Entry text, and the text never repeats the edges (ADR 0019).
2. **The six musts:** the title in the block title or caption, never inside the board; the legend link under the diagram (none while 1.4 is recorded `absent`, section 3); one abstraction level per diagram; every shape labelled with its name and a responsibility (`"Name\nresponsibility"`); every edge `->`, labelled with a verb phrase in its direction and the technology in parentheses (`"requests card payment (REST)"`), never a bare "uses", except the unlabelled edges at a boundary's ports; classes only, no colour of its own.
3. **Keys, labels, containers:** section 5's keys; containers only for real boundaries; one board per diagram, a deeper level as its own diagram reached by `link` plus a text link. Section 5's ports and `via` rules, with the shop's context and level-1 diagrams as the example.
4. **Classes:** the style file is the only source; a new class comes with its legend entry in one change, written by `arc42-setup`. Any other skill draws with the nearest existing class and hands the new class and its legend row to `arc42-setup` (section 3).
5. **Layout:** TALA by default; ELK for a pipeline, or when TALA's layout jumps between turns while the structure changes; dagre last. No `top`/`left`, no `near` to a shape, no spacer shapes, no fixed sizes; `d2 validate` is silent about TALA-only keywords under ELK. `layout: grid` only for zones that really form one, `layout: hierarchical` only for real layers, never `layout: cycle`.
6. **Sequence diagrams:** section 5's rules, with `shape: edge-group` on every message group and alternative: without it D2 draws the group as another actor, and `d2 validate` says nothing. Section 5's annotation rules stand beside them, for every view.
7. **Size:** a soft limit per board; split by zooming, never by shrinking labels.
8. **Anti-patterns**, each with a bad and a lean snippet: unlabelled, undirected or two-way edges; mixed abstraction levels; too many elements on one board; colour as meaning; layout hacks; two arrows at one port; a port named after data or a direction; an annotation that states a new fact; a diagram that only repeats prose; a semantically wrong symbol.
9. **The loop** (ADR 0026): write; run `arc42-companion d2`, treating warnings as failures (D2's `unmatched-glob` and `overwritten-style` among them, each with what it means and its fix); read back with `d2 read-back` (counts and one sentence per edge); run `d2 preview` and look at its PNG before asking: overlaps, crossings, arrow directions, whether the subject and the `key` edge stand out, a label cut off or covered by a mark, a port name covered by a label, a layout that jumped since the last preview, a picture wider than 3:1 or higher than 1:3 that another direction would fix (a level-1 view with many ports may stay wide). Fix what fails and render again. Then hand back the Write review: the Change summary with the preview linked. The architect may open the preview. In VS Code the review-pane mod shows it beside the chat, and in the terminal the Review page shows it, since a changed diagram makes a write large (ADR 0027). When the preview is not rendered, the change goes back as text lines (`A → B: label`) and the agent relies on `d2 read-back` alone. `d2 --watch` is named as a live preview the architect may run; the plugin ships no watch helper.
10. **Quoting:** a table of the mistakes D2 reads differently than meant, each with its fix: a label or key with a reserved character or a reserved word, a hex colour without quotes, a line break in an unquoted label.
11. **Self-check before the write:** yes/no questions that cover the Check rules and the judged ones (one level? earns its place? labels specific?).

The visual checks of item 9, the validate warnings and item 10 are adapted from the agent skill in D2's repository, in our own words. That skill is MPL-2.0 and this plugin is MIT, so no text of it is copied, and the plugin does not depend on it. Where its advice differs from this file, such as edge labels of one to three words or a title inside the diagram, this file holds.

**`sketch-intake.md`** holds the intake of ADR 0020's first phase:

- **Forms:** any, none required. An image (a photo, a Miro or Excalidraw export), diagram text (Mermaid, PlantUML, D2, Excalidraw JSON), a sketch-tool connector the user already has (read-only, never written to, never a dependency), or prose.
- **The ask:** once, at intake, naming the forms: "Do you have a sketch, a photo or a short description? Any of them works." For prose, a light prompt: the parts, one line on each part's job, who talks to whom in which direction.
- **Transcribe before reasoning.** The skill transcribes the input into D2 first; the transcription is the record. It reads it back one relation per line, with counts, from `d2 read-back`. An unlabelled box or arrow is a question, never an invented label.
- **Several views in one sketch:** name the views seen, ask which scope comes first, and transcribe one scope at a time.
- **Large sketches:** region by region, with a read-back and counts per region.
- **Afterwards:** the sketch is discarded. Nothing is committed; the inline D2 and the written Entries are the record (ADR 0007). Skills never commit images.

## 9. Entry stylesheet

ADR 0025. With `site.presentation: styled` ([documentation-structure.md](documentation-structure.md#13-presentation)), one stylesheet per system shows Entries as cards with a field grid and chips on the published site: `arc42-entries.css`, plus `arc42-entries.js` when the format is Markdown. The script adds the classes that Markdown sources cannot carry, derived from the anchor prefix, the field Label and the literal value; without JavaScript the page shows plain tables. The script marks an Entry's heading and its field table with classes; it never wraps them in a card or otherwise restructures the page. An Entry written as a block without a heading (a constraint's detail block) has its block title styled as the card's title. It holds the English Labels; for a unit in another language, `arc42-setup` adds the unit's field Labels to the script when it writes it.

**Ownership.** The System documentation (or Single-repo documentation) owns the files, as it owns the style file (ADR 0006). `arc42-setup` writes them from the plugin's defaults; once written, the user owns them, like the Writing guide. They sit where the style file sits (section 3): under Antora in the component's `modules/ROOT/partials/`, served through the playbook's supplemental UI files; otherwise in the same folder as the 1.4 page, or in the unit folder when 1.4 is `absent`. The plugin's default copies live in `shared/companion/`, like `diagram-style.d2`.

**Install hooks.** `arc42-setup` detects the generator from files it already reads or finds, and installs the files into that generator's own hook, through one Write review ([README.md](README.md#shared-skill-behaviour)):

| Generator | Detected from | Hook |
|---|---|---|
| Antora | `site.playbook` | the playbook's `ui.supplemental_files`: `css/arc42-entries.css`, whose `contents` points at the file, and `partials/head-meta.hbs` holding one `<link>` to it (the default UI's empty extension point; a UI without that partial gets `head-styles.hbs` replaced, keeping its existing links) |
| Asciidoctor build (GitHub or GitLab Pages, CI) | the build step that runs Asciidoctor | a `docinfo.html` linking the stylesheet, built with `-a docinfo=shared` (Asciidoctor drops it in `secure` mode) |
| MkDocs | `mkdocs.yml` | `extra_css` and `extra_javascript` |
| Docusaurus | `docusaurus.config.*` | `theme.customCss`, and the script as a client module |
| Jekyll | `_config.yml` | `assets/css/style.scss` importing the theme, then the stylesheet; the script through an include |

When another team owns the build file, `arc42-setup` proposes `plain` and offers `styled` with a hand-off: it writes the entries to add, and says the site looks plain until they are added.

**Detection and change.** `styled` when a generator is detected is the skill's proposal, which the user confirms; an absent `site.presentation` reads as `plain`. Changing `styled` to `plain` removes the hook entries `arc42-setup` installed; the stylesheet files stay, because the user owns them, and the hand-off names them.

**Subsystems.** Under Antora one playbook builds every unit, so the system's stylesheet serves them all. A Subsystem documentation that builds its own site keeps an exact copy of the system's files; the check reports drift ([check-rules.md](check-rules.md), CR-STY). Subsystems add no classes of their own. A team that styles more than the plugin does writes its own roles under any name outside `arc42-`, which the plugin reserves ([documentation-structure.md](documentation-structure.md#13-presentation), Local roles).

**Colour is never the only cue.** The chip always shows the word; colour, border and an optional icon only add to it. Chip text has at least 4.5:1 contrast against its background, borders and accent stripes at least 3:1. Light and dark themes are both covered: the colours are custom properties, and the dark palette applies only under the host's own theme marker: `[data-theme="dark"]` (Docusaurus), `[data-md-color-scheme="slate"]` (MkDocs Material) and `html.dark` (class-based themes). The reader's OS colour scheme alone never switches it, because many hosts (the Antora default UI, Asciidoctor's default stylesheet, most Jekyll themes) have no dark theme: there chips keep the light palette on the light page. A host that turns dark through a media query alone gets light chips, readable on their own background; the team adds its host's marker or media query to the stylesheet it owns. Values stay lower case in the source; only CSS upper-cases them. Emoji never stand in for a value.
