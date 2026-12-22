# Design C: one interface table, used in chapter 3 and in chapter 5

Ticket: [#80](https://github.com/mathisloge/arc42-companion/issues/80). One of three independent designs, written on 2026-12-22 to be compared. **Rejected. Its finding that several blocks may handle one interface was adopted.** The decision is in [ADR 0023](../../adr/0023-shared-elements-have-one-home.md), the form in [documentation-structure.md](../../spec/documentation-structure.md#chapter-3-interface-strict). Nothing here is a rule.

## 1. The idea

An interface is a relation between two elements. It has the same facts wherever it lies: a name, the side that starts, the other side, what the starter sends, what comes back. So there is one table form, the **interface table**, and it appears twice:

- in chapter 3, one row per interface between the system and a partner;
- in chapter 5 level 1, one row per interface between two blocks.

Chapter 3 keeps a second, small table that lists the partners. It no longer holds Input, Output or Interface.

Two rules follow from this:

- **Every exchange belongs to an interface.** There is no other place to write data. A person has an interface too ("Storefront"), also in a system where a person is the only partner. This is one step stricter than issue #80, which asks for it only "as soon as the system has any port".
- **An external interface is never repeated in chapter 5.** Today a level-1 row may name a partner and link back to chapter 3. That row goes away; the port and the block's *Interfaces* field already show who handles it.

### Table, not an Entry with fields

| | Table row | Entry with fields |
|---|---|---|
| This repository: 10 external and 3 internal interfaces | 13 rows | 13 headings with 4 field rows each, about 120 lines |
| Compare who starts what | one column | scroll through the chapter |
| Anchor | in the first cell, as `cp-`, `if-` and `node-` already are | on a heading, a better link target |
| Room for contract, errors, limits | none | good |
| Headings in chapter 5 | unchanged | interfaces would mix with block headings, whose depth decides what level 1 is |
| Lists or code in a value | no | no: a Markdown field table is also a table |

I chose the table because Sent and Returned are short phrases in every real case I had, and because an Entry in Markdown writes its fields as table cells anyway, so it does not solve the "no complex blocks" problem either. What does not fit a cell goes into **a paragraph below the table that opens with a link to the interface**. The check does not read that paragraph. Choose the Entry instead if most interfaces need such a paragraph.

## 2. The forms

### 2.1 Chapter 3, order on the page

Context diagram, Notation line, partner table, interface table, optional paragraphs, optional 3.2.

### 2.2 Partner table (strict)

| Column | Label key | Strict | Holds |
|---|---|---|---|
| Partner | `context.partner` | yes | the anchor `cp-<key>` and the name; later anchors are aliases. In a Subsystem documentation, a home link |
| Role | `context.role` (new) | no; required by the Refinement order | what the partner is to this system, in one phrase |

`context.input`, `context.output` and `context.interface` are retired; the check keeps reading them for the older form (section 7). The AsciiDoc role stays `arc42-table arc42-partner`.

### 2.3 Interface table (strict), chapters 3 and 5

| Column | Label key | Strict | Holds |
|---|---|---|---|
| Interface | `interfaces.interface` | yes | the anchor `if-<key>` and the name; later anchors are aliases. A home link when the interface lives in the System documentation |
| Started by | `interfaces.started-by` (new) | yes | the side that starts the exchange |
| With | `interfaces.with` (new) | yes | the other side |
| Sent | `interfaces.sent` (new) | yes | the data that goes from *Started by* to *With* |
| Returned | `interfaces.returned` (new) | yes | the data that comes back, in the same call or later as a callback |

`interfaces.from`, `interfaces.to` and `interfaces.data` are retired. The AsciiDoc role is `arc42-table arc42-interface` in both chapters.

**A row reads as a sentence:** "*Card payment* is started by *Shop* with *Payment provider*; *card payment requests* are sent, *payment results* are returned."

**How a side is written:**

| Table | A side is |
|---|---|
| chapter 3 | on one side a link to a partner, on the other the system's own name as plain text. The name equals the first line of the subject's label |
| chapter 5 level 1 | on both sides a link to a level-1 block (`bb-`) |
| chapter 3 of a subsystem | as chapter 3; a sibling subsystem is a partner and is written as a home link to its `bb-` entry |

The link text is the element's name. (Today chapter 5 shows the key, `[tool-package]`. A reader wants "Tool package".)

**Who starts.** The side without which the exchange would not begin: the one that calls, opens the connection, publishes the event or opens the screen. A side that polls starts, even if the data only comes back to it. A reply or a callback never makes a second row. When each side starts something for its own purpose, there are two rows.

**Empty cells.** Empty *Sent* or *Returned* means that nothing crosses in that direction. Both empty is a finding. Something that crosses but is not known is an Open point, never an empty cell.

**An unnamed interface.** The row stays, with an Open point in the first cell and no anchor: `<!-- arc42:todo --> Open point: the name of this interface is not decided`. Its data and its starter are still recorded. The diagram draws the arrow to the subject without a port, because there is no key.

**Order.** Rows follow the order of the partner table, so the interfaces of one partner stand together.

**Anchors.** `cp-<key>`, `if-<key>` and `bb-<key>` stay as they are. An interface key must be free in the unit, across chapters 3 and 5. The port key in D2 is the whole anchor (`if-card-payment`).

### 2.4 3.2 Technical context (optional)

The table becomes `Interface | Channel` (`interfaces.interface`, `context.channel`), with a link to the `if-` row. One partner can use two channels, so the partner is the wrong key once it has two interfaces. The technical context diagram draws the same ports. It follows CR-VIEW-07 where it draws an arrow.

## 3. Web shop

### 3.1 System documentation, chapter 3, Markdown

```markdown
<a id="section-context-and-scope"></a>
## Context and Scope

(context diagram)

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Role |
|---|---|
| <a id="cp-customer"></a>Customer | buys goods online |
| <a id="cp-payment-provider"></a>Payment provider | settles card payments, so the shop never holds card numbers |

| Interface | Started by | With | Sent | Returned |
|---|---|---|---|---|
| <a id="if-storefront"></a>Storefront | [Customer](#cp-customer) | Shop | orders, cancellations | order status, receipts |
| <a id="if-card-payment"></a>Card payment | Shop | [Payment provider](#cp-payment-provider) | card payment requests | payment results |

[Card payment](#if-card-payment): the result arrives later as a webhook call from the provider, up to 10 minutes after the request ([RS-01](06-runtime-view.md#rs-01)).
```

The webhook is the callback of a card payment request, so it is in *Returned* and not a row of its own, although the provider opens that connection.

### 3.2 The same in AsciiDoc

```asciidoc
[[section-context-and-scope]]
== Context and Scope

[.arc42-table.arc42-partner,cols="2,5",options="header"]
|===
| Partner | Role
| [[cp-customer,Customer]]Customer | buys goods online
| [[cp-payment-provider,Payment provider]]Payment provider | settles card payments, so the shop never holds card numbers
|===

[.arc42-table.arc42-interface,cols="2,2,2,3,3",options="header"]
|===
| Interface | Started by | With | Sent | Returned
| [[if-storefront,Storefront]]Storefront | <<cp-customer,Customer>> | Shop | orders, cancellations | order status, receipts
| [[if-card-payment,Card payment]]Card payment | Shop | <<cp-payment-provider,Payment provider>> | card payment requests | payment results
|===

<<if-card-payment,Card payment>>: the result arrives later as a webhook call from the provider, up to 10 minutes after the request.
```

### 3.3 Context diagram edges

```d2
customer: "Customer\nbuys goods online" {class: actor}
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
}
payment-provider: "Payment provider\nsettles card payments" {class: external}
customer -> shop.if-storefront: "places order (HTTPS)" {class: flow}
shop.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
```

### 3.4 Chapter 5 level 1

```markdown
| Interface | Started by | With | Sent | Returned |
|---|---|---|---|---|
| <a id="if-order-payment"></a><a id="if-payment-result"></a>Order payment | [Ordering](#bb-ordering) | [Payment](#bb-payment) | order id, amount to pay | order id, paid amount, result |
```

```asciidoc
[.arc42-table.arc42-interface,cols="2,2,2,3,3",options="header"]
|===
| Interface | Started by | With | Sent | Returned
| [[if-order-payment,Order payment]][[if-payment-result]]Order payment | <<bb-ordering,Ordering>> | <<bb-payment,Payment>> | order id, amount to pay | order id, paid amount, result
|===
```

Today's row is `Payment result | payment | ordering | …`. It is named after its data and it is only the callback half of a request that no row records. The form exposes that; the old anchor stays as an alias.

```d2
shop: "Shop\nsells goods to customers" {
  class: boundary
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
  ordering: "Ordering\ntakes and tracks orders" {class: block}
  payment: "Payment\ntakes card payments" {
    class: block
    if-order-payment: "Order payment" {shape: port}
  }
  if-storefront -> ordering: "places order (HTTPS)" {class: flow}
  ordering -> payment.if-order-payment: "requests payment" {class: flow}
  payment -> if-card-payment: "requests card payment (REST)" {class: key}
}
```

The port of an internal interface sits on the *With* block, the side that answers. A second port on *Ordering* also compiles, but the edge takes a longer way and the name is printed twice.

### 3.5 Subsystem documentation "Payment", chapter 3

```markdown
| Partner | Role |
|---|---|
| [Ordering](../system/05-building-block-view.md#bb-ordering) | asks for the payment of each order |
| [Payment provider](../system/03-context-and-scope.md#cp-payment-provider) | settles the payments |

| Interface | Started by | With | Sent | Returned |
|---|---|---|---|---|
| [Order payment](../system/05-building-block-view.md#if-order-payment) | [Ordering](../system/05-building-block-view.md#bb-ordering) | Payment | see [Order payment](../system/05-building-block-view.md#if-order-payment) | see [Order payment](../system/05-building-block-view.md#if-order-payment) |
| [Card payment](../system/03-context-and-scope.md#if-card-payment) | Payment | [Payment provider](../system/03-context-and-scope.md#cp-payment-provider) | see [Card payment](../system/03-context-and-scope.md#if-card-payment) | see [Card payment](../system/03-context-and-scope.md#if-card-payment) |
```

```asciidoc
[.arc42-table.arc42-interface,cols="2,2,2,3,3",options="header"]
|===
| Interface | Started by | With | Sent | Returned
| xref:system::context-and-scope.adoc#if-card-payment[Card payment] | Payment | xref:system::context-and-scope.adoc#cp-payment-provider[Payment provider] | see xref:system::context-and-scope.adoc#if-card-payment[Card payment] | see xref:system::context-and-scope.adoc#if-card-payment[Card payment]
|===
```

- *Started by* and *With* are repeated, not linked away, because the subsystem's own arrow is checked against them. Where the home says "Shop", the subsystem says "Payment": it is the part of the shop that does it. CR-VIEW-01 compares the two.
- The data stays at the home. The two "see" cells are ugly. Empty cells would be shorter but would mean "nothing crosses".
- An interface only this subsystem knows gets its own `if-` anchor and real data until the system adopts it (CR-VIEW-02), as today.

```d2
ordering: "Ordering\ntakes and tracks orders" {class: external}
payment: "Payment\ntakes card payments" {
  class: subject
  if-order-payment: "Order payment" {shape: port}
  if-card-payment: "Card payment" {shape: port}
}
payment-provider: "Payment provider\nsettles card payments" {class: external}
ordering -> payment.if-order-payment: "requests payment" {class: flow}
payment.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
```

## 4. This repository

Interface names and starters below are my proposals. The maintainer has to confirm them. The data is taken from today's table, except the entries marked in section 4.4.

### 4.1 Chapter 3, Markdown

```markdown
| Partner | Role |
|---|---|
| <a id="cp-architect"></a>Architect | knows the system that is documented and decides every write |
| <a id="cp-claude-code"></a>Claude Code | runs the skills, their tool calls and the review pane |
| <a id="cp-user-repository"></a>User's repository | holds the documentation and the code it describes |
| <a id="cp-system-repository"></a>System's repository | holds the System documentation when a subsystem is documented elsewhere |
| <a id="cp-npm"></a>npm registry | serves the tool to every installation |
| <a id="cp-github"></a>GitHub | hosts the plugin and runs its CI |
| <a id="cp-vs-code"></a>VS Code | shows a write as diffs and previews |
| <a id="cp-browser"></a>Browser | shows a large write as one page |

| Interface | Started by | With | Sent | Returned |
|---|---|---|---|---|
| <a id="if-interview"></a>Interview | [Architect](#cp-architect) | arc42-companion | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists |
| <a id="if-plugin"></a>Plugin | [Claude Code](#cp-claude-code) | arc42-companion | skill loading, tool calls, the language model's turns | the registered tool `review_write` |
| <a id="if-working-tree"></a>Working tree | arc42-companion | [User's repository](#cp-user-repository) | unstaged pages, staged files, the ignored folder `.arc42/` | pages, Setup record, code, tracked files, git's index |
| <a id="if-system-link"></a>System link | arc42-companion | [System's repository](#cp-system-repository) | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable | pages and Setup record of the System documentation |
| <a id="if-tool-download"></a>Tool download | arc42-companion | [npm registry](#cp-npm) | the pinned version | the package `arc42-companion` at that version |
| <a id="if-publishing"></a>Publishing | arc42-companion | [npm registry](#cp-npm) | dev releases under the tag `dev`, final releases under `latest` | |
| <a id="if-ci"></a>CI | [GitHub](#cp-github) | arc42-companion | pull request and push events | the result of each check |
| <a id="if-releases"></a>Releases | arc42-companion | [GitHub](#cp-github) | version commits, `v` tags, GitHub releases | |
| <a id="if-editor-view"></a>Editor view | arc42-companion | [VS Code](#cp-vs-code) | the two sides of each changed file, new files, preview images | |
| <a id="if-review-page"></a>Review page | arc42-companion | [Browser](#cp-browser) | one local HTML page per large write | |
```

GitHub has two rows and npm has two. The architect is a person with one interface. *Editor view* and *Review page* carry traffic one way only, so *Returned* is empty.

### 4.2 The same in AsciiDoc

```asciidoc
[.arc42-table.arc42-partner,cols="2,5",options="header"]
|===
| Partner | Role
| [[cp-architect,Architect]]Architect | knows the system that is documented and decides every write
| [[cp-claude-code,Claude Code]]Claude Code | runs the skills, their tool calls and the review pane
| [[cp-user-repository,User's repository]]User's repository | holds the documentation and the code it describes
| [[cp-system-repository,System's repository]]System's repository | holds the System documentation when a subsystem is documented elsewhere
| [[cp-npm,npm registry]]npm registry | serves the tool to every installation
| [[cp-github,GitHub]]GitHub | hosts the plugin and runs its CI
| [[cp-vs-code,VS Code]]VS Code | shows a write as diffs and previews
| [[cp-browser,Browser]]Browser | shows a large write as one page
|===

[.arc42-table.arc42-interface,cols="2,2,2,3,3",options="header"]
|===
| Interface | Started by | With | Sent | Returned
| [[if-interview,Interview]]Interview | <<cp-architect,Architect>> | arc42-companion | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists
| [[if-plugin,Plugin]]Plugin | <<cp-claude-code,Claude Code>> | arc42-companion | skill loading, tool calls, the language model's turns | the registered tool `review_write`
| [[if-working-tree,Working tree]]Working tree | arc42-companion | <<cp-user-repository,User's repository>> | unstaged pages, staged files, the ignored folder `.arc42/` | pages, Setup record, code, tracked files, git's index
| [[if-system-link,System link]]System link | arc42-companion | <<cp-system-repository,System's repository>> | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable | pages and Setup record of the System documentation
| [[if-tool-download,Tool download]]Tool download | arc42-companion | <<cp-npm,npm registry>> | the pinned version | the package `arc42-companion` at that version
| [[if-publishing,Publishing]]Publishing | arc42-companion | <<cp-npm,npm registry>> | dev releases under the tag `dev`, final releases under `latest` |
| [[if-ci,CI]]CI | <<cp-github,GitHub>> | arc42-companion | pull request and push events | the result of each check
| [[if-releases,Releases]]Releases | arc42-companion | <<cp-github,GitHub>> | version commits, `v` tags, GitHub releases |
| [[if-editor-view,Editor view]]Editor view | arc42-companion | <<cp-vs-code,VS Code>> | the two sides of each changed file, new files, preview images |
| [[if-review-page,Review page]]Review page | arc42-companion | <<cp-browser,Browser>> | one local HTML page per large write |
|===
```

### 4.3 Context diagram edges, and level 1

```d2
architect: "Architect\ndocuments a system" {class: actor}
arc42-companion: "arc42-companion\nwrites arc42 chapters" {
  class: subject
  if-interview: "Interview" {shape: port}
  if-plugin: "Plugin" {shape: port}
  if-working-tree: "Working tree" {shape: port}
  if-system-link: "System link" {shape: port}
  if-tool-download: "Tool download" {shape: port}
  if-publishing: "Publishing" {shape: port}
  if-ci: "CI" {shape: port}
  if-releases: "Releases" {shape: port}
  if-editor-view: "Editor view" {shape: port}
  if-review-page: "Review page" {shape: port}
}
claude-code: "Claude Code\nruns the plugin" {class: external}
user-repository: "User's repository\nholds the documentation and the code" {class: external}
system-repository: "System's repository\nholds the System documentation" {class: external}
npm: "npm registry\nserves the tool" {class: external}
github: "GitHub\nhosts the plugin and its CI" {class: external}
vs-code: "VS Code\nshows diffs and previews" {class: external}
browser: "Browser\nshows the Review page" {class: external}
architect -> arc42-companion.if-interview: "asks for a chapter and decides (chat)" {class: key}
claude-code -> arc42-companion.if-plugin: "loads the skills and runs their tool calls" {class: flow}
arc42-companion.if-working-tree -> user-repository: "reads the documentation and writes changes (git)" {class: flow}
arc42-companion.if-system-link -> system-repository: "reads the System documentation and attaches a subsystem (git)" {class: flow}
arc42-companion.if-tool-download -> npm: "fetches the tool (npx)" {class: flow}
arc42-companion.if-publishing -> npm: "publishes the tool" {class: flow}
github -> arc42-companion.if-ci: "starts CI on pull requests and pushes" {class: flow}
arc42-companion.if-releases -> github: "pushes version commits, tags and releases" {class: flow}
arc42-companion.if-editor-view -> vs-code: "opens diff tabs and previews (code)" {class: flow}
arc42-companion.if-review-page -> browser: "opens the page of a large write" {class: flow}
```

Chapter 5, interface table:

```markdown
| Interface | Started by | With | Sent | Returned |
|---|---|---|---|---|
| <a id="if-run-command"></a>Run command | [Skills](#bb-skills) | [Tool package](#bb-tool-package) | a subcommand with its files and flags | text and an exit code |
| <a id="if-review-write"></a>review_write | [Skills](#bb-skills) | [Review pane](#bb-review-pane) | the paths of the files of one write | |
| <a id="if-review-view"></a>Review view | [Review pane](#bb-review-pane) | [Tool package](#bb-tool-package) | the paths of the files of one write | the blocks of one write in order, each sketch's SVG text, and the number of the view's `format` |
```

**This turns one existing arrow around.** Chapter 5 draws `tool-package -> review-pane` for *Review view*, because the data flows that way. But the review pane runs `changes --json --preview` (`hooks/register.tsx`), so the review pane starts. Chapter 6 already draws it so. *review_write* may also return the answer; today's text does not say.

Level 1 with ports only (compiled with D2.js 0.5.0, TALA):

```d2
arc42-companion: "arc42-companion\nwrites arc42 chapters" {
  class: boundary
  if-interview: "Interview" {shape: port}
  if-plugin: "Plugin" {shape: port}
  if-working-tree: "Working tree" {shape: port}
  if-system-link: "System link" {shape: port}
  if-tool-download: "Tool download" {shape: port}
  if-publishing: "Publishing" {shape: port}
  if-ci: "CI" {shape: port}
  if-releases: "Releases" {shape: port}
  if-editor-view: "Editor view" {shape: port}
  if-review-page: "Review page" {shape: port}
  skills: "Skills\ninterview the architect and write chapters" {class: block}
  shared-reference: "Shared reference\nholds what several skills follow" {class: block}
  tool-package: "Tool package\nruns every deterministic step" {class: block}
  review-pane: "Review pane\nshows a write beside the chat" {class: block}
  evaluation: "Evaluation data\nholds Fixtures, Personas and judges" {class: block}
  ci-scripts: "CI and release\nchecks and releases the plugin" {class: block}
  if-interview -> skills: "asks for a chapter and decides" {class: key}
  if-plugin -> skills: "loads and runs" {class: flow}
  if-plugin -> review-pane: "loads the mod and calls its tool" {class: flow}
  skills -> if-working-tree: "writes pages and stages accepted changes" {class: flow}
  tool-package -> if-working-tree: "reads pages, code and git state" {class: flow}
  skills -> if-system-link: "adds the level-1 entry or a shell" {class: flow}
  tool-package -> if-system-link: "reads the System documentation" {class: flow}
  skills -> if-tool-download: "fetches the tool (npx)" {class: flow}
  ci-scripts -> if-publishing: "publishes the tool" {class: flow}
  if-ci -> ci-scripts: "starts CI" {class: flow}
  ci-scripts -> if-releases: "pushes version commits, tags and releases" {class: flow}
  tool-package -> if-editor-view: "opens diff tabs and previews (code)" {class: flow}
  tool-package -> if-review-page: "opens the page of a large write" {class: flow}
  skills -> tool-package: "runs a subcommand via Run command (npx)" {class: flow}
  skills -> review-pane: "hands over a write via review_write" {class: flow}
  review-pane -> tool-package: "asks for the laid-out write via Review view (JSON)" {class: flow}
  shared-reference -> skills: "is copied into each skill" {class: flow}
  evaluation -> skills: "sets the cases that test" {class: flow}
  ci-scripts -> tool-package: "tests, versions and packs" {class: flow}
}
```

### 4.4 What the real case showed

1. **One external interface can be handled by several blocks.** *Plugin* is handled by Skills and Review pane; *Working tree* and *System link* by Skills and Tool package. Issue #80 says that a port connects to "the block that handles it, by one edge". That does not hold here. Splitting the interface by block would copy the structure of chapter 5 into chapter 3. I use one edge per handling block, all in the same direction. TALA draws this cleanly in the test above. The rule in the issue has to be widened, whichever form wins.
2. **Today's arrows do not tell who starts.** `user-repository -> arc42-companion: "gives pages"` is data flow. The tool starts that read. Of the 14 arrows today, 10 remain.
3. **Facts I added:** the check results that CI returns to GitHub (`.github/workflows/pr.yml`), and the version the tool asks npm for. Today's table has neither.
4. **Label collisions remain** in both renders: an edge label over a port name in level 1 ("Editor view"), and an edge label over the person's name in the context view. This comes from the ports, not from the table.

## 5. Check rules

### Terms

- **Interface table:** a table whose header is the five Labels of 2.3. **Interface row:** a row of it. Its **key** is the key of the `if-` anchor or home link in the Interface cell; a row without one has no key.
- **Side:** the content of *Started by* or *With*. Its key is the key of the `cp-` or `bb-` link in the cell. In chapter 3 a cell without a link is the **own side** when its text equals the first line of the subject's label. The **starter** is the side in *Started by*.
- **Port:** a shape with `shape: port`. The **port of a row** has the key `if-<row key>`. A port is not a block, for every other rule (CR-STY, CR-VIEW-12).
- **Outer edge** of a port on the subject: an edge between the port and a shape outside the subject. **Inner edge** of a port on the boundary: an edge between the port and a shape inside it.

### CR-VIEW-07 Interface arrows agree with the interface table (replaces *Context edges agree with Input and Output*)

warning · `arc42-views` · skipped while the chapter is Not yet written, in the older form, or without exactly one subject (chapter 3) or boundary (chapter 5)

`arc42-check` shall report CR-VIEW-07, once per row or edge, when

1. an interface row of chapter 3 has a key and the subject has no port of that row;
2. the subject has a port whose key is the key of no interface row of chapter 3;
3. the port of a row has a label other than the row's interface name (compared exactly, after removing markup);
4. the port of a row does not have exactly one outer edge;
5. the outer edge joins the port to a shape other than the row's partner;
6. the outer edge does not point from the starter to the other side;
7. the context diagram has an edge between the subject and a partner at no port, and no row without a key has the same partner and direction;
8. a row without a key has no such edge;
9. in the level-1 diagram, an edge between two blocks names an interface of chapter 5, by a port at one end or by `via <name>` in its label, and does not point from the row's starter to its other side, or joins other blocks.

An undirected edge satisfies nothing. A two-way edge is reported under 6 or 9 (CR-STY-19 reports it as well). When 4 is reported for a port, 5 and 6 are not.

- Good: row `Card payment | Shop | Payment provider | …` and `shop.if-card-payment -> payment-provider`.
- Bad: the same row and `payment-provider -> shop.if-card-payment` (condition 6).

### CR-VIEW-03 Chapters 3 and 5 show the same ports (replaces *Partner edges agree*)

warning · `arc42-views` · skipped while chapter 3 or 5 is Not yet written or in the older form, or without exactly one boundary

When chapter 3 has at least one interface row with a key, `arc42-check` shall report CR-VIEW-03 when

1. such a row has no port with its key on the level-1 boundary, or the boundary has a port whose key is the key of no such row;
2. that port has a label other than the interface name;
3. that port has no inner edge to a block, or an inner edge against the direction of the row (starter is the partner: from the port to the block; starter is the system: from the block to the port);
4. the level-1 diagram draws a partner of chapter 3;
5. a block at an inner edge has an entry whose *Interfaces* field does not link that interface.

When the boundary has no port at all, one finding for the diagram replaces 1 to 5.

- Good: `if-card-payment` on the subject in chapter 3 and on the boundary in chapter 5, `payment -> if-card-payment`.
- Bad: the level-1 boundary has no port `if-releases`, which chapter 3 lists.

### CR-VIEW-14 Interface row is complete (new)

warning · `arc42-views`

`arc42-check` shall report CR-VIEW-14, once per row, when

1. a chapter 3 row does not have the own side on exactly one side and a partner of the partner table on the other;
2. a chapter 5 row does not have two different level-1 blocks as its sides;
3. *Sent* and *Returned* are both empty;
4. a row whose Interface cell is a home link has text in *Sent* or *Returned* other than a link to that home (after removing the link, at most one word is left, "see" in English);
5. a partner row is the side of no interface row (at the partner row).

A side that holds an Open point is not compared here, nor its arrow in CR-VIEW-07.

### CR-VIEW-15 Older form (new)

When the partner table of chapter 3 has the Labels `context.input` and `context.output`, or the interface table of chapter 5 has `interfaces.from`, `interfaces.to` and `interfaces.data`, `arc42-check` shall report CR-VIEW-15 as warning, once per chapter, at the table. CR-VIEW-03, -07 and -14 then decide nothing for that chapter. Its `cp-` and `if-` anchors are still read, so links and the Shared element rules keep working.

### Changes to other rules

- **CR-VIEW-01** also compares sides. For a subsystem row with a home link: when the home's starter is an external partner, the subsystem's starter links that partner; when it is the system itself or the subsystem's own block, the subsystem's starter is its own side; when it is another block, it links that block. The other side likewise.
- **CR-VIEW-02** is unchanged.
- **CR-VIEW-12:** a 3.2 row now has an interface key and is compared with the ports of the technical context diagram.
- **CR-BP-06:** both interface tables and the partner table are rows that write out a diagram's edges by design.
- **CR-SET-06:** chapter 3 is in its form by either table or by the older header.
- The agreed `via <interface>` check for chapters 6 and 7 looks the name up in both interface tables, in one lookup. It compares no direction: a sequence diagram shows replies too.

## 6. Interview

### Structure round

In chapter 3 it settles more than today: the subject, the partners, **the interfaces of each partner, their names and who starts each**. This has to happen here and not later, because without a name there is no port key, and without a starter there is no arrow. It is one numbered message with a proposal per line:

> **Interfaces with your partners.** For each: is the name right, and does this side start?
> 1. *Storefront*: the Customer starts, by placing an order.
> 2. *Card payment*: the Shop starts, by requesting a payment. I count the provider's webhook as its answer.
> 3. Does the Payment provider start anything for its own purpose, such as a chargeback?

Question 3 is asked once per partner that is not a person. It finds the second interface.

### Refinement orders

| Entry | Stages | Questions |
|---|---|---|
| Communication partner | Role | "What is <partner> to the system?" |
| Interface (chapters 3 and 5) | Sent → Returned → Channel (only with 3.2) | "What does <starter> send to <other side>?" · "What comes back from <other side>, at once or later?" · "Over which protocol and network does <interface> run?" |

- An unknown name or starter is asked once more before Sent. If it stays unknown, it becomes an Open point.
- Changing *Started by* reopens Sent and Returned, because their meaning turns around.
- The interface becomes an Entry with stages of its own. Today it is a stage of the partner (chapter 3), and the spec gives the rows of the chapter 5 table no stage at all. One set of questions now serves both.
- In a subsystem, a Shared interface has no Sent and Returned stage.

**Cost for this repository's chapter 3:** today 8 partners × 3 stages = 24 stage messages. Here 8 + 10 × 2 = 28, plus one longer message in the Structure round. Dropping the Role question gives 20.

## 7. Migration of existing documents

**It cannot be done by a script, nor by a restructure that "changes no wording".** The old form does not say who starts. Input goes to *Sent* if the partner starts and to *Returned* if the system starts. So one answer per interface is needed before the first row can be written.

1. The check reports CR-VIEW-15 once per chapter. Nothing breaks, and all anchors stay valid.
2. The next time `arc42-views` writes in the chapter, it reads the old table and diagram and proposes, in one numbered message, a name and a starter per partner, and a split where the data looks like two purposes. A partner with one arrow only is not a safe case either, because the arrow was data flow (`npm -> system` is a download that the system starts).
3. It then writes both tables and the diagram in one write. The wording of the data stays. *Input* and *Output* become *Sent* and *Returned* by the starter. *Role* starts from the second line of the partner's label and is refined later.
4. Chapter 5: *From*, *To* and *Data* need the same question. Rows that link a partner are dropped. Diagram edges may turn around.
5. The restructure rule in `skill-arc42-views.md` ("changes no wording" and asks nothing) needs an exception for this case.
6. If the architect does not answer, the chapter stays in the older form.

**Cost in this repository:** 61 test files have the old partner table and 11 the old interface table; `forms.ts`, `views.ts`, `edge-rows.ts`, `shared-elements.ts`, `changes.ts`; CR-VIEW-01, -03, -07, -12 and CR-BP-06; two new rules with their cases; Labels, the shipped help text, the stylesheet script's kinds; chapters 3 and 5 of our own documentation. Most fixture edits are mechanical, but each needs a chosen starter.

## 8. What this form does badly

1. **No fixed point of view (the worst).** "What does our system receive?" is the first question of chapter 3, and no column answers it. The reader looks in *Sent* when the partner starts and in *Returned* when the system starts. arc42 readers know "Input / Output". This is the direct price of using one form for both chapters: between two blocks there is no "our system", so the columns must be relative.
2. **Noise in chapter 3.** The system's own name fills one of two cells in every row (10 times in this repository). It is there only because the form is shared.
3. **Two tables to read together.** Who a partner is stands in one table and what is exchanged in the other. A system with one interface per partner, which is the common case, gets two tables for what one table showed.
4. **The partner table is thin.** *Role* tends to repeat the second line of the partner's label in the diagram. If the maintainer finds that it is Boilerplate, the table is one column that holds anchors.
5. **Five columns are wide.** With links and anchors the Markdown source has lines of 200 to 270 characters. The rendered table is readable, but the source is hard to edit by hand.
6. **"Started by" is not always clear.** Message queues, polling and file drops need the rule in 2.3. Reading a repository or opening a browser as an "interface with a starter" sounds forced.
7. **Subsystem rows** repeat three links to one target (section 3.5).
8. **No place for the contract.** Protocol, error behaviour, volume and the link to an API specification go into free text that nothing checks.
9. **Mandatory names.** A trivial context with one user needs an interface name before any data can be written, or an Open point.

**What would change my mind:** if chapter 3's readers matter more than one form for both chapters, keep Input and Output in chapter 3 and add only a starter column. That gives up the constraint of this design, and with it the shared check and the shared questions.

## 9. What was verified

- All six D2 diagrams compile and render with `@d2lang/d2` 0.5.0 (D2 0.12.0) and TALA, with the draft style of issue #80. I looked at the context and level-1 renders of this repository and at both level-1 variants of the shop.
- The AsciiDoc of sections 3.2 and 4.2 converts with Asciidoctor without a warning; all 22 anchors are rendered.
- Not verified: no rule was implemented, no architect was interviewed, and no reader compared this form with today's.
