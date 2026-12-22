# Chapter 5 Building Block View

The static structure inside the system: a **whitebox** (the system's, then one per refined block) with its diagram, why it is cut this way, and one entry per **Building block** in it. Load this file when chapter 5 is touched, and when a zoom in from the context lands here.

## 1. The form

Under the chapter heading (`label:chapter.5`, anchor `section-building-block-view`) stands the level-1 whitebox. In a Subsystem documentation, the up-link line comes first (`label:building-block.level-1-entry`, a colon, a link to the subsystem's level-1 entry in the System documentation); the subsystem's own whitebox follows, numbered locally from level 1.

**A whitebox** holds, in this order:

1. its D2 diagram and the Notation line under it;
2. one paragraph led by `label:building-block.why-split` in bold: why the parts are cut this way, with the fact that forced the cut (a quality goal, a constraint, a team, a rate of change). Never "separation of concerns";
3. at level 1 only: the *Interfaces* table, when two blocks share a named interface (see below);
4. one entry per block of the diagram.

**The whitebox diagram** (diagram id `level-1-<subject key>` for level 1, `whitebox-<block key>` for a refined block; the first D2 diagram of chapter 5 is the level-1 diagram):

- the scope as one container with class `boundary`, key and label = those it has in the view above (the subject's of chapter 3 at level 1, the block's for a refined block);
- one shape per block inside it, key = the block's key, class `block`, labelled `"Name\nwhat it does"`;
- **the interfaces of chapter 3 as ports on the container**, key and label as in the context diagram: all of them at level 1, those the block handles in a refined block's whitebox. Each port has one edge to every block that handles the interface, without a label, in the direction of the context diagram: `if-storefront -> ordering` when the partner starts, `payment -> if-card-payment` when the system does. With a port on it, set `direction: right` on the board and on the container (`d2-practice.md` section 3);
- **no partner behind a port**, people included: the reader gets from the block's *Interfaces* field to the chapter 3 row, which names the partner. Only a partner whose row has no named interface stands outside the container, with its chapter 3 key, label and class copied as they are (a bare name stays a bare name; fixing it is a chapter 3 change), its edge from the starter, ending on a block;
- one edge per interface or exchange between two blocks, from the block that starts it, with a verb phrase. A reply gets no edge. A named interface between ordinary blocks stands after `via`: `"requests payment via Order payment (REST)"`. A block with its own Subsystem documentation shows the interface as a port instead ("Between blocks" in `d2-practice.md` section 3);
- at a refined block, the neighbouring blocks outside the container;
- every edge ends on a block, a port or a partner, never on the container. At most one edge with class `key`, every other edge `flow`;
- nothing from another level: no class, no table, no inner part of a block that has its own whitebox. A level-1 block of a System documentation that has a Subsystem documentation may carry `link:` to it, repeated as a text link (its *Subsystem documentation* field).

The check compares level 1 with the interface table of chapter 3 (CR-VIEW-03) and with the *Interfaces* table below (CR-VIEW-07), and each block's *Interfaces* field with the ports it has an edge to (CR-VIEW-15). While chapter 3 has no interface table, draw no ports and no partners, and put the chapter 3 Sharpen into the hand-off.

**A block entry** is a heading one level below the whitebox's heading, with the anchor `bb-<key>`, then the field list. Fields are Labels:

| Field | Label | Holds |
|---|---|---|
| *Responsibility* | `building-block.responsibility` | what the block is for, in one or two sentences: what it decides or owns that no other block does; never a list of its classes, never its name restated |
| *Interfaces* | `building-block.interfaces` | links to the `if-` rows (chapter 3, or the *Interfaces* table) the block provides or uses, every interface whose port it has an edge to among them; a `cp-` row only for a partner without a named interface |
| *Code* | `building-block.code` | its code location, a path relative to the repository root, in backticks; only when the repository holds code |
| *Why refined* | `building-block.why-refined` | only for a refined block: why it is worth a deeper level, with the fact behind it |
| *Subsystem documentation* | `building-block.subsystem-documentation` | the down-link, written by `arc42-setup`; keep it |

A field without its stage settled is left out; a stage the architect cannot answer is an Open point in its field (`| Code | <!-- arc42:todo --> Open point: where the audit code will live is not decided |`; in AsciiDoc `// arc42:todo` on the line above the field).

**A refined block** carries *Why refined*; its whitebox follows its entry, its blocks use the same entry form one heading level deeper.

**The level-1 *Interfaces* table** is the home of the interfaces between level-1 blocks (in a System documentation: between subsystems). One row per interface:

| Column | Label | Holds |
|---|---|---|
| Interface | `interfaces.interface` | the anchor `if-<key>` and the interface's name, after its purpose as in chapter 3 |
| Started by | `interfaces.started-by` | the key of the block that starts the interaction, linked to its `bb-` entry |
| With | `interfaces.with` | the key of the other block, linked to its `bb-` entry |
| Data | `interfaces.data` | what crosses it in both directions, specific enough to be false for another interface |

An interface to a partner has its row only in chapter 3; the block that handles it links that row in its *Interfaces* field.

Markdown:

````markdown
<a id="section-building-block-view"></a>
## Building Block View

```d2
# arc42:style begin
…
# arc42:style end
direction: right
shop: "Shop\nsells goods to customers" {
  class: boundary
  direction: right
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
  if-disputes: "Disputes" { shape: port }
  ordering: "Ordering\ntakes and tracks orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
  if-storefront -> ordering: { class: flow }
  ordering -> payment: "requests payment via Order payment (REST)" { class: flow }
  payment -> if-card-payment: { class: key }
  if-disputes -> payment: { class: flow }
}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** Payment is separate because only it handles payment data, which keeps the audit scope of [Secure payment data](01-introduction-and-goals.md#qg-04) to one team.

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-order-payment"></a>Order payment | [ordering](#bb-ordering) | [payment](#bb-payment) | order id and amount; paid amount and result |

<a id="bb-ordering"></a>
### Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |
| Interfaces | [Storefront](03-context-and-scope.md#if-storefront), [Order payment](#if-order-payment) |
| Code | `services/ordering/` |
| Why refined | Order state changes come from three sources (customer, provider webhook, warehouse), and their races are where most defects were found. |

<a id="bb-payment"></a>
### Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |
| Interfaces | [Card payment](03-context-and-scope.md#if-card-payment), [Disputes](03-context-and-scope.md#if-disputes), [Order payment](#if-order-payment) |
| Code | `services/payment/` |
````

AsciiDoc (plain: include the style file by its relative path; Antora: `include::partial$<style partial>[]`). Each block entry carries its presentation roles, and the interfaces table `arc42-table arc42-interface` on its attribute line; rows and cells carry none:

```asciidoc
[[section-building-block-view]]
== Building Block View

[d2,level-1-shop]
----
include::diagram-style.d2[]
direction: right
shop: "Shop\nsells goods to customers" {
  class: boundary
  direction: right
  if-card-payment: "Card payment" { shape: port }
  …
  payment -> if-card-payment: { class: key }
}
----

Notation: xref:introduction-and-goals.adoc#section-documentation-conventions[Documentation Conventions]

*Why this split.* Payment is separate because only it handles payment data, which keeps the audit scope of xref:introduction-and-goals.adoc#qg-04[Secure payment data] to one team.

[.arc42-table.arc42-interface,cols="2,1,1,3", options="header"]
|===
| Interface | Started by | With | Data
| [[if-order-payment,Order payment]]Order payment | <<bb-ordering,ordering>> | <<bb-payment,payment>> | order id and amount; paid amount and result
|===

[#bb-ordering.arc42-entry.arc42-block]
=== Ordering

[horizontal.arc42-fields]
Responsibility:: Takes orders, tracks their state and confirms them to the customer.
Interfaces:: xref:context-and-scope.adoc#if-storefront[Storefront], <<if-order-payment,Order payment>>

[#bb-payment.arc42-entry.arc42-block]
=== Payment

[horizontal.arc42-fields]
Responsibility:: Takes card payments for orders and reports each result to Ordering.
Interfaces:: xref:context-and-scope.adoc#if-card-payment[Card payment], xref:context-and-scope.adoc#if-disputes[Disputes], <<if-order-payment,Order payment>>
Code:: `services/payment/`
```

## 2. Structure round questions

Settled in the round: the whitebox diagram of the scope, its blocks, the blocks behind each port, and its *Why this split*. The scope is level 1, or the block the architect zooms into.

1. **Transcribe** (SKILL.md step 2.1). Use the keys chapter 3 and the other View chapters already hold. Read back every edge; an edge without an arrowhead or label is a question with a proposed direction and label from the architect's words. For a second line between the same two, ask whether it starts something of its own or answers the other one; an answer gets no edge. A partner the architect drew becomes the port of its interface once item 2 settled the block behind it.
2. **The whole:**
   1. **Why this split?** Propose the reason from the architect's words, 1.2, chapter 2 or chapter 9 (a goal, a constraint, a team boundary, a rate of change). A generic reason is challenged once (SKILL.md step 3).
   2. **The block, or the blocks, behind each port**, one item per interface of chapter 3, proposed from the blocks' jobs: "Card payment: I propose Payment handles it." An interface no block handles yet is an Open point under the whitebox.
   3. What is missing? A responsibility of 1.1 that no block owns.
   4. Is any box really a partner (it belongs to chapter 3), or an inner part of another block (it belongs to that block's whitebox)?
3. **Brownfield differences** (from the sweep's module folders, imports and dependency rules): each difference with its evidence and the question which state is intended. A folder no block covers, a block with no code, an import the diagram does not show:

   > `src/search/` (412 lines, imported by `src/server.ts`) belongs to no block of your structure. Is search part of Ordering, its own block, or about to go?

   Never add a block from the code, never drop one because the code lacks it.
4. **Write the structure** (SKILL.md step 2.5, its one Write review): the whitebox diagram with its ports, its Notation line, the *Why this split* paragraph, and one block entry per block: heading and `bb-<key>` anchor, no fields yet. Keep every anchor already there; on a heading that gets its `bb-` anchor, an existing id becomes an alias as "An alias on a heading" in `skill-behaviour.md` says. A block the architect knows exists but cannot place is an Open point under the whitebox, without an anchor.

## 3. The Entry and its Refinement order

One Building block is one Entry. Its stages, one per message, after the structure is written:

1. **Responsibility**: one or two sentences, true for this block and false for every other (the swap test). Propose from the shape's job line and the architect's words. Question: "What is <block> for?"
2. **Interfaces**: the interfaces the block provides or uses. Propose every port it has an edge to, and the named interfaces to other blocks. A named interface between two level-1 blocks exists only where the architect names one or the evidence shows one (an API, a queue or topic, a file drop); a plain in-process call is none, so propose none for it. When the stage finds one, settle in it the name (its purpose, as in chapter 3), who starts it (the architect's answer, never read off an arrow) and its Data in both directions; the same write adds its row to the *Interfaces* table and its name to the edge from the starter: after `via`, or as a port on each of the two that has its own Subsystem documentation. A block with no interface: leave the field out and say so. Question: "Which interfaces does <block> provide or use?"
3. **Code**: only when the repository holds code. Propose the folder the sweep matched, as an assumption with its evidence: "`services/ordering/` (imported by `services/api/routes.ts`). Is this Ordering's code?" The field holds one path, because the check reads one. Never copy a folder list; a block spread over many folders gets the folder that holds most of it, and the question whether that is intended. A further folder the architect assigns to the block stays in the CR-VIEW-11 list (info): say so once, and leave it. Question: "Where does the code of <block> live?"
4. **Refine?**: is the block worth a whitebox of its own? Propose no, unless the architect named inner parts, the block carries a ranked goal's risk, or its code is several times larger than its siblings'. Yes needs *Why refined* (the fact behind it) and starts the Structure round for that block (zoom in, SKILL.md "Changing a written structure"). Refining every block to the same depth is an anti-pattern. Question: "Is <block> worth a whitebox of its own?"

**Generic answers.** "Handles the business logic", "contains the services" or "manages data" fit any block: challenge once (SKILL.md step 3): "That sentence would fit any block of any shop. What does Ordering decide that no other block does? I propose: 'Takes orders, tracks their state and confirms them to the customer.'"

**Done when** every block of the scope has its Responsibility written (text or an Open point), its Interfaces linked or left out on purpose, its Code set where code exists, its Refine? answered (a refined block holds *Why refined* and its whitebox, or an Open point); and the check shows on chapter 5 no CR-VIEW-03, CR-VIEW-07 to CR-VIEW-09 and no CR-VIEW-12 to CR-VIEW-16. In brownfield, once a *Code* field is written, the check also ran with `--code` and every folder CR-VIEW-11 lists was put to the architect as a brownfield difference.
