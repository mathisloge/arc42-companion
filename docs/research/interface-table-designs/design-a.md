# Design A: one row per partner, one line per interface

Ticket: [#80](https://github.com/mathisloge/arc42-companion/issues/80). One of three independent designs, written on 2026-12-22 to be compared. **Rejected.** The decision is in [ADR 0023](../../adr/0023-shared-elements-have-one-home.md), the form in [documentation-structure.md](../../spec/documentation-structure.md#chapter-3-interface-strict). Nothing here is a rule.

Constraint: minimise change. One partner table, one row per Communication partner. No new column, no new table.

## 1. The form

The four columns stay. Two things are new:

1. **Several interfaces in a row.** Each interface is one line of the Interface cell. In such a row, every line of Input and Output opens with the interface's name and a colon.
2. **A start mark.** Each interface's line ends with `(partner starts)` or `(system starts)`.

| Column | Label | Strict | Holds |
|---|---|---|---|
| Partner | `context.partner` | yes, unchanged | the anchor `cp-<key>` (then aliases) and the name |
| Input | `context.input` | yes | what the system receives. Row with one interface: plain text, as today. Row with two or more: one line per interface that carries something in, `<interface name>: <data>` |
| Output | `context.output` | yes | what the system sends, written the same way |
| Interface | `context.interface` | the column stays optional for CR-SET-06, so old tables are still recognised | one line per interface: `if-<key>` anchor (then its aliases), name, start mark |

New Labels, the only ones:

| Key | English text |
|---|---|
| `context.partner-starts` | `partner starts` |
| `context.system-starts` | `system starts` |

**A line in a cell** is ended by `<br>` in Markdown and by a hard line break (space, `+`, newline) in AsciiDoc. Neither needs a complex cell (`a|`).

**An interface line** is read in this order: the anchors, or one home link; the name; the start mark. The name is the text up to the start mark. The mark is recognised only as the last parenthesised group with one of the two Label texts, so `Orders (v2) (partner starts)` has the name `Orders (v2)`. In each line the first `if-` anchor is the fixed one and later ones are aliases. Today that rule holds for the whole cell.

**A name** contains no colon and is unique in its row, because it is also the tag in Input and Output.

**The start mark** says who opens the interaction, not who sends data. A reply or a callback that belongs to the call does not change it.

**"System" and "partner" instead of names.** The mark could read `(GitHub starts)`. Fixed words survive a rename, translate as Labels and need no name matching. The price is slightly stiffer text.

**Gaps.** An interface without a name is an Open point in place of its line, as ADR 0019 asks. A named interface whose starter is unknown keeps its name and gets an Open point in place of the mark.

## 2. Web shop

The shop gets a third partner, a warehouse that only receives.

### Markdown

```markdown
| Partner | Input | Output | Interface |
|---|---|---|---|
| <a id="cp-customer"></a>Customer | orders, cancellations | order status, receipts | <a id="if-storefront"></a>Storefront (partner starts) |
| <a id="cp-payment-provider"></a>Payment provider | payment results (webhook) | card payment requests | <a id="if-card-payment"></a>Card payment (system starts) |
| <a id="cp-warehouse"></a>Warehouse | | picking lists | <a id="if-picking"></a>Picking (system starts) |
```

The webhook opens a connection towards the shop, but it answers a request the shop made. So it stays in *Card payment*, whose mark stays `system starts`.

If the provider also reported payouts for its own purpose, the same row would become:

```markdown
| <a id="cp-payment-provider"></a>Payment provider | Card payment: payment results (webhook)<br>Payouts: payout notices | Card payment: card payment requests | <a id="if-card-payment"></a>Card payment (system starts)<br><a id="if-payouts"></a>Payouts (partner starts) |
```

### AsciiDoc

```asciidoc
[.arc42-table.arc42-partner,cols="2,3,3,2", options="header"]
|===
| Partner | Input | Output | Interface

| [[cp-customer,Customer]]Customer
| orders, cancellations
| order status, receipts
| [[if-storefront,Storefront]]Storefront (partner starts)

| [[cp-payment-provider,Payment provider]]Payment provider
| payment results (webhook)
| card payment requests
| [[if-card-payment,Card payment]]Card payment (system starts)

| [[cp-warehouse,Warehouse]]Warehouse
|
| picking lists
| [[if-picking,Picking]]Picking (system starts)
|===
```

### Context diagram

```d2
customer: "Customer\nbuys goods" {class: actor}
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
  if-picking: "Picking" {shape: port}
}
payment-provider: "Payment provider\nsettles card payments" {class: external}
warehouse: "Warehouse\npacks and ships orders" {class: external}
customer -> shop.if-storefront: "places orders (HTTPS)" {class: flow}
shop.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
shop.if-picking -> warehouse: "sends picking lists (SFTP)" {class: flow}
```

## 3. This repository

Eight partners, ten interfaces. The interface names and the start marks are my proposals from chapters 3, 5 and 6 and from `.github/workflows`; the architect has not settled them. The npm registry has two interfaces because fetching the tool and publishing it are two purposes, although our side starts both.

### Markdown

```markdown
| Partner | Input | Output | Interface |
|---|---|---|---|
| <a id="cp-architect"></a>Architect | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists | <a id="if-interview"></a>Interview (partner starts) |
| <a id="cp-claude-code"></a>Claude Code | skill loading, tool calls, the language model's turns | the registered tool `review_write` | <a id="if-plugin"></a>Plugin (partner starts) |
| <a id="cp-user-repository"></a>User's repository | pages, Setup record, code, tracked files, git's index | unstaged pages, staged files, the ignored folder `.arc42/` | <a id="if-working-tree"></a>Working tree (system starts) |
| <a id="cp-system-repository"></a>System's repository | pages and Setup record of the System documentation | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable | <a id="if-system-lookup"></a>System lookup (system starts) |
| <a id="cp-npm"></a>npm registry | Installation: the package `arc42-companion` at the pinned version | Publishing: dev releases under the tag `dev`, final releases under `latest` | <a id="if-installation"></a>Installation (system starts)<br><a id="if-publishing"></a>Publishing (system starts) |
| <a id="cp-github"></a>GitHub | CI: pull request and push events | Releases: version commits, `v` tags, GitHub releases | <a id="if-ci"></a>CI (partner starts)<br><a id="if-releases"></a>Releases (system starts) |
| <a id="cp-vs-code"></a>VS Code | | the two sides of each changed file, new files, preview images | <a id="if-diff-view"></a>Diff view (system starts) |
| <a id="cp-browser"></a>Browser | | one local HTML page per large write | <a id="if-large-review"></a>Large review (system starts) |
```

### AsciiDoc

```asciidoc
[.arc42-table.arc42-partner,cols="2,3,3,3", options="header"]
|===
| Partner | Input | Output | Interface

| [[cp-architect,Architect]]Architect
| answers, corrections, yes or no to each write
| questions, proposals, Change summaries, hand-off lists
| [[if-interview,Interview]]Interview (partner starts)

| [[cp-claude-code,Claude Code]]Claude Code
| skill loading, tool calls, the language model's turns
| the registered tool `review_write`
| [[if-plugin,Plugin]]Plugin (partner starts)

| [[cp-user-repository,User's repository]]User's repository
| pages, Setup record, code, tracked files, git's index
| unstaged pages, staged files, the ignored folder `.arc42/`
| [[if-working-tree,Working tree]]Working tree (system starts)

| [[cp-system-repository,System's repository]]System's repository
| pages and Setup record of the System documentation
| the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable
| [[if-system-lookup,System lookup]]System lookup (system starts)

| [[cp-npm,npm registry]]npm registry
| Installation: the package `arc42-companion` at the pinned version
| Publishing: dev releases under the tag `dev`, final releases under `latest`
| [[if-installation,Installation]]Installation (system starts) +
[[if-publishing,Publishing]]Publishing (system starts)

| [[cp-github,GitHub]]GitHub
| CI: pull request and push events
| Releases: version commits, `v` tags, GitHub releases
| [[if-ci,CI]]CI (partner starts) +
[[if-releases,Releases]]Releases (system starts)

| [[cp-vs-code,VS Code]]VS Code
|
| the two sides of each changed file, new files, preview images
| [[if-diff-view,Diff view]]Diff view (system starts)

| [[cp-browser,Browser]]Browser
|
| one local HTML page per large write
| [[if-large-review,Large review]]Large review (system starts)
|===
```

### Context diagram

```d2
architect: "Architect\ndocuments a system" {class: actor}
arc42-companion: "arc42-companion\nwrites arc42 chapters" {
  class: subject
  if-interview: "Interview" {shape: port}
  if-plugin: "Plugin" {shape: port}
  if-working-tree: "Working tree" {shape: port}
  if-system-lookup: "System lookup" {shape: port}
  if-installation: "Installation" {shape: port}
  if-publishing: "Publishing" {shape: port}
  if-ci: "CI" {shape: port}
  if-releases: "Releases" {shape: port}
  if-diff-view: "Diff view" {shape: port}
  if-large-review: "Large review" {shape: port}
}
claude-code: "Claude Code\nruns the plugin" {class: external}
user-repository: "User's repository\nholds the documentation and the code" {class: external}
system-repository: "System's repository\nholds the System documentation" {class: external}
npm: "npm registry\nserves the tool" {class: external}
github: "GitHub\nhosts the plugin and its CI" {class: external}
vs-code: "VS Code\nshows diffs and previews" {class: external}
browser: "Browser\nshows the Review page" {class: external}
architect -> arc42-companion.if-interview: "asks for a chapter and decides in chat" {class: key}
claude-code -> arc42-companion.if-plugin: "loads the skills and runs their tool calls" {class: flow}
arc42-companion.if-working-tree -> user-repository: "reads and writes pages (git)" {class: flow}
arc42-companion.if-system-lookup -> system-repository: "reads the System documentation (git fetch)" {class: flow}
arc42-companion.if-installation -> npm: "fetches the tool (npx)" {class: flow}
arc42-companion.if-publishing -> npm: "publishes the tool" {class: flow}
github -> arc42-companion.if-ci: "starts CI on pull requests and pushes" {class: flow}
arc42-companion.if-releases -> github: "pushes version commits, tags and releases" {class: flow}
arc42-companion.if-diff-view -> vs-code: "opens diff tabs and previews (code)" {class: flow}
arc42-companion.if-large-review -> browser: "opens the Review page of a large write" {class: flow}
```

## 4. A shared interface in a Subsystem documentation

The Payment subsystem shows *Card payment*. Its row links both homes and restates nothing: no data, no start mark.

```markdown
| Partner | Input | Output | Interface |
|---|---|---|---|
| [Payment provider](../system/03-context-and-scope.md#cp-payment-provider) | | | [Card payment](../system/03-context-and-scope.md#if-card-payment) |
```

```asciidoc
| xref:system::context-and-scope.adoc#cp-payment-provider[Payment provider]
|
|
| xref:system::context-and-scope.adoc#if-card-payment[Card payment]
```

```d2
payment: "Payment\ntakes card payments" {
  class: subject
  if-card-payment: "Card payment" {shape: port}
}
payment-provider: "Payment provider\nsettles card payments" {class: external}
payment.if-card-payment -> payment-provider: "requests card payment (REST)" {class: key}
```

- The start mark is read at the home. `system starts` there means the subsystem starts here.
- Input and Output are empty by rule when every interface in the row is a home link. The text "see home" in our test fixtures stays allowed. In a row that mixes a home link with an interface of its own, only the unit's own interface gets data lines.
- An interface only this subsystem has is a full line with its own anchor, name and mark, until the system adopts it (CR-VIEW-02).
- The system's row lists all interfaces with the partner. The subsystem lists only those it handles.
- **Not solved:** an interface between two subsystems has its home in the level-1 *Interfaces* table, whose From column means "sends", not "starts". Its arrow direction cannot be checked until chapter 5's form says who starts. That is outside chapter 3, but the port rules need it.

Links from chapters 5, 6 and 7 keep their form: `[CI](03-context-and-scope.md#if-ci)`.

## 5. Check conditions

Terms. An **interface line** is a line of a partner row's Interface cell that holds an `if-` anchor or a home link to one. A **port** is a shape with `shape: port` directly inside the subject (chapter 3) or inside the level-1 `boundary` shape (chapter 5); its key is its own key without `if-`. An arrow at a port is an edge between it and a shape outside its container. Two-way edges count for both directions, undirected ones for neither (as today).

**CR-VIEW-07 Context arrows agree with the interfaces** · warning · `arc42-views` · skipped while chapter 3 is Not yet written · nothing is decided without exactly one subject. Reported when:

1. an interface line's key has no port in the context diagram (at the row), or a port's key is on no interface line (at the port);
2. a port does not have exactly one arrow, or the arrow's other end is not the partner of that row;
3. the mark is `partner starts` and the arrow leaves the port, or it is `system starts` and the arrow enters it. Without a mark this part is not decided. For a home link the mark is read at the home; it is not decided while the home is out of reach (CR-LNK-08) or sits in a level-1 *Interfaces* table;
4. an edge joins the partner and the subject without a port, although every interface of the row is drawn as a port (without ports, part 1 already reports the row);
5. a row has no interface line: today's comparison of Input and Output with the edges applies unchanged. In addition the missing interface is reported once, unless the cell holds an Open point, or the partner has class `actor` and the diagram has no port.

**CR-VIEW-14 Interface lines are complete** (new; reads only the table, so it also works when the diagram does not compile) · warning · `arc42-views` · skipped while chapter 3 is Not yet written. Home links are exempt. Reported when:

1. an interface line has no start mark and no Open point;
2. a row has two or more interface lines and a non-empty line of Input or Output does not open with `<name>:` of an interface line of that row, compared exactly. Open points are exempt;
3. an interface has no data: in a row with several, no line of Input or Output carries its tag; in a row with one, both cells are empty.

**CR-VIEW-03 Ports agree between chapters 3 and 5** · warning · `arc42-views` · skipped while chapter 3 or 5 is Not yet written. While neither diagram has a port, today's comparison of partner edges applies unchanged. Otherwise it is reported when:

1. a port key is in the context diagram and not on the level-1 boundary, or the reverse;
2. a level-1 border port does not have exactly one edge to a level-1 block (or a shape nested in one), or that edge does not continue the context arrow: into the port outside means from the port to the block inside, and out of the port outside means from the block to the port inside;
3. the level-1 diagram shows a shape whose key is a chapter 3 partner;
4. the *Interfaces* field of the block at that edge has no link to the port's `if-` anchor.

Other rules touched: CR-VIEW-01 compares a home link's text with the name of its interface line, not with the whole cell. CR-VIEW-12 does not treat a port as an element without an Entry. The new check of `via <interface>` in chapters 6 and 7 reads the same names.

**Our own level 1 breaks part 2 of CR-VIEW-03.** Skills write the user's repository and the tool package reads it, so *Working tree* has two handling blocks; *System lookup* is the same. This comes from the agreed rule "one edge per border port", not from this form. The architect must split the interface, name one block, or the rule must allow several edges.

## 6. Interview

The context diagram cannot be drawn without interface names and starters, so both move into the Structure round.

**Structure round** settles the subject, the partners, the interfaces and who starts each. Two questions are added to "What is missing?":

- "What do <system> and <partner> use each other for? I propose one interface, *<name>*." When the sketch has arrows both ways: "Is <second arrow> an answer to <first arrow>, or does <partner> start it for its own purpose? An answer stays in *<name>*; otherwise it is a second interface."
- "Who starts *<name>*: <partner> or <system>?" The proposal comes from the arrow in the sketch.

The round writes the partner, the interface lines, their marks and the ports in one Write review. Input and Output stay empty.

**Refinement order of a Communication partner:** Interface → Starts → Input → Output → Channel. One message per stage for the whole partner. Interface and Starts are asked again only when they are open.

| Stage | Question, one interface | Question, several |
|---|---|---|
| Interface | "Which interface does the system share with <partner>?" | the same; the answer is a numbered list of names |
| Starts | "Who starts <interface>?" | one numbered item per interface |
| Input | "What does <partner> send to the system?" | "What does <partner> send over CI, and what over Releases?" |
| Output | "What does the system send to <partner>?" | the same, per interface; "nothing" writes no line |
| Channel | unchanged, per partner | unchanged, per partner |

When a second interface joins a row that had one, the skill tags the existing Input and Output with the first interface's name in the same write.

## 7. Migration

**Documents.** Every existing partner table still parses and stays in plugin form. No row moves, no column is added, no anchor changes, and links keep working. The findings are warnings:

| Existing row | What it needs |
|---|---|
| no interface | name one, mark who starts, draw the port |
| one named interface | add the mark, draw the port, remove one of two edges |
| two interfaces already in one cell | one line each, with marks, and tags in Input and Output |

For this repository: one column that the table lacks today, ten interface lines, tags in two rows, and the context and level-1 diagrams. The diagrams are the larger part, and the port rules cause that in any design.

**Tool.** The table form (`PARTNER_TABLE`) stays. The readers of the Interface cell change. I tested today's build on a scratch copy of the CR-VIEW-01 fixture with two interfaces in one cell. It takes the second anchor as an alias of the first and the whole cell as the name:

> CR-VIEW-01 link text "Payouts" differs from the home name "Card payment (system starts)&lt;br&gt;Payouts (partner starts)" of if-payouts

So a start mark, even on a single interface, gives a false CR-VIEW-01 **error** in every subsystem whose check still runs the old tool version. System and subsystems must update the plugin before the system adds marks.

The work: a reader that splits a cell into lines in both formats and gives each line its own source line (`ts/domain/views.ts`, `ts/domain/shared-elements.ts`), CR-VIEW-03 and CR-VIEW-07 rewritten, CR-VIEW-14 added, and two Labels. The AsciiDoc reader records one line number per cell, but the second anchor sits on the next source line, so anchors must be matched by the cell's line range.

## 8. What this form does badly

1. **The assignment of data to an interface is text, not structure.** The reader matches a tag in one cell with a name in another. A rename must change up to three cells; CR-VIEW-14 catches a miss, but only after the fact.
2. **It scales poorly.** Two interfaces read well. With three or more, or with long data, the row becomes three parallel lists whose lines do not align, because cells wrap at different widths. In Markdown the source is one very long line, so diffs and Change summaries show the whole row as changed.
3. **Two shapes of the same cell.** Input is plain with one interface and tagged with several. Adding a second interface rewrites cells that did not change in meaning.
4. **The interface is not an Entry.** It is part of the partner's row, so it has no status, no Refinement of its own and no place for a further fact such as an owner, a protocol or a specification link. 3.2's Channel stays per partner, so two interfaces with different protocols share one Channel cell. A fourth fact per interface would break this form.
5. **Links land on the row.** `#if-releases` and `#if-ci` lead to the same row, and the reader has to find the line.
6. **It relies on `<br>`.** GitHub and GitLab render it. A Markdown renderer that strips inline HTML would run the lines together, but it would strip the `<a id>` anchors too.
7. **The start mark hides in parentheses** in the last column. It is easy to overlook, and an author can mistake it for part of the name.

**A close alternative I did not choose:** a second interface gets its own row with an empty Partner cell. That aligns the data with its interface and removes the tags, and single-interface rows stay the same. It gives up "one row per partner", and an empty Partner cell looks like a gap, so it falls outside my constraint. It would fix weaknesses 1, 2, 3 and 5.

## 9. What was verified

- The three D2 examples (web shop, this repository, Payment subsystem) were compiled with D2 0.12.0 (`@d2lang/d2`), with placeholder classes. Each port has exactly one arrow. I did not render them, so I make no claim about their layout.
- Both complete AsciiDoc tables convert with the repository's Asciidoctor. The two GitHub interfaces appear on two lines of one cell, each with its own anchor.
- Today's AsciiDoc reader gives the GitHub Interface cell line 36 and the second anchor line 37, which confirms the line-range point in section 7.
- Today's `check`, run on a scratch copy of `docs/architecture` with the new Markdown table and the old diagram, reports nothing on chapter 3. The new table is therefore valid for the current tool in a Single-repo documentation.
- The false CR-VIEW-01 error in section 7 was reproduced in Markdown only.
- Not tested: the new check conditions (nothing is implemented), the `<br>` rendering on a forge, and the readability of the form with real readers.
