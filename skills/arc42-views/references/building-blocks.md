# Chapter 5 Building Block View

The static structure inside the system: a **whitebox** (the system's, then one per refined block) with its diagram, why it is cut this way, and one entry per **Building block** in it. Load this file when chapter 5 is touched, and when a zoom in from the context lands here.

## 1. The form

Under the chapter heading (`label:chapter.5`, anchor `section-building-block-view`) stands the level-1 whitebox. In a Subsystem documentation, the up-link line comes first (`label:building-block.level-1-entry`, a colon, a link to the subsystem's level-1 entry in the System documentation); the subsystem's own whitebox follows, numbered locally from level 1.

**A whitebox** holds, in this order:

1. its D2 diagram and the Notation line under it;
2. one paragraph led by `label:building-block.why-split` in bold: why the parts are cut this way, with the fact that forced the cut (a quality goal, a constraint, a team, a rate of change). Never "separation of concerns";
3. at level 1 only: the *Interfaces* table, when two blocks exchange something (see below);
4. one entry per block of the diagram.

**The whitebox diagram** (diagram id `level-1-<subject key>` for level 1, `whitebox-<block key>` for a refined block; the first D2 diagram of chapter 5 is the level-1 diagram):

- the scope as one container with class `boundary`, key = the key it has in the view above (the subject key of chapter 3 at level 1, the block key for a refined block), labelled with its name;
- one shape per block inside it, key = the block's key, class `block`, labelled `"Name\nwhat it does"`;
- the partners of chapter 3 a block exchanges something with, outside the container, with their chapter 3 key, label and class, copied as they are (a bare name stays a bare name; fixing it is a chapter 3 change);
- one edge per direction, from block to block or between a block and a partner, never ending on the container. Every partner edge here has the same direction as its edge in the context diagram, and every context edge to a partner this diagram shows has an edge here (CR-VIEW-03). At most one edge with class `key`, every other edge `flow`;
- nothing from another level: no class, no table, no inner part of a block that has its own whitebox. A level-1 block of a System documentation that has a Subsystem documentation may carry `link:` to it, repeated as a text link (its *Subsystem documentation* field).

**A block entry** is a heading one level below the whitebox's heading, with the anchor `bb-<key>`, then the field list. Fields are Labels:

| Field | Label | Holds |
|---|---|---|
| *Responsibility* | `building-block.responsibility` | what the block is for, in one or two sentences: what it decides or owns that no other block does; never a list of its classes, never its name restated |
| *Interfaces* | `building-block.interfaces` | links to the `if-` rows (chapter 5 *Interfaces* table, or chapter 3) and `cp-` rows the block provides or uses |
| *Code* | `building-block.code` | its code location, a path relative to the repository root, in backticks; only when the repository holds code |
| *Why refined* | `building-block.why-refined` | only for a refined block: why it is worth a deeper level, with the fact behind it |
| *Subsystem documentation* | `building-block.subsystem-documentation` | the down-link, written by `arc42-setup`; keep it |

A field without its stage settled is left out; a stage the architect cannot answer is an Open point in its field (`| Code | <!-- arc42:todo --> Open point: where the audit code will live is not decided |`; in AsciiDoc `// arc42:todo` on the line above the field).

**A refined block** carries *Why refined*; its whitebox follows its entry, its blocks use the same entry form one heading level deeper.

**The level-1 *Interfaces* table** is the home of the interfaces between level-1 blocks (in a System documentation: between subsystems). One row per interface:

| Column | Label | Holds |
|---|---|---|
| Interface | `interfaces.interface` | the anchor `if-<key>` and the interface's name |
| From | `interfaces.from` | the sending block's key, linked to its `bb-` entry |
| To | `interfaces.to` | the receiving block's key, linked to its `bb-` entry |
| Data | `interfaces.data` | what crosses it, specific enough to be false for another interface |

An interface to a partner already has its home in chapter 3: its row links the chapter 3 `if-` anchor in Interface and Data instead of a new anchor and a copy.

Markdown:

````markdown
<a id="section-building-block-view"></a>
## Building Block View

```d2
# arc42:style begin
…
# arc42:style end
shop: "Shop" { class: boundary
  ordering: "Ordering\ntakes and tracks orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
shop.ordering -> shop.payment: "requests payment via Payment request (REST)" { class: key }
shop.payment -> shop.ordering: "reports payment results via Payment result (queue)" { class: flow }
shop.payment -> payment-provider: "requests card payment via Card payment (REST)" { class: flow }
payment-provider -> shop.payment: "reports payment results (webhook)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** Payment is separate because only it handles payment data, which keeps the audit scope of [Secure payment data](01-introduction-and-goals.md#qg-04) to one team.

| Interface | From | To | Data |
|---|---|---|---|
| <a id="if-payment-result"></a>Payment result | [payment](#bb-payment) | [ordering](#bb-ordering) | order id, paid amount, result |

<a id="bb-ordering"></a>
### Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |
| Interfaces | [Payment result](#if-payment-result) |
| Code | `services/ordering/` |
| Why refined | Order state changes come from three sources (customer, provider webhook, warehouse), and their races are where most defects were found. |

<a id="bb-payment"></a>
### Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |
| Interfaces | [Card payment](03-context-and-scope.md#if-card-payment), [Payment result](#if-payment-result) |
| Code | `services/payment/` |
````

AsciiDoc (plain: include the style file by its relative path; Antora: `include::partial$<style partial>[]`). Each block entry carries its presentation roles, and the interfaces table `arc42-table arc42-interface` on its attribute line; rows and cells carry none:

```asciidoc
[[section-building-block-view]]
== Building Block View

[d2,level-1-shop]
----
include::diagram-style.d2[]
shop: "Shop" { class: boundary
  ordering: "Ordering\ntakes and tracks orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
}
…
----

Notation: xref:introduction-and-goals.adoc#section-documentation-conventions[Documentation Conventions]

*Why this split.* Payment is separate because only it handles payment data, which keeps the audit scope of xref:introduction-and-goals.adoc#qg-04[Secure payment data] to one team.

[.arc42-table.arc42-interface,cols="2,1,1,3", options="header"]
|===
| Interface | From | To | Data
| [[if-payment-result,Payment result]]Payment result | <<bb-payment,payment>> | <<bb-ordering,ordering>> | order id, paid amount, result
|===

[#bb-payment.arc42-entry.arc42-block]
=== Payment

[horizontal.arc42-fields]
Responsibility:: Takes card payments for orders and reports each result to Ordering.
Interfaces:: xref:context-and-scope.adoc#if-card-payment[Card payment], <<if-payment-result,Payment result>>
Code:: `services/payment/`
```

## 2. Structure round questions

Settled in the round: the whitebox diagram of the scope, its blocks, and its *Why this split*. The scope is level 1, or the block the architect zooms into.

1. **Transcribe** (SKILL.md step 2.1). Use the keys chapter 3 and the other View chapters already hold. Read back every edge; an edge without an arrowhead or label is a question with a proposed direction and label from the architect's words.
2. **The whole:**
   1. **Why this split?** Propose the reason from the architect's words, 1.2, chapter 2 or chapter 9 (a goal, a constraint, a team boundary, a rate of change). A generic reason is challenged once (SKILL.md step 3).
   2. What is missing? A partner edge of chapter 3 that no block carries yet (which block talks to the payment provider?), a responsibility of 1.1 that no block owns.
   3. Is any box really a partner (it belongs to chapter 3), or an inner part of another block (it belongs to that block's whitebox)?
3. **Brownfield differences** (from the sweep's module folders, imports and dependency rules): each difference with its evidence and the question which state is intended. A folder no block covers, a block with no code, an import the diagram does not show:

   > `src/search/` (412 lines, imported by `src/server.ts`) belongs to no block of your structure. Is search part of Ordering, its own block, or about to go?

   Never add a block from the code, never drop one because the code lacks it.
4. **Write the structure** (SKILL.md step 2.5, its one Write review): the whitebox diagram, its Notation line, the *Why this split* paragraph, and one block entry per block: heading and `bb-<key>` anchor, no fields yet. Keep every anchor already there; on a heading that gets its `bb-` anchor, an existing id becomes an alias as "An alias on a heading" in `skill-behaviour.md` says. A block the architect knows exists but cannot place is an Open point under the whitebox, without an anchor.

## 3. The Entry and its Refinement order

One Building block is one Entry. Its stages, one per message, after the structure is written:

1. **Responsibility**: one or two sentences, true for this block and false for every other (the swap test). Propose from the shape's job line and the architect's words. Question: "What is <block> for?"
2. **Interfaces**: the `cp-` and `if-` rows the block provides or uses, from its edges. An interface exists only where the architect names one or the evidence shows one (an API, a queue or topic, a file drop); a plain in-process call between blocks is none, so propose none for it. A named interface between two level-1 blocks gets a row in the *Interfaces* table in the same write, with its Data asked as part of this stage; an interface to a partner links the chapter 3 row. A block with no interface: leave the field out and say so. Question: "Which interfaces does <block> provide or use?"
3. **Code**: only when the repository holds code. Propose the folder the sweep matched, as an assumption with its evidence: "`services/ordering/` (imported by `services/api/routes.ts`). Is this Ordering's code?" The field holds one path, because the check reads one. Never copy a folder list; a block spread over many folders gets the folder that holds most of it, and the question whether that is intended. A further folder the architect assigns to the block stays in the CR-VIEW-11 list (info): say so once, and leave it. Question: "Where does the code of <block> live?"
4. **Refine?**: is the block worth a whitebox of its own? Propose no, unless the architect named inner parts, the block carries a ranked goal's risk, or its code is several times larger than its siblings'. Yes needs *Why refined* (the fact behind it) and starts the Structure round for that block (zoom in, SKILL.md "Changing a written structure"). Refining every block to the same depth is an anti-pattern. Question: "Is <block> worth a whitebox of its own?"

**Generic answers.** "Handles the business logic", "contains the services" or "manages data" fit any block: challenge once (SKILL.md step 3): "That sentence would fit any block of any shop. What does Ordering decide that no other block does? I propose: 'Takes orders, tracks their state and confirms them to the customer.'"

**Done when** every block of the scope has its Responsibility written (text or an Open point), its Interfaces linked or left out on purpose, its Code set where code exists, its Refine? answered (a refined block holds *Why refined* and its whitebox, or an Open point); and the check shows on chapter 5 no CR-VIEW-03, CR-VIEW-08, CR-VIEW-09, CR-VIEW-12 or CR-VIEW-13. In brownfield, once a *Code* field is written, the check also ran with `--code` and every folder CR-VIEW-11 lists was put to the architect as a brownfield difference.
