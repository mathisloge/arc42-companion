# Chapter 3 Context and Scope

The context: the system (the **subject**), every **Communication partner** it exchanges something with, people and systems, and each **interface** between them, with who starts it and what crosses it. Load this file when chapter 3 is touched.

## 1. The form

Under the chapter heading (`label:chapter.3`, anchor `section-context-and-scope`) stand, in this order: the context diagram, its Notation line (none while 1.4 is recorded `absent`, SKILL.md "Diagrams"), and one interface table with one row per interface. Nothing else is required; a sentence is written only when it carries a fact the diagram and the table do not.

**One interface** is one purpose or contract with one partner, and carries traffic both ways.

- It is named after its purpose: "Card payment", never after its data ("Payment result") or its direction ("Export").
- A reply or a callback belongs to the interface of the call it answers, also when the partner opens the connection for it. When each side starts something for its own purpose, those are two interfaces.
- Every external system has at least one named interface. A person has one too ("Storefront", "Admin console") as soon as any partner of the system has one.
- Several partners at one interface, such as a public API, get one row and one interface each, named after what that partner uses it for; a role that covers them ("API client") is one partner.

**The interface table** (columns are Labels, all strict, in this order):

| Column | Label | Holds |
|---|---|---|
| Partner | `context.partner` | in the partner's first row, the anchor `cp-<key>` and the name (a later anchor in the cell is an alias); in each further row, a link to that anchor with the same name |
| Interface | `context.interface` | the anchor `if-<key>` and the interface's name; `—` only when no partner of the system has a named interface |
| Started by | `context.started-by` | who starts the interaction: the partner's name as in this row, or the system's name (the first line of the subject's label) |
| Input | `context.input` | what the system receives over this interface, replies and callbacks included; `—` for nothing |
| Output | `context.output` | what the system sends over this interface, replies and callbacks included; `—` for nothing |

The rows of one partner stand together. When a partner's first row goes, its `cp-` anchor moves to the row that is now the first. The data crossing an interface is written only here, its home. Risks of an interface go to `arc42-risks`, never into the table.

**The context diagram** (diagram id `context-<subject key>`, the first D2 diagram of chapter 3 above its 3.2 sub-heading) follows "Ports" in `d2-practice.md` section 3:

- one shape with class `subject`: the unit's system (in a Subsystem documentation, the subsystem), labelled `"Name\nwhat it does for its users"`;
- one shape per partner, key = the partner's key, class `actor` for a person or role, `external` for a system;
- one port on the subject per named interface, with exactly one edge, drawn from the side Started by names. Input and Output never decide an arrow. A row without a named interface is an edge between the partner and the subject itself;
- each label is a verb phrase in the edge's direction, with the technology in parentheses when the architect named it;
- at most one edge with class `key`: the exchange the system exists for (from 1.1, or the edge a ranked goal of 1.2 is about); every other edge has class `flow`;
- no inner parts of the subject (they belong to chapter 5) and no inner parts of a partner.

The check compares the two: every partner of the table is a shape and every partner shape has a row (CR-VIEW-12), port, name and arrow agree with the row (CR-VIEW-07), and every row is complete (CR-VIEW-14).

Markdown:

````markdown
<a id="section-context-and-scope"></a>
## Context and Scope

Context of the shop:

```d2
# arc42:style begin
…
# arc42:style end
customer: "Customer\nbuys goods" { class: actor }
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
  if-disputes: "Disputes" { shape: port }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop.if-storefront: "places and cancels orders (HTTPS)" { class: flow }
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
payment-provider -> shop.if-disputes: "reports a chargeback (REST)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders, cancellations | order status, receipts |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Shop | payment results | card payment requests |
| [Payment provider](#cp-payment-provider) | <a id="if-disputes"></a>Disputes | Payment provider | chargeback notices | proof of delivery |
````

AsciiDoc (plain: include the style file by its relative path; Antora: `include::partial$<style partial>[]`). The table carries the presentation roles `arc42-table arc42-partner` on its attribute line; rows and cells carry none:

```asciidoc
[[section-context-and-scope]]
== Context and Scope

.Context of the shop
[d2,context-shop]
----
include::diagram-style.d2[]
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" { shape: port }
  …
}
…
----

Notation: xref:introduction-and-goals.adoc#section-documentation-conventions[Documentation Conventions]

