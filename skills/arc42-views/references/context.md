# Chapter 3 Context and Scope

The context: the system (the **subject**) and every **Communication partner** it exchanges something with, people and systems, with what crosses the boundary in each direction. Load this file when chapter 3 is touched.

## 1. The form

Under the chapter heading (`label:chapter.3`, anchor `section-context-and-scope`) stand, in this order: the context diagram, its Notation line (none while 1.4 is recorded `absent`, SKILL.md "Diagrams"), and one partner table with one row per partner. Nothing else is required; a sentence is written only when it carries a fact the diagram and the table do not.

**The context diagram** (diagram id `context-<subject key>`, the first D2 diagram of chapter 3 above its 3.2 sub-heading):

- one shape with class `subject`: the unit's system (in a Subsystem documentation, the subsystem), labelled `"Name\nwhat it does for its users"`;
- one shape per partner, key = the partner's key, class `actor` for a person or role, `external` for a system;
- one edge per direction that something crosses: partner → subject is Input, subject → partner is Output. Never `--` or `<->`: two directions are two edges. The label is a verb phrase in its direction, with the technology in parentheses when the architect named it; once the Interface stage named an interface, every edge that crosses it names it too: `"requests card payment via Card payment (REST)"`.
- at most one edge with class `key`: the exchange the system exists for (from 1.1, or the edge a ranked goal of 1.2 is about); every other edge has class `flow`;
- no inner parts of the subject (they belong to chapter 5) and no inner parts of a partner.

**The partner table** (columns are Labels; the first three are strict, Interface is optional):

| Column | Label | Holds |
|---|---|---|
| Partner | `context.partner` | the anchor `cp-<key>` and the partner's name; a later anchor in the cell is an alias |
| Input | `context.input` | what the system receives from the partner |
| Output | `context.output` | what the system sends to the partner |
| Interface | `context.interface` | the anchor `if-<key>` and the interface's name, once the Interface stage named one |

Every row's key is a shape of the context diagram, and every partner shape has a row (CR-VIEW-12). A non-empty Input needs an edge partner → subject, a non-empty Output an edge subject → partner, and an edge needs its cell (CR-VIEW-07). The data crossing an interface is written only at its home: the row whose Interface cell holds its anchor. Risks of an interface go to `arc42-risks`, never into the table.

Markdown:

````markdown
<a id="section-context-and-scope"></a>
## Context and Scope

Context of the shop:

```d2
# arc42:style begin
…
# arc42:style end
shop: "Shop\nsells goods to customers" { class: subject }
customer: "Customer\nbuys goods online" { class: actor }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop: "places orders (HTTPS)" { class: flow }
shop -> customer: "sends order status (email)" { class: flow }
shop -> payment-provider: "requests card payment via Card payment (REST)" { class: key }
payment-provider -> shop: "reports payment results (webhook)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Input | Output | Interface |
|---|---|---|---|
| <a id="cp-customer"></a>Customer | orders, cancellations | order status, receipts | |
| <a id="cp-payment-provider"></a>Payment provider | payment results | card payment requests | <a id="if-card-payment"></a>Card payment |
````

AsciiDoc (plain: include the style file by its relative path; Antora: `include::partial$<style partial>[]`). The table carries the presentation roles `arc42-table arc42-partner` on its attribute line; rows and cells carry none:

```asciidoc
[[section-context-and-scope]]
== Context and Scope

.Context of the shop
[d2,context-shop]
----
include::diagram-style.d2[]
shop: "Shop\nsells goods to customers" { class: subject }
…
----

Notation: xref:introduction-and-goals.adoc#section-documentation-conventions[Documentation Conventions]

[.arc42-table.arc42-partner,cols="2,3,3,2", options="header"]
|===
| Partner | Input | Output | Interface
| [[cp-customer,Customer]]Customer | orders, cancellations | order status, receipts |
| [[cp-payment-provider,Payment provider]]Payment provider | payment results | card payment requests | [[if-card-payment,Card payment]]Card payment
|===
```

An empty cell stays empty while its stage has not come. A stage the architect cannot answer is an Open point in its cell: `| <!-- arc42:todo --> Open point: what the warehouse sends back is not decided |` in Markdown; in AsciiDoc `// arc42:todo` on the line above the row.

**Subsystem documentation.** Chapter 3 shows only Shared elements: each partner row links the home row in the System documentation (link text = the home name) instead of defining a `cp-` anchor, and each shape uses the home's key and label. A partner the system does not know yet gets its own `cp-` anchor and goes into the hand-off (SKILL.md, Subsystems and Shared elements).

**3.2 Technical context** is optional. Write it only when the architect keeps it (Structure round item 2.5); a "no" writes nothing for 3.2: a sub-heading `label:context.technical-context`, then a table `label:context.partner` | `label:context.channel` whose Partner cells link the `cp-` anchors above (no new anchors). A 3.2 heading already in the page that the architect no longer needs is marked Not applicable, with an anchored reason. The Interface column is written from the first row on; its cells stay empty until the Interface stage.

