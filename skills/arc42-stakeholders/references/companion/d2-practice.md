# D2 practice

How to draw a good architecture diagram in D2. Read this before you write or change a diagram. The syntax version is in [`d2-target.md`](d2-target.md); the style file, its classes and the legend are in the unit's 1.4, or in [`default-conventions.md`](default-conventions.md) and [`diagram-style.d2`](diagram-style.d2) when it has none; where a diagram sits and how its style is pasted or included is in [`skill-behaviour.md`](skill-behaviour.md) (*Write by the conventions*, *D2*). `arc42-check` enforces most of what follows (CR-STY-01 to CR-STY-27).

## 1. When to draw

Draw only when structure or interaction is the point: who talks to whom, what sits inside what, what runs where, in which order. A diagram never repeats the Entry text, and the text never walks through the edges again. When the text needs a fact the picture shows, link the diagram instead of retelling it.

## 2. The six musts

1. **Title outside the board.** The title is the block title (AsciiDoc `.Title`) or the caption line above the fence, never a text shape inside the board.
2. **Legend link under the diagram.** One line under every diagram: the Label `diagram.notation` ("Notation"), a colon, and a link to 1.4 (`section-documentation-conventions`; in a Subsystem documentation, the system's 1.4). With the Diagram bridge on, the line stands after `arc42:d2 end`. **No 1.4, no legend link:** while the chapter map records that 1.4 `absent`, write no such line, because its link would have no target; hand off "`arc42-setup`: Revise, scaffold 1.4 with the Diagram guide" once instead (in a subsystem, "`arc42-setup` in the System documentation: …"). A mapped 1.4 keeps the line, also while it is Not yet written or Not applicable.
3. **One abstraction level.** A context diagram shows the system and its neighbours; a level-1 diagram shows the blocks inside it; a class or a table is never next to a system.
4. **Every shape names itself and its job:** `"Name\nresponsibility"`, the name as in the glossary, the responsibility in a few words.
5. **Every edge `->`, labelled with a verb phrase in its direction, the technology in parentheses:** `"requests card payment (REST)"`. Never a bare "uses", "calls", "talks to" or "data".
6. **Classes only, no colour.** The look comes from the style file's classes, so the legend explains every look and the dark theme works.

```d2
shop: "Shop\nsells goods to customers" { class: subject }
payment-provider: "Payment provider\nsettles card payments" { class: external }
shop -> payment-provider: "requests card payment (REST)" { class: key }
payment-provider -> shop: "reports payment result (webhook)" { class: flow }
```

## 3. Keys, labels, containers

- **Keys** are short, stable, kebab-case and derived from the glossary term: the element's anchor without its prefix (`payment` for `bb-payment`), or a stakeholder slug. The label carries the readable name.
- **One key, one element, in every view.** The same element has the same key, the same label and the same class in chapters 3, 5, 6 and 7 of a unit (`subject` and `boundary` may change with the diagram's scope). A Shared element keeps its key in every unit. A rename is its own change, applied to every diagram that uses the key; a Shared element is renamed only at its home.
- **Containers only for real boundaries:** a system, a subsystem, a deployment zone. Never a container just to group boxes visually; the container gets class `boundary` (or `node` in a deployment view) and a label.
- **One board per diagram.** A deeper level is its own diagram, reached by `link` on the shape and repeated as a text link next to the diagram:

```d2
payment: "Payment\ntakes card payments" { class: block; link: "../payment/05-building-block-view.md#section-building-block-view" }
```

Drill down: [Payment](../payment/05-building-block-view.md#section-building-block-view)

## 4. Classes

The style file is the only source of classes and of the look. Node classes: `subject` (the system or subsystem the diagram is about), `block`, `external`, `actor`, `boundary` (containers only), `node` (deployment target). Edge classes: `flow`, and `key` for the one connection the diagram is about, at most one per board. Every shape carries a class.

A missing class is never invented inline. The style file and its legend are `arc42-setup`'s (in the System documentation; subsystem copies stay exact): it adds a new class together with its legend row, in one change, after the user accepts. Any other skill draws with the nearest existing class and hands the proposed class and its legend row to `arc42-setup`; the view is redrawn with the new class later.

## 5. Layout

- TALA by default, as the style file sets it. Switch only when the user asks, a Diagram guide rule says so, or a rendered preview shows a problem you can name.
- ELK for a pipeline (a left-to-right chain), or when TALA's layout jumps between turns while the structure changes; dagre last. Override only `layout-engine`, in the diagram's own `vars` block after the style:

```d2
vars: { d2-config: { layout-engine: elk } }
```

- No `top` or `left`, no `near` naming another shape, no spacer shapes, no `width` or `height`. `d2 validate` is silent about keywords only TALA reads, so under ELK they are silently ignored.
- A grid (`grid-rows`, `grid-columns`) only for zones that really form one, such as availability zones of the same size.

## 6. Sequence diagrams

A runtime scenario is one `layout: sequence` board.

- Its actors are element keys of chapters 3 and 5, with their labels and classes, declared first, in reading order.
- Every message is `->`, labelled with a verb phrase; a reply is its own message back.
- Notes: a `shape: page` note on an actor, or an `annotation` on a message. Both are static.
- `shape: edge-group` on every group of messages and every alternative, labelled with its condition. Without it D2 draws the group as another actor, and `d2 validate` says nothing.

```d2
layout: sequence
customer: "Customer" { class: actor }
shop: "Shop" { class: subject }
payment-provider: "Payment provider" { class: external }
customer -> shop: "places order"
shop -> payment-provider: "requests card payment (REST)" { annotation: "times out after 30 s" }
payment-provider -> shop: "reports payment result (webhook)"
declined: "payment declined" {
  shape: edge-group
  shop -> customer: "asks for another card"
}
```

## 7. Size

A board stays readable at about 25 shapes and 40 shapes plus edges together (CR-STY-27 reports more). Split a crowded board by zooming: a deeper diagram per block, reached by `link`. Never shrink labels or drop responsibilities to make it fit.

## 8. Anti-patterns

**Unlabelled, undirected or two-way edges.** The reader cannot tell who starts the interaction or what it does.

```d2
# bad
ordering <-> payment
# lean
ordering -> payment: "requests payment (REST)" { class: flow }
payment -> ordering: "confirms payment (event)" { class: flow }
```

**Mixed abstraction levels.** A system, one of its classes and a database table on one board.

```d2
# bad
shop: "Shop" { class: subject }
OrderRepository: "OrderRepository" { class: block }
shop -> OrderRepository: "uses"
# lean: the context diagram shows the shop; OrderRepository belongs to no diagram, or to the ordering block's own
shop: "Shop\nsells goods to customers" { class: subject }
```

**Too many elements on one board.** Thirty boxes with crossing edges; nobody reads it.

```d2
# lean: the level-1 diagram keeps nine blocks; ordering gets its own diagram
ordering: "Ordering\ntakes and tracks orders" { class: block; link: "#bb-ordering" }
```

**Colour as meaning.** Red for "critical" has no legend entry and vanishes in the dark theme.

```d2
# bad
payment: "Payment" { style.fill: red }
# lean
payment: "Payment\ntakes card payments" { class: block }
```

**Layout hacks.** Fixed positions break on the next change and under another engine.

```d2
# bad
payment: "Payment" { class: block; top: 120; left: 300 }
# lean
payment: "Payment\ntakes card payments" { class: block }
```

**A diagram that only repeats prose.** Two boxes and one arrow next to a sentence that says the same: delete the diagram, or the sentence.

**A semantically wrong symbol.** A cylinder reads as a database, a person as a human actor, a 3D box as a deployment node. Use the class whose legend entry says what the element is; never `shape: cylinder` for a service.

## 9. The loop

1. Write the diagram in the page. A diagram the page draws from an adopted D2 file (`d2::…[svg]`, see [`skill-behaviour.md`](skill-behaviour.md), *D2*) is changed in that file, in place, never moved inline.
2. Run the run command's `d2 <page>` (see [`run-command.md`](run-command.md)); it readies the page's adopted D2 files too. Treat every warning as a failure and fix it.
3. Read it back with `d2 read-back <page> --id <diagram-id>`: counts and one sentence per edge, from the compiled graph. Compare the counts and every sentence with what you meant; never trust your own reading of a picture.
4. Run `d2 preview <page> --id <diagram-id>` and read the PNG it writes into `.arc42/sketch/` before you ask anything: overlaps, crossings, arrow directions, whether the subject and the `key` edge stand out, a label cut off, a layout that jumped since the last preview. Fix what fails and render again. When it prints `preview: not rendered (…)`, rely on the read-back alone. The architect may run `d2 --watch` for a live preview; the plugin ships no watch helper.
5. Hand back the Write review ([`skill-behaviour.md`](skill-behaviour.md), *Write review*): the Change summary with the preview linked, or, when it was not rendered, the change lines `d2 preview` printed. Never a source diff.

## 10. Self-check before the write

Answer each with yes or no; fix or ask about every no.

1. Does the diagram show structure or interaction the text does not already say?
2. Does it stay on one abstraction level?
3. Does every shape have a class of the style file and a label `"Name\nresponsibility"`?
4. Does every edge use `->`, with a verb phrase and the technology, and is none of them a duplicate?
5. Is there at most one `key` edge, and is it the connection the diagram is about?
6. Is there no `style`, `shape` or `icon` outside the style file, no position, size or `near` to a shape?
7. Does every key match its key, label and class in the unit's other views?
8. Are there at most about 25 shapes, and does every shape in a context or building block diagram have an edge?
9. Are the title outside the board and the Notation line under it (none while 1.4 is recorded `absent`)?
10. Are the labels specific: false for a different system?