[.arc42-table.arc42-partner,cols="2,2,2,3,3", options="header"]
|===
| Partner | Interface | Started by | Input | Output
| [[cp-customer,Customer]]Customer | [[if-storefront,Storefront]]Storefront | Customer | orders, cancellations | order status, receipts
| [[cp-payment-provider,Payment provider]]Payment provider | [[if-card-payment,Card payment]]Card payment | Shop | payment results | card payment requests
| <<cp-payment-provider,Payment provider>> | [[if-disputes,Disputes]]Disputes | Payment provider | chargeback notices | proof of delivery
|===
```

An empty cell stays empty while its stage has not come, and says nothing about what crosses, in a former table either; an answered "nothing" is `—`, and never in both Input and Output. What the architect cannot answer is an Open point in its cell, an interface without a name included, which then has no anchor and no port: `| <!-- arc42:todo --> Open point: what the interface with the warehouse is called |` in Markdown; in AsciiDoc `// arc42:todo` on the line above the row.

**Subsystem documentation.** Chapter 3 shows only Shared elements (SKILL.md, "Subsystems and Shared elements"). A Partner cell links the partner's home row, or a sibling subsystem's level-1 entry (`bb-<key>`); an Interface cell links the interface's home; each link text is the home name, and the diagram uses the home's keys and names. Started by names the partner or this subsystem and agrees with the home. Input and Output stay empty, because the link opens the row that holds the data; these rows have no Input and Output stages:

```
| [Payment provider](../system/03-context-and-scope.md#cp-payment-provider) | [Card payment](../system/03-context-and-scope.md#if-card-payment) | Payment | | |
```

A partner or interface the system does not know yet gets its own anchor and a complete row, and goes into the hand-off.

**3.2 Technical context** is optional. Write it only when the architect keeps it (Structure round, 3.2); a "no" writes nothing for 3.2. It is a sub-heading `label:context.technical-context`, then a table `label:context.interface` | `label:context.channel` with one row per interface, whose Interface cells link the `if-` anchors above and add none; a partner without a named interface is linked by its `cp-` anchor instead. A 3.2 heading already in the page that the architect no longer needs is marked Not applicable, with an anchored reason.

**The technical context diagram** (optional; diagram id `context-technical-<subject key>`): under the 3.2 sub-heading, above its table, with its Notation line. Draw it only when the architect brings one (a network sketch, a deployment photo) or asks for one, and transcribe it like any intake (SKILL.md step 2.1). Subject, ports and partners carry the key, label and class they have in the context diagram, each port has the same one edge, and a channel stands in the edge label as its technology in parentheses where the architect gives one. The partner of every 3.2 row is a shape in it, and every partner shape in it has a 3.2 row (CR-VIEW-12). It never replaces the context diagram, which stays the first diagram above 3.2.

````markdown
### Technical Context