**The technical context diagram** (optional; diagram id `context-technical-<subject key>`): under the 3.2 sub-heading, above its table, with its Notation line. Draw it only when the architect brings one (a network sketch, a deployment photo) or asks for one, and transcribe it like any intake (SKILL.md step 2.1). It reuses the chapter's keys: the subject and every partner carry the key, label and class they have in the context diagram, and a channel labels an edge as its technology in parentheses where the architect gives one (`"sends picking lists (SFTP)"`). Every `Partner | Channel` row's key is a shape in it, and every partner shape in it has a 3.2 row (CR-VIEW-12). It never replaces the context diagram, which stays the first diagram above 3.2.

````markdown
## Technical Context

```d2
# arc42:style begin
…
# arc42:style end
shop: "Shop\nsells goods to customers" { class: subject }
customer: "Customer\nbuys goods online" { class: actor }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop: "places orders (HTTPS)" { class: flow }
shop -> payment-provider: "requests card payment via Card payment (REST over VPN)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Channel |
|---|---|
| [Customer](#cp-customer) | HTTPS over the internet |
| [Payment provider](#cp-payment-provider) | REST over a site-to-site VPN |
````

In AsciiDoc the Partner cells link with `<<cp-customer,Customer>>`, and the diagram is a `[d2,context-technical-shop]` block as in the context diagram above.

## 2. Structure round questions

Settled in the round: the subject, the partners, the edges and their directions.

1. **Transcribe** (SKILL.md step 2.1). Name the subject first; it is the system of 1.1. Read back every edge; an edge without an arrowhead or label is a question with a proposed direction and label from the architect's words.
2. **What is missing?** Ask each, with a proposal from the sources named, "none" being a fine proposal:
   1. Who uses the system? The roles of 1.3 and the users named in 1.1 that the sketch does not show.
   2. Which systems send it data, or receive data from it (payment, shipping, identity, e-mail, partner APIs named in chapter 2)?
   3. Who operates or monitors it from outside (an operations team, a monitoring or alerting service)?
   4. Is any partner really part of the system? Then it leaves the context and belongs in chapter 5.
   5. Does the unit keep 3.2 Technical context (protocols and networks per partner)? Propose no, unless 3.2 already exists or chapter 2 or the architect names protocols. The answer decides whether the Channel stage is asked. A technical context diagram is not proposed here: it is drawn only when the architect brings a sketch of the channels or asks for one (section 1).
3. **Brownfield differences** (from the sweep): an interface specification, client library or config that names a partner the sketch lacks, each with its file: "`config/payment.yml` names Stripe. Is the payment provider a partner?"
4. **Write the structure** (SKILL.md step 2.5, its one Write review): the context diagram, its Notation line, and one table row per partner with its anchor `cp-<key>` and name, Input and Output still empty. A partner the architect knows exists but cannot name is a row whose Partner cell is an Open point, without an anchor.

Example, after transcribing a whiteboard photo and "Customers order through the shop; payments go to the card provider":

> **Context diagram transcribed from your sketch, not staged yet**
> Context and Scope › new — [docs/03-context-and-scope.md:3](/work/shop/docs/03-context-and-scope.md#L3)
> Read-back: 3 shapes, 3 edges, 0 containers.
>
> 1. Payment provider — Shop: (no label, no arrowhead). Which way does it go, and what crosses it? I propose: Payment provider → Shop, "payment results".
> 2. Customer → Shop: "orders"
> 3. Shop → Payment provider: "card payment requests"
>
> [preview](/work/shop/.arc42/sketch/docs/03-context-and-scope.md/context-shop.after.png)
>
> **Yes**, or correct a number.

The next message, "What is missing?", asks item 2's questions; the answers change the same unstaged page.

## 3. The Entry and its Refinement order

One Communication partner is one Entry. Its stages, one per message, after the structure is written:

1. **Input**: what the system receives from the partner, specific enough to be false for another partner (kinds of messages, their content, how often). Propose from the confirmed edge label and the architect's words. Without an edge partner → subject, propose "nothing", or a new edge (a structure change: ask, then add the edge with the cell). Question: "What does <partner> send to the system?"
2. **Output**: what the system sends to the partner, the same way. Question: "What does the system send to <partner>?"
3. **Interface**: the interface's name and key, only where one exists (an API, a file drop, a message topic). Write `if-<key>` in the Interface cell and name it in the edge label. No interface: the cell stays empty; propose that. Question: "Which interface does the system share with <partner>?"
4. **Channel**: protocol and network, only when the unit keeps 3.2 (Structure round item 2.5). Written in the partner's 3.2 row; when 3.2 holds a technical context diagram, the same write puts the protocol in parentheses on the partner's edges there. Question: "Over which protocol and network does <partner> connect?"

**Generic answers.** An Input or Output such as "data", "requests" or "information" says nothing: challenge it once (SKILL.md step 3): "'Data' fits any partner. What does the warehouse send back? I propose: shipping confirmations with the parcel number, one per order."

**Done when** every partner of the scope has its Input and Output written (text or an Open point), its Interface named or left empty on purpose, its Channel set where 3.2 is kept, and the check shows no CR-VIEW-07 and no CR-VIEW-12 on chapter 3.
