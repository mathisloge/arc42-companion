# Design B: one table, one row per interface

Ticket: [#80](https://github.com/mathisloge/arc42-companion/issues/80). One of three independent designs, written on 2026-12-22 to be compared. **The chosen form is this one with the Partner column first; its rule numbers, its Labels for a subsystem row ("at home") and some check conditions were changed.** The decision is in [ADR 0023](../../adr/0023-shared-elements-have-one-home.md), the form in [documentation-structure.md](../../spec/documentation-structure.md#chapter-3-interface-strict). Nothing here is a rule.

The interface is the Entry of chapter 3. A partner is a column of it. Every fact about an
interface (who it is with, who starts, what crosses) stands in one row, next to a diagram
that draws the same interface as one port with one arrow.

## 1. The form

Under the chapter heading: the context diagram, its Notation line, then **one** table.

| Column | Label key | English Label | Strict | Holds |
|---|---|---|---|---|
| Interface | `context.interface` (exists) | Interface | yes | the anchor `if-<key>` and the name, after the purpose; later anchors are aliases |
| Partner | `context.partner` (exists) | Partner | yes | first row of the partner: the anchor `cp-<key>` and its name; further rows: a link to that anchor with the same name |
| Started by | `context.started-by` (**new**) | Started by | yes | exactly one of two names: the partner's (as in this row) or the subject's (first line of its label in the diagram) |
| Input | `context.input` (exists) | Input | yes | what the system receives over this interface, replies and callbacks included; `—` for nothing |
| Output | `context.output` (exists) | Output | yes | what the system sends over this interface, replies and callbacks included; `—` for nothing |

Rules of the form:

- **One row, one interface, one port, one arrow.** The number of rows with an `if-` anchor
  equals the number of ports on the subject.
- **Input and Output never say who starts.** They are data only, seen from our system. "Started
  by" alone sets the arrow. Today the arrows stand for Input and Output; that meaning ends.
- **`—` and empty differ.** `—` states "nothing crosses in this direction". Empty is a gap.
  At least one of the two cells holds data.
- **Rows of one partner stand together**, so the partner reads as a group without a merged
  cell. Markdown has none, and AsciiDoc's `.2+|` would make the two formats differ.
- **Where `cp-` lives.** In the Partner cell of the partner's first row. When that row is
  removed or moved, the anchor moves to the row that is now first. A `cp-` link therefore
  lands at the top of the partner's group. There is always exactly one definition.
- **"Started by" holds a name, not a literal `partner`/`system`.** A literal would survive a
  rename and need no diagram. But literals are not translated, and "system" is wrong in a
  subsystem and confusing beside a partner called "System's repository".
- **Not named yet.** The Interface cell holds an Open point and no anchor, and the diagram
  draws an edge to the subject without a port. No name is invented. In a system with no named
  interface at all, which means only people as partners, the Interface cell may hold `—`.
- **3.2 Technical context** changes its key column: `Interface | Channel` instead of
  `Partner | Channel`, the Interface cell linking the `if-` anchor. Two interfaces with one
  partner can have two channels. An unnamed interface has no 3.2 row.

**Entry kinds** (spec section 6): *Interface* becomes "a row of the context interface table
(3) or the level-1 interfaces table (5)". *Communication partner* is no longer a row of its
own; it is "a Partner cell of the context interface table". It keeps its prefix, its key,
its alias rules and its home. The Change summary groups by row, so it reports "Interface CI
changed", never "Partner GitHub changed". That is a real change to ADR 0027's grouping.

## 2. Web shop

It covers a person, a two-interface partner, a webhook callback, and one-way traffic.

### Markdown

```markdown
| Interface | Partner | Started by | Input | Output |
|---|---|---|---|---|
| <a id="if-storefront"></a>Storefront | <a id="cp-customer"></a>Customer | Customer | orders, cancellations | order status, receipts |
| <a id="if-card-payment"></a>Card payment | <a id="cp-payment-provider"></a>Payment provider | Shop | payment results (webhook callback) | card payment requests |
| <a id="if-disputes"></a>Disputes | [Payment provider](#cp-payment-provider) | Payment provider | chargeback notices | evidence of delivery |
| <a id="if-fulfilment"></a>Fulfilment | <a id="cp-warehouse"></a>Warehouse | Shop | — | picking lists |
```

Rendered:

| Interface | Partner | Started by | Input | Output |
|---|---|---|---|---|
| Storefront | Customer | Customer | orders, cancellations | order status, receipts |
| Card payment | Payment provider | Shop | payment results (webhook callback) | card payment requests |
| Disputes | Payment provider | Payment provider | chargeback notices | evidence of delivery |
| Fulfilment | Warehouse | Shop | — | picking lists |

The webhook is an HTTP call *from* the provider, yet the row says "Shop": the purpose, paying
by card, was started by the shop. "Disputes" also arrives as a call from the provider, but no
request of ours precedes it. The two rows side by side teach the callback rule.
"Disputes" and "Warehouse" are invented here to cover the cases.

### AsciiDoc

```asciidoc
[.arc42-table.arc42-interface,cols="2,2,2,3,3", options="header"]
|===
| Interface | Partner | Started by | Input | Output
| [[if-storefront,Storefront]]Storefront | [[cp-customer,Customer]]Customer | Customer | orders, cancellations | order status, receipts
| [[if-card-payment,Card payment]]Card payment | [[cp-payment-provider,Payment provider]]Payment provider | Shop | payment results (webhook callback) | card payment requests
| [[if-disputes,Disputes]]Disputes | <<cp-payment-provider>> | Payment provider | chargeback notices | evidence of delivery
| [[if-fulfilment,Fulfilment]]Fulfilment | [[cp-warehouse,Warehouse]]Warehouse | Shop | — | picking lists
|===
```

Each row stays on one source line, as today: the reader finds a row's anchors by its line.
The table role becomes `arc42-interface`, the role level 1 already uses; `arc42-partner`
goes away.

### D2 (D2 0.12, style block left out)

```d2
customer: "Customer\nbuys goods" {class: actor}
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
  if-disputes: "Disputes" {shape: port}
  if-fulfilment: "Fulfilment" {shape: port}
}
payment-provider: "Payment provider\nsettles card payments" {class: external}
warehouse: "Warehouse\nships orders" {class: external}
customer -> shop.if-storefront: "places and cancels orders (HTTPS)" {class: flow}
shop.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
payment-provider -> shop.if-disputes: "reports a chargeback (REST)" {class: flow}
shop.if-fulfilment -> warehouse: "sends picking lists (SFTP)" {class: flow}
```

## 3. This repository

The facts are those of `docs/architecture/03-context-and-scope.md`. **The
interface names, and who starts, are my proposals; the maintainer has to confirm them.**

### Markdown

```markdown
| Interface | Partner | Started by | Input | Output |
|---|---|---|---|---|
| <a id="if-chat"></a>Chat | <a id="cp-architect"></a>Architect | Architect | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists |
| <a id="if-plugin"></a>Plugin | <a id="cp-claude-code"></a>Claude Code | Claude Code | skill loading, tool calls, the language model's turns | the registered tool `review_write` |
| <a id="if-working-copy"></a>Working copy | <a id="cp-user-repository"></a>User's repository | arc42-companion | pages, Setup record, code, tracked files, git's index | unstaged pages, staged files, the ignored folder `.arc42/` |
| <a id="if-attachment"></a>Attachment | <a id="cp-system-repository"></a>System's repository | arc42-companion | pages and Setup record of the System documentation | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable |
| <a id="if-package"></a>Package | <a id="cp-npm"></a>npm registry | arc42-companion | the package `arc42-companion` at the pinned version | dev releases under the tag `dev`, final releases under `latest` |
| <a id="if-ci"></a>CI | <a id="cp-github"></a>GitHub | GitHub | pull request and push events | — |
| <a id="if-releases"></a>Releases | [GitHub](#cp-github) | arc42-companion | — | version commits, `v` tags, GitHub releases |
| <a id="if-editor-review"></a>Editor review | <a id="cp-vs-code"></a>VS Code | arc42-companion | — | the two sides of each changed file, new files, preview images |
| <a id="if-review-page"></a>Review page | <a id="cp-browser"></a>Browser | arc42-companion | — | one local HTML page per large write |
```

### AsciiDoc

```asciidoc
[.arc42-table.arc42-interface,cols="2,2,2,3,3", options="header"]
|===
| Interface | Partner | Started by | Input | Output
| [[if-chat,Chat]]Chat | [[cp-architect,Architect]]Architect | Architect | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists
| [[if-plugin,Plugin]]Plugin | [[cp-claude-code,Claude Code]]Claude Code | Claude Code | skill loading, tool calls, the language model's turns | the registered tool `review_write`
| [[if-working-copy,Working copy]]Working copy | [[cp-user-repository,User's repository]]User's repository | arc42-companion | pages, Setup record, code, tracked files, git's index | unstaged pages, staged files, the ignored folder `.arc42/`
| [[if-attachment,Attachment]]Attachment | [[cp-system-repository,System's repository]]System's repository | arc42-companion | pages and Setup record of the System documentation | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable
| [[if-package,Package]]Package | [[cp-npm,npm registry]]npm registry | arc42-companion | the package `arc42-companion` at the pinned version | dev releases under the tag `dev`, final releases under `latest`
| [[if-ci,CI]]CI | [[cp-github,GitHub]]GitHub | GitHub | pull request and push events | —
| [[if-releases,Releases]]Releases | <<cp-github>> | arc42-companion | — | version commits, `v` tags, GitHub releases
| [[if-editor-review,Editor review]]Editor review | [[cp-vs-code,VS Code]]VS Code | arc42-companion | — | the two sides of each changed file, new files, preview images
| [[if-review-page,Review page]]Review page | [[cp-browser,Browser]]Browser | arc42-companion | — | one local HTML page per large write
|===
```

### D2

```d2
architect: "Architect\ndocuments a system" {class: actor}
arc42-companion: "arc42-companion\nwrites arc42 chapters" {
  class: subject
  if-chat: "Chat" {shape: port}
  if-plugin: "Plugin" {shape: port}
  if-working-copy: "Working copy" {shape: port}
  if-attachment: "Attachment" {shape: port}
  if-package: "Package" {shape: port}
  if-ci: "CI" {shape: port}
  if-releases: "Releases" {shape: port}
  if-editor-review: "Editor review" {shape: port}
  if-review-page: "Review page" {shape: port}
}
claude-code: "Claude Code\nruns the plugin" {class: external}
user-repository: "User's repository\nholds the documentation and the code" {class: external}
system-repository: "System's repository\nholds the System documentation" {class: external}
npm: "npm registry\nserves the tool" {class: external}
github: "GitHub\nhosts the plugin and its CI" {class: external}
vs-code: "VS Code\nshows diffs and previews" {class: external}
browser: "Browser\nshows the Review page" {class: external}
architect -> arc42-companion.if-chat: "answers, corrects and decides" {class: key}
claude-code -> arc42-companion.if-plugin: "loads the skills and runs their tool calls" {class: flow}
arc42-companion.if-working-copy -> user-repository: "reads and writes pages, stages accepted changes" {class: flow}
arc42-companion.if-attachment -> system-repository: "reads the System documentation, adds the level-1 entry" {class: flow}
arc42-companion.if-package -> npm: "publishes and fetches the tool (npx)" {class: flow}
github -> arc42-companion.if-ci: "starts CI on pull requests and pushes" {class: flow}
arc42-companion.if-releases -> github: "pushes version commits, tags and releases" {class: flow}
arc42-companion.if-editor-review -> vs-code: "opens diff tabs and previews (code)" {class: flow}
arc42-companion.if-review-page -> browser: "opens the Review page of a large write" {class: flow}
```

### What the real case shows

- Fourteen arrows become nine. Three partners that seemed to start something (both
  repositories, npm) are passive; the new column makes that visible.
- CI has no Output here because the current page names none. The new `—` makes the reader ask
  whether CI reports a result back. Today's page hides that question.
- **The agreed "one edge per border port at level 1" does not fit four of these partners.**
  In today's level-1 diagram, Claude Code, the user's repository, the System's repository and
  npm each reach two blocks (npm: Skills fetch, CI and release publishes). Either they split
  into more interfaces, for which npm has a real case ("Tool download", "Publishing"), or
  level 1 allows several edges at a port. The table can hold either result. The spec has to
  decide it; section 5 implements the rule as agreed.

## 4. A Subsystem documentation

The same table and columns. A shared interface is a link to its home, a shared partner too.
Payment's chapter 3, in its own repository:

```markdown
| Interface | Partner | Started by | Input | Output |
|---|---|---|---|---|
| [Card payment](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#if-card-payment) | [Payment provider](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#cp-payment-provider) | Payment | at home | at home |
| [Order payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#if-order-payment) | [Ordering](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#bb-ordering) | Ordering | at home | at home |
```

Under Antora:

```asciidoc
| xref:system::context-and-scope.adoc#if-card-payment[Card payment] | xref:system::context-and-scope.adoc#cp-payment-provider[Payment provider] | Payment | at home | at home
```

```d2
payment: "Payment\ntakes card payments" {
  class: subject
  if-card-payment: "Card payment" {shape: port}
  if-order-payment: "Order payment" {shape: port}
}
ordering: "Ordering\ntakes and tracks orders" {class: block}
payment-provider: "Payment provider\nsettles card payments" {class: external}
payment.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
ordering -> payment.if-order-payment: "requests payment" {class: flow}
```

- **Input and Output** hold the fixed text `at home` (new Label `context.at-home`). The data is
  never restated (ADR 0023), and the link to it is the row's first cell.
- **Started by is written, not linked**, because the name differs: "Shop" at home, "Payment"
  here. It is a projection of the home's fact and can drift, so the check compares the *side*
  (CR-VIEW-01). Without it the scanning reader would have to leave the page to learn it.
- **A partner that only this subsystem knows** has full rows of its own with `cp-` and `if-`
  anchors, until the system adopts them (CR-VIEW-02, unchanged).
- **An interface to a sibling subsystem** has its home in the system's level-1 *Interfaces*
  table, `Interface | From | To | Data`, where From is "the block that sends". That says
  nothing about who starts. For question (2) to hold there too, From must mean "the block
  that starts" and Data must hold both directions. A change to chapter 5's form, small but
  required. (The spec's own example, "Payment result", is named after its data and would
  become "Order payment".)

**From other chapters.** Chapter 5's *Interfaces* field links `if-` anchors for ports, no longer
`cp-`. A chapter 3 interface needs no row in the level-1 table. Chapters 6 and 7 write
`via Card payment` on the edge and link `#if-card-payment` in prose where they need to.

## 5. Check conditions

Terms added to the VIEW section:

- **Interface row:** a row of chapter 3's interface table. **Interface key:** the key of the
  first `if-` anchor in its Interface cell, else of the first `if-` link; none when the row is
  unnamed. **Partner key:** the key of the first `cp-` anchor in its Partner cell, else of the
  first `cp-` or `bb-` link.
- **Starter:** *partner* when Started by equals the name in the row's Partner cell; *system* when
  it equals the first line of the subject's label; otherwise undecided. Names are compared as
  home names are (exactly, markup removed). If both names are the same, undecided.
- **Port:** a shape with `shape: port` directly inside the subject, or, at level 1, inside the
  `boundary` shape. A port is no block and no partner in any rule.
- **Outer edge** of a port: an edge between it and a shape outside the subject or boundary.
  **Inner edge:** one between it and a shape inside.

### CR-VIEW-07 Context ports agree with the interface table

warning · `arc42-views` · skipped while chapter 3 is Not yet written

When exactly one subject exists in the context diagram, `arc42-check` shall report CR-VIEW-07 as
warning, once per interface row for the first of these that holds, at the row:

1. the row has an interface key and the subject has no port `if-<key>`;
2. the first line of that port's label differs from the name in the Interface cell;
3. the port does not have exactly one outer edge (a two-way edge counts as two; an undirected
   edge counts as one and is left to CR-STY-19 for its direction);
4. the other end of that edge is not the shape whose own key is the partner key;
5. the starter is *partner* and the edge leaves the port, or it is *system* and the edge
   enters the port;
6. the row has no interface key and the context diagram has no edge between the partner and the
   subject outside any port, or only edges whose direction contradicts the starter;

and, at the line in the diagram:

7. a port of the subject whose key is no row's interface key;
8. an edge between the subject itself and a partner all of whose rows have interface keys.

Condition 5 is not decided when the starter is undecided. In a home row the table's own
Started by is used, so the rule needs no System documentation.

Message example: `interface "Card payment" is started by "Shop", but the context diagram's edge
enters the port "shop.if-card-payment"`.

- Good: row `Card payment | Payment provider | Shop | …` and
  `shop.if-card-payment -> payment-provider`
- Bad: the same row and `payment-provider -> shop.if-card-payment`

### CR-VIEW-03 Level 1 shows the interfaces of the context

warning · `arc42-views` · skipped while chapter 3 or 5 is Not yet written

Level 1 is compared with the **table**, not with the context diagram. Both diagrams answer to one
home, so an error in one of them gives one finding, not two.

When the level-1 diagram has exactly one `boundary` shape and at least one interface row has an
interface key, `arc42-check` shall report CR-VIEW-03 as warning:

1. for a row whose port `if-<key>` the boundary lacks, or carries with another name (first line
   of the label), at the row;
2. for a port of the boundary whose key is no row's interface key, at the port;
3. for a port without exactly one inner edge whose other end is a level-1 block or a shape
   nested in one, at the port;
4. for an inner edge that leaves the port while the starter is *system*, or enters it while the
   starter is *partner*, at the edge;
5. for a shape outside the boundary whose key is the partner key of a row with an interface
   key and of no unnamed row, at the shape (partners behind ports are not redrawn).

For unnamed rows, and when no row has an interface key, the present comparison stays with one
change: a level-1 edge between a block and that partner must exist, in the starter's direction.
A partner the level-1 diagram does not show is then not compared, as today.

### New and changed neighbours

- **CR-VIEW-14 Interface row is complete** (new, warning, at the row). Started by is empty or is
  neither of the two names; Input or Output is empty; both are `—`; the Partner cell has neither
  an anchor nor a link of a partner; a `cp-` link in the Partner
  cell has other text than the partner's name; the rows of one partner are not consecutive; or
  the Interface cell is empty, or is `—` while another row has an interface key or the partner's
  shape has class `external`. A cell holding an Open point is complete for this rule. A table
  with **no Started by column** (today's form) gives one finding for the table, nothing per row.
- **CR-VIEW-15 Block links the interfaces it handles** (new, warning). A level-1 port's inner
  edge ends at a block whose *Interfaces* field does not link that `if-` key.
- **CR-VIEW-01** (error) gains: in a home row, the starter side differs from the home's. At a
  chapter 5 home the side is read from From and To.
- **CR-VIEW-12** (info): "partner row" becomes "partner key of any row, once"; ports are no
  shapes for it; the 3.2 part compares each row's interface with the partner behind it.
- **CR-VIEW-04**: unchanged. The issue's check of `via <name>` compares with the Interface cell.
- **CR-SET-06**: required columns stay Partner, Input and Output; Interface and Started by are
  recognised but optional, so a document in today's form is still "in form" and readable.

The check cannot decide whether a name states a purpose, whether two purposes share a row, or
whether the named starter is the true one. It only proves that table and diagrams agree.

## 6. The interview

**Structure round.** It now settles the partners, the **interfaces with their names and starters**,
and the arrows, because the port needs the name and the arrow needs the starter. The read-back has
one item per interface:

> 2. Payment provider · **Card payment** · the Shop starts it. Right?

Questions the skill asks only where the sketch does not answer them:

1. Partner: "Who or what outside the system does <subject> exchange data with?"
2. Interface: "What do <subject> and <partner> need each other for? One name per purpose."
   With a proposal. A name that is data or a direction ("Payment result", "Export") is
   challenged once, then becomes an Open point.
3. Started by: "Who makes the first move on <interface>, <subject> or <partner>?"
4. Split test, per partner: "Does <the other side> ever start something of its own, not as an
   answer or callback to that?" Yes gives another row; no ends the partner.

**Element refinement**, one *interface* at a time, Refinement order
Input → Output → Channel (only with 3.2):

- Input: "What does <partner> send over <interface>, replies and callbacks included?"
- Output: "What does <subject> send over <interface>, replies and callbacks included?"
- Channel: "Over which protocol and network does <interface> run?"

A clear "nothing" writes `—`. "I don't know" writes an Open point. The progress line reads
"Interface 2 of 4 · step 1 of 2: Input, then Output". A changed starter reopens the arrow and
the split test, not the data. A changed name is a rename: the old `if-` anchor stays as an alias.

Cost: one stage fewer per interface at refinement (naming moves to the Structure round), but a
heavier Structure round. A partner with two interfaces is refined twice.

## 7. Migration

**Documents.** Nothing breaks on upgrade: the old table still parses by its column names, all
`cp-` and `if-` anchors stay valid, and the check gives one CR-VIEW-14 for the table plus
CR-VIEW-07 where interfaces have no port yet. The next time `arc42-views` touches chapter 3:

1. Mechanical, no wording change: Interface moves first, the Started by column is added.
2. A row with an Interface name and arrows one way: the starter is proposed from the arrow. With
   arrows both ways the old document does not hold the answer, so the skill asks.
3. A row with an empty Interface cell is asked for a name, or gets an Open point.
4. The split test per partner. On a split, the *architect* assigns each datum to a row.
5. The diagrams of chapters 3 and 5 are redrawn with ports, one edge each; `cp-` links in
   *Interfaces* fields become `if-` links.
6. 3.2, when kept, is re-keyed to interfaces.

Steps 2 to 4 need a person. For our own documentation that is nine names, nine starters
and one split, plus the four level-1 partners of section 3: one sitting.

**Subsystems.** Home links keep working. Each home row gains Started by and `at home`.

**Package and spec.** `PARTNER_TABLE` and its row reader, the subject and arrow reader in
`ts/domain/views.ts`, the shared-element reader, two rules rewritten, two added, two changed, the
entry kinds, two Labels, the scaffold template, `references/context.md` and the interview
examples. 63 test files hold a partner table. Most stay valid in the old form, but
those that expect no finding at all would need the new column. I read the readers and the two rules
but ran no tests, so this is an estimate.

## 8. What this form does badly

1. **The partner loses its place.** No row *is* the partner. A `cp-` link lands in the second cell
   of whichever row comes first, there is nowhere to say what the partner is or why, and
   deleting or sorting that row by hand takes the anchor along. The check reports the loss
   (CR-VIEW-14, or CR-LNK-01 for the links left behind), but the person has to repair it.
2. **First and later rows look different in source.** People who add a row by hand will copy
   the `<a id="cp-…">` and create a duplicate id. The error is caught, but it is a trap that a
   table with a row per partner does not have.
3. **Forced redundancy.** Started by repeats a name from the same row or the diagram. Renaming a
   partner now touches its defining cell, each Started by and each further row.
4. **Wide rows.** Five columns, with the long text squeezed into the last two. In section 3 the
   longest cell is about 95 characters, and in a narrow GitHub view it wraps over many lines. The table cannot
   take a sixth fact, such as volume, owner or format, and has no room for an explanation. The
   form suits up to about a dozen interfaces.
5. **Data items are lists in a cell.** "payment results (webhook callback)" is prose. Nobody can
   link one datum, and the order of request, reply and callback is only in chapter 6.
6. **One interface with several partners does not fit.** A public API used by customers and
   resellers needs two rows with two names and two ports, although it is one contract. That
   follows from the agreed port rule, but this table makes it most visible.
7. **"Started by" can mislead at a technical level.** For a polled mailbox or a webhook, the
   side that starts the purpose is not the one that opens the connection. Chapter 7 draws the
   latter, so the same interface may have opposite arrows in chapters 3 and 7.
8. **More rows for chatty partners.** A partner with five interfaces takes five rows and repeats
   its name five times; the question "what do we exchange with GitHub in total" needs reading
   across them.
9. **Table order and diagram order differ.** The table groups by partner. In the rendered own
   context view, TALA puts ports started by partners on top and those started by us at the bottom,
   and the "Releases" arrow runs around the system to reach GitHub. The reader matches by the
   port's name, not by position.

## 9. Verification

The three D2 diagrams compile and render with `@d2lang/d2@0.5.0` (D2 0.12.0) under TALA and ELK,
with the shape and edge counts expected (shop 4 edges, own documentation 9, Payment 2). The two
AsciiDoc tables convert with Asciidoctor.js to five full cells per row; every `if-` and `cp-` anchor
becomes an id, and `<<cp-github>>` reads "GitHub". The check conditions are not implemented or
tested, no reader has tried the table, and the plugin's own test suite was not run.
