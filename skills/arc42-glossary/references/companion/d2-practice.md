# D2 practice

How to draw a good architecture diagram in D2. Read this before you write or change a diagram. The syntax version is in [`d2-target.md`](d2-target.md); the style file, its classes and the legend are in the unit's 1.4, or in [`default-conventions.md`](default-conventions.md) and [`diagram-style.d2`](diagram-style.d2) when it has none; where a diagram sits and how its style is pasted or included is in [`skill-behaviour.md`](skill-behaviour.md) (*Write by the conventions*, *D2*). `arc42-check` enforces most of what follows (CR-STY-01 to CR-STY-27).

## 1. When to draw

Draw only when structure or interaction is the point: who talks to whom, what sits inside what, what runs where, in which order. A diagram never repeats the Entry text, and the text never walks through the edges again. When the text needs a fact the picture shows, link the diagram instead of retelling it.

## 2. The six musts

1. **Title outside the board.** The title is the block title (AsciiDoc `.Title`) or the caption line above the fence, never a text shape inside the board.
2. **Legend link under the diagram.** One line under every diagram: the Label `diagram.notation` ("Notation"), a colon, and a link to 1.4 (`section-documentation-conventions`; in a Subsystem documentation, the system's 1.4). With the Diagram bridge on, the line stands after `arc42:d2 end`. **No 1.4, no legend link:** while the chapter map records that 1.4 `absent`, write no such line, because its link would have no target; hand off "`arc42-setup`: Revise, scaffold 1.4 with the Diagram guide" once instead (in a subsystem, "`arc42-setup` in the System documentation: …"). A mapped 1.4 keeps the line, also while it is Not yet written or Not applicable.
3. **One abstraction level.** A context diagram shows the system and its neighbours; a level-1 diagram shows the blocks inside it; a class or a table is never next to a system.
4. **Every shape names itself and its job:** `"Name\nresponsibility"`, the name as in the glossary, the responsibility in a few words. A port is labelled with its interface's name only (section 3).
5. **Every edge `->`, labelled with a verb phrase in its direction, the technology in parentheses:** `"requests card payment (REST)"`. When nobody has named the technology, leave the parentheses out; never guess it. Never a bare "uses", "calls", "talks to" or "data". One exception: an edge between a boundary's port and a block inside carries no label.
6. **Classes only, no colour.** The look comes from the style file's classes, so the legend explains every look and the dark theme works.

## 3. Keys, labels, containers

- **Keys** are short, stable, kebab-case and derived from the glossary term: the element's anchor without its prefix (`payment` for `bb-payment`), or a stakeholder slug. The label carries the readable name.
- **One key, one element, in every view.** The same element has the same key, the same label and the same class in chapters 3, 5, 6 and 7 of a unit (`subject` and `boundary` may change with the diagram's scope). A Shared element keeps its key in every unit. A rename is its own change, applied to every diagram that uses the key; a Shared element is renamed only at its home.
- **Containers only for real boundaries:** a system, a subsystem, a deployment zone. Never a container just to group boxes visually; the container gets class `boundary` (or `node` in a deployment view) and a label.
- **One board per diagram.** A deeper level is its own diagram, reached by `link` on the shape and repeated as a text link next to the diagram (*Between blocks* below).

### Ports: a named interface

A named interface of chapter 3 is a port, `if-<key>: "<interface name>" { shape: port }`: the key is the interface's anchor, the label its name, and it has no class. It keeps both in every view. An edge at a port does not repeat the interface's name.

**Context view, the technical context too: on the subject, one arrow each.** The arrow points from the side that starts the interaction. A reply or a callback that belongs to it gets no second arrow: the interface table and the sequence diagrams show it. Every external system's edge ends at a port, and once there is one, every person's does too, because an edge without a port can land on another interface's port. Keep the default direction, where the labels overlap less.

```d2
customer: "Customer\nbuys goods" { class: actor }
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop.if-storefront: "places order (HTTPS)" { class: flow }
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
```

**Level 1 and refined blocks: the same ports on the `boundary`.** Each port has one edge to every block that handles the interface, in the direction of the context view and without a label, which would cover the port's name. The partners are not drawn again. Set `direction: right` on the board and on the container.

```d2
direction: right
shop: "Shop\nsells goods to customers" {
  class: boundary
  direction: right
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
  ordering: "Ordering\ntakes and tracks orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
  if-storefront -> ordering: { class: flow }
  ordering -> payment: "requests payment" { class: flow }
  payment -> if-card-payment: { class: key }
}
```

**Between blocks: only on a block with its own Subsystem documentation**, which shows the same port on its subject. When both blocks have one, the edge joins their two ports.

```d2
ordering: "Ordering\ntakes and tracks orders" { class: block }
payment: "Payment\ntakes card payments" {
  class: block
  link: "../payment/05-building-block-view.md#section-building-block-view"
  if-order-payment: "Order payment" { shape: port }
}
ordering -> payment.if-order-payment: "requests payment" { class: flow }
```

Drill down: [Payment](../payment/05-building-block-view.md#section-building-block-view)

### `via`: a named interface without a port

Ordinary blocks get no port, and a sequence diagram allows none. There, and in a deployment view, the label keeps its verb phrase and names the interface after `via`: `"requests card payment via Card payment (REST)"`. The name is the one in the interface's entry (CR-VIEW-16). Use `via` in an edge label for nothing else: a technology belongs in the parentheses.

## 4. Classes

The style file is the only source of classes and of the look. Node classes: `subject` (the system or subsystem the diagram is about), `block`, `external`, `actor`, `boundary` (containers only), `node` (deployment target). Edge classes: `flow`, and `key` for the one connection the diagram is about, at most one per board. Every shape carries a class.

A missing class is never invented inline. The style file and its legend are `arc42-setup`'s (in the System documentation; subsystem copies stay exact): it adds a new class together with its legend row, in one change, after the user accepts. Any other skill draws with the nearest existing class and hands the proposed class and its legend row to `arc42-setup`; the view is redrawn with the new class later.

## 5. Layout

- TALA by default, as the style file sets it. Switch only when the user asks, a Diagram guide rule says so, or a rendered preview shows a problem you can name.
- ELK for a pipeline (a left-to-right chain), or when TALA's layout jumps between turns while the structure changes; dagre last. Override only the engine, in the diagram's own block after the style: `vars: { d2-config: { layout-engine: elk } }`.
- No `top` or `left`, no `near` naming another shape, no spacer shapes, no `width` or `height`.
- `d2 validate` is silent about what only TALA reads. Under ELK or dagre a container's own `direction` is ignored, so drop it when you switch, and `layout: hierarchical` fails only when it is drawn.
- `layout: hierarchical` only for real layers, `layout: grid` only for zones that really form a grid, such as availability zones of the same size. Never `layout: cycle`.
- Write no globs (`*`, `**`): give each shape and edge its class where it is declared.
- One static picture: no `tooltip`, `layers`, `scenarios`, `steps` or animation, and no edge that starts or ends at another edge (CR-STY-10).

## 6. Sequence diagrams and annotations

A runtime scenario is one `layout: sequence` board (`shape: sequence-diagram` is the deprecated spelling: replace it when you touch the diagram).

- Its actors are element keys of chapters 3 and 5, with the label and class of their home diagram copied exactly, declared first, in reading order. They have no ports.
- Every message is `->`, labelled with a verb phrase; a reply is its own message back. D2 numbers the messages. A message needs no class.
- The first message that crosses a named interface names it after `via`; the later ones, replies and callbacks do not repeat it.
- `shape: edge-group` on every group of messages, labelled with its condition. Without it D2 draws the group as another actor, and `d2 validate` says nothing.
- Alternatives are the branches of one group with `shape: edge-group { branched: true }`: each branch is labelled with its condition, has no `shape`, and every message of the group sits in a branch. A single error case stays a plain group.
- A note is a `shape: page` shape on an actor (`shop.waiting: "waits for the result" { shape: page }`), or an annotation on a message.

```d2
layout: sequence
customer: "Customer\nbuys goods" { class: actor }
shop: "Shop\nsells goods to customers" { class: subject }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop: "places order via Storefront (HTTPS)"
shop -> payment-provider: "requests card payment via Card payment (REST)"
payment-provider -> shop: "reports payment result (webhook)" {
  annotation: "up to 10 min late"
  annotation.shape: trace
}
outcome: "payment result" {
  shape: edge-group { branched: true }
  accepted: "payment accepted" {
    shop -> customer: "confirms order"
  }
  declined: "payment declined" {
    shop -> customer: "asks for another card"
  }
}
```

**Annotations** are allowed in every view: a mark with a short note on a shape or an edge that points at what the page is about, such as a risk or a timeout.

- At most two per diagram, sequence messages included.
- The note points at a fact the page's text already states. Write that sentence first.
- Always set the mark, `annotation.shape`: `circle`, `box`, `cross` or `arrow`, and on an edge also `trace`. Without it D2 draws a `brace` on a container, which is not one of our marks.
- Never on the board itself, in a class or through a glob.

## 7. Size

A board stays readable at about 25 shapes and 40 shapes plus edges together (CR-STY-27 reports more). Split a crowded board by zooming: a deeper diagram per block, reached by `link`. Never shrink labels or drop responsibilities to make it fit.

## 8. Anti-patterns

**Unlabelled, undirected or two-way edges.** The reader cannot tell who starts the interaction or what it does. An answer to a request belongs in the sequence diagram.

```d2
# bad
ordering <-> payment
# lean
ordering: "Ordering\ntakes and tracks orders" { class: block }
payment: "Payment\ntakes card payments" { class: block }
ordering -> payment: "requests payment" { class: flow }
```

**Mixed abstraction levels.** A block next to a class or a database table of another block.

```d2
# bad
payment: "Payment\ntakes card payments" { class: block }
OrderRepository: "OrderRepository" { class: block }
OrderRepository -> payment: "requests payment"
# lean: the block that owns the class stands for it
ordering: "Ordering\ntakes and tracks orders" { class: block }
payment: "Payment\ntakes card payments" { class: block }
ordering -> payment: "requests payment" { class: flow }
```

**Too many elements on one board.** Thirty boxes with crossing edges; nobody reads it. Keep the blocks of one level and give a crowded block its own diagram.

```d2
# bad
ordering: "Ordering" { class: block; cart; pricing; stock-check; invoice; order-history; returns }
# lean
ordering: "Ordering\ntakes and tracks orders" { class: block; link: "#bb-ordering" }
payment: "Payment\ntakes card payments" { class: block }
ordering -> payment: "requests payment" { class: flow }
```

Drill down: [Ordering](#bb-ordering)

**Colour as meaning.** Red for "critical" has no legend entry and vanishes in the dark theme. The one connection the diagram is about has the class `key`.

```d2
# bad
payment: "Payment\ntakes card payments" { class: block; style.fill: red }
# lean
ordering: "Ordering\ntakes and tracks orders" { class: block }
payment: "Payment\ntakes card payments" { class: block }
ordering -> payment: "requests payment" { class: key }
```

**Layout hacks.** Fixed positions break on the next change and under another engine. The lean form is the same diagram without them.

```d2
# bad
payment: "Payment\ntakes card payments" { class: block; top: 120; left: 300 }
```

**Two arrows at one port, or a port named after data or a direction.** Two arrows take long detours, and a port per payload or direction hides that it is one interface.

```d2
# bad
shop.if-payment-result: "Payment result" { shape: port }
shop.if-outgoing: "Outgoing" { shape: port }
shop.if-card-payment -> payment-provider: "requests card payment (REST)"
payment-provider -> shop.if-card-payment: "reports payment result (webhook)"
# lean: one interface named after its purpose, one arrow from the side that starts
shop: "Shop\nsells goods to customers" {
  class: subject
  if-card-payment: "Card payment" { shape: port }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
```

**An annotation that states a new fact.** Nobody finds a fact that lives only in a picture.

```d2
# bad: no sentence on the page says it
payment.annotation: "retries three times, then alerts the operator"
# lean: the page says "Payment gives up after 30 seconds."
ordering: "Ordering\ntakes and tracks orders" { class: block }
payment: "Payment\ntakes card payments" { class: block }
ordering -> payment: "requests payment" {
  class: flow
  annotation: "gives up after 30 s"
  annotation.shape: trace
}
```

**A diagram that only repeats prose.** Two boxes and one arrow next to a sentence that says the same: delete the diagram, or the sentence.

**A semantically wrong symbol.** A cylinder reads as a database, a person as a human actor, a 3D box as a deployment node. Use the class whose legend entry says what the element is; never `shape: cylinder` for a service.

## 9. The loop

1. Write the diagram in the page. A diagram the page draws from an adopted D2 file (`d2::…[svg]`, see [`skill-behaviour.md`](skill-behaviour.md), *D2*) is changed in that file, in place, never moved inline.
2. Run the run command's `d2 <page>` (see [`run-command.md`](run-command.md)); it readies the page's adopted D2 files too. Fix every error (`d2:`) and every warning (`d2 warning:`) it prints: a warning leaves the exit code at 0, but it is a failure here.
3. Read it back with `d2 read-back <page> [--id <diagram-id>]`: counts and one sentence per edge, from the compiled graph. Compare the counts and every sentence with what you meant; never trust your own reading of a picture. An element you did not mean, or a label cut short, is a quoting mistake (section 10).
4. Run `d2 preview <page> [--id <diagram-id>]` (`--id` only for a diagram that has an id) and read the PNG it writes into `.arc42/sketch/` before you ask anything. Go through every row of *What to look for*, fix what fails and render again. When it prints `preview: not rendered (…)`, rely on the read-back alone. The architect may run `d2 --watch` for a live preview; the plugin ships no watch helper.
5. Hand back the Write review ([`skill-behaviour.md`](skill-behaviour.md), *Write review*): the Change summary with the preview linked, or, when it was not rendered, the change lines `d2 preview` printed. Never a source diff.

### What to look for in the preview

| Look at | Fix |
|---|---|
| Shapes or labels that overlap, edges that cross or take detours | fewer elements, then another engine (section 5) |
| Arrow directions | the side that starts is the source |
| The subject and the `key` edge stand out at first sight | the right class on them, on nothing else |
| A label cut off, or covered by an annotation's mark | a shorter label; another mark, or none |
| A port's name covered by a label | no label on edges at a boundary's port |
| A layout that jumped since the last preview | ELK, while the structure still changes |
| A picture wider than 3:1 or higher than 1:3 | the other `direction`, unless it only turns the strip; then split by zooming. A level-1 view with many ports may stay wide |

### Two warnings of the loop

They matter when an adopted diagram holds globs or styles of its own.

| Warning | Means | Fix |
|---|---|---|
| "The selector … did not match any …" (`unmatched-glob`) | a selector such as `(ordering -> *)[*]` matches nothing, so its class or style reaches no element: often a renamed or mistyped key | correct the key, or delete the glob and set the class on the element |
| "The next assignment … replaces …" (`overwritten-style`) | an element's own style is set twice, and only the last one counts | delete both and use a class |

Neither finds a mistyped class name: compare the classes with the style file.

## 10. Quoting

D2 reads these differently than you meant, most of them without an error. Write every label in double quotes and every key in kebab-case; then only the last two rows can still happen.

| Written | D2 reads | Write |
|---|---|---|
| `a: C# service { class: block }` | `#` starts a comment: the label is "C", the class is gone | `a: "C# service" { class: block }` |
| `a: takes orders; tracks them` | `;` ends the statement: a second shape "tracks them" | `a: "takes orders; tracks them"` |
| a line break in an unquoted label | a second shape named like the second line | `"Shop\nsells goods"` on one line |
| `a -> b: GET /orders/{id}` | `{` opens a map: an error. `[` or `@` at the start of a label is an error too, or the label is lost | `a -> b: "GET /orders/{id}"` |
| `api.v2: "API"` | a shape `v2` inside a container `api` | `api-v2: "API"` |
| `nginx:1.25: "Proxy"` | a shape `nginx` with the label `1.25: "Proxy"` | `nginx: "Proxy"` |
| `order--entry: "Order entry"` | an edge from `order` to `entry` (`->` in a key too) | `order-entry: "Order entry"` |
| `linear-gradient(#0f766e, …)` in a style file | everything from `#` on is a comment. A colour alone, `fill: #0f766e`, is read as meant | quotes around every colour |
| `'Shop\nsells goods'` | single quotes keep `\n` as two characters | double quotes |
| `steps: "Steps"`, `link`, `class`, `label`, `layout`, `near`, `top` as a key | a D2 keyword: the shape vanishes without a word, or an error | `"steps": "Steps"`, quoted in every edge too |
| `"costs ${amount}"` | a variable, also in double quotes: an error | `'costs ${amount}'`, the one use of single quotes |

## 11. Self-check before the write

Answer each with yes or no; fix or ask about every no.

1. Does the diagram show structure or interaction the text does not already say?
2. Does it stay on one abstraction level?
3. Does every shape have a class of the style file and a label `"Name\nresponsibility"`?
4. Does every edge use `->`, with a verb phrase and the technology when it is known, and is none of them a duplicate? (An edge at a boundary's port has no label.)
5. Is there at most one `key` edge, and is it the connection the diagram is about?
6. Is there no `style`, `shape` or `icon` outside the style file (except `port`, `page`, `edge-group` and an annotation's mark), no position, size or `near` to a shape, and nothing interactive or animated?
7. Does every key match its key, label and class in the unit's other views?
8. Does every named interface show as its port, or after `via` where no port can be, with the name of its entry? Is every message group an `edge-group`, with alternatives as its branches? Does each port in the context view have exactly one arrow, from the side that starts?
9. Are there at most two annotations, each with its mark set and its fact stated in the page's text?
10. Are there at most about 25 shapes, and does every shape in a context or building block diagram have an edge?
11. Does every `link` have its text link next to the diagram, and are the title outside the board and the Notation line under it (none while 1.4 is recorded `absent`)?
12. Are the labels specific: false for a different system?