```d2
# arc42:style begin
…
# arc42:style end
customer: "Customer\nbuys goods" { class: actor }
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
  if-disputes: "Disputes" { shape: port }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop.if-storefront: "places and cancels orders (HTTPS)" { class: flow }
shop.if-card-payment -> payment-provider: "requests card payment (REST over VPN)" { class: key }
payment-provider -> shop.if-disputes: "reports a chargeback (REST over the internet)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Interface | Channel |
|---|---|
| [Storefront](#if-storefront) | HTTPS over the internet |
| [Card payment](#if-card-payment) | REST over a site-to-site VPN |
| [Disputes](#if-disputes) | REST over the internet |
````

In AsciiDoc the Interface cells link with `<<if-card-payment,Card payment>>`, and the diagram is a `[d2,context-technical-shop]` block as in the context diagram above.

## 2. Structure round questions

Settled in the round: the subject, the partners, and each partner's interfaces with their name and starter, one arrow per interface.

1. **Transcribe** (SKILL.md step 2.1). Name the subject first; it is the system of 1.1. Draw what the architect drew, without ports: the interfaces have no names yet. For a second line between the same two, ask whether that side starts something of its own there or answers the other line, and propose one; an answer or a callback gets no arrow and becomes an Input or Output of the same interface. Keep what it carries for that stage.
2. **What is missing?** Ask each, with a proposal from the sources named, "none" being a fine proposal:
   - Who uses the system? The roles of 1.3 and the users named in 1.1 that the sketch does not show.
   - Which systems send it data, or receive data from it (payment, shipping, identity, e-mail, partner APIs named in chapter 2)?
   - Who operates or monitors it from outside (an operations team, a monitoring or alerting service)?
   - Is any partner really part of the system? Then it leaves the context and belongs in chapter 5.
   - **3.2:** does the unit keep the Technical context (protocols and networks per interface)? Propose no, unless 3.2 already exists or chapter 2 or the architect names protocols. The answer decides whether the Channel stage is asked. A technical context diagram is not proposed here (section 1).
   - **The interfaces, one item per partner**, a partner added in this round included, with its job for the label: "Interface with Payment provider: I propose "Card payment", started by the Shop. Does the provider ever start something of its own?" The name says what the two need each other for. The starter makes the first move. Every item ends with that question about the other side; what it starts that is no answer or callback is a second interface.

   **The starter is the architect's answer**, never read off an arrow: an arrow drawn before may show where the data flows. Propose a starter for a reason in the architect's words or the text (who wants something, who acts first), and name an existing arrow only as evidence beside it. With nothing but the arrow, ask openly: "Who makes the first move, the shop or the warehouse?" A name that is data or a direction is challenged once ("'Payment result' is what comes back. What do the two need each other for? I propose: Card payment."). A name or starter the architect cannot give is an Open point in its cell; an arrow whose starter is open stays as the architect drew it.
3. **Brownfield differences** (from the sweep): an interface specification, client library or config that names a partner the sketch lacks, each with its file: "`config/payment.yml` names Stripe. Is the payment provider a partner?"
4. **Write the structure** (SKILL.md step 2.5, its one Write review): the context diagram with its ports, its Notation line, and one row per interface with Partner, Interface and Started by; Input and Output still empty. A partner the architect knows exists but cannot name is a row whose Partner cell is an Open point, without an anchor.

Example, after transcribing a whiteboard photo and "Customers order through the shop; payments go to the card provider":

> **Context diagram transcribed from your sketch, not staged yet**
> Context and Scope › new — [docs/03-context-and-scope.md:3](/work/shop/docs/03-context-and-scope.md#L3)
> Read-back: 3 shapes, 3 edges, 0 containers.
>
> 1. Payment provider — Shop: (no label, no arrowhead). Does the provider start something of its own here, or is this the answer to 3? I propose: the answer, so it gets no arrow and becomes an Input of the same interface.
> 2. Customer → Shop: "places orders"
> 3. Shop → Payment provider: "requests card payment"
>
> [preview](/work/shop/.arc42/sketch/docs/03-context-and-scope.md/context-shop.after.png)
>
> **Yes**, or correct a number.

The next message, "What is missing from the context?", asks item 2's questions; the answers change the same unstaged page:

> 5. Interface with Customer: I propose "Storefront", started by the Customer. Does the shop ever contact a customer on its own?
> 6. Interface with Payment provider: I propose "Card payment", started by the Shop. Does the provider ever start something of its own?

## 3. The Entry and its Refinement order

One interface is one Entry. Its name, partner and starter are settled in the Structure round. Its stages, one per message, after the structure is written:

1. **Input**: what the system receives over the interface, specific enough to be false for another one (kinds of messages, their content, how often). Propose from the read-back, the answers and callbacks settled in the round, and the architect's words; propose "nothing" when none of them names anything. Question: "What does <partner> send over <interface>, replies and callbacks included?"
2. **Output**: what the system sends over the interface, the same way. Question: "What does the system send over <interface>, replies and callbacks included?"
3. **Channel**: protocol and network, only when the unit keeps 3.2. Written in the interface's 3.2 row; when 3.2 holds a technical context diagram, the same write puts the protocol in parentheses on the interface's edge there. Question: "Over which protocol and network does <interface> run?"

A row without a named interface has the same stages; leave "over <interface>" out of the question. An answer that shows a new purpose or another starter is a structure change: a second interface is a new row, port and edge; a changed starter turns the arrow round and leaves Input and Output alone. Either one is written in every view of the unit that shows the interface; a subsystem that links it goes into the hand-off.

**Generic answers.** An Input or Output such as "data", "requests" or "information" says nothing: challenge it once (SKILL.md step 3): "'Data' fits any partner. What does the warehouse send back? I propose: shipping confirmations with the parcel number, one per order."

**Done when** every partner of the scope has a row, every external system's row a named interface or an Open point in its place, every interface its starter, Input and Output (text, `—` or an Open point; both empty where the Interface cell links its home) and, where 3.2 is kept, its Channel; and the check shows no CR-VIEW-07, CR-VIEW-12 or CR-VIEW-14 on chapter 3.
