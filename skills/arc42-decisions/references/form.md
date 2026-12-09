# Chapter 9 and chapter 4 forms

The strict forms of an ADR (chapter 9) and of an Approach (chapter 4) as `arc42-decisions` writes them. The fields, the title rule and the bodies of the three plugin templates are in `companion/adr-templates.md` sections 2 to 4; this file adds where an ADR goes on the page, the AsciiDoc roles, and the shapes of the status changes. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed. Status values stay in English in every language.

## Contents

1. [Page](#1-page)
2. [ADR block](#2-adr-block)
3. [Status changes](#3-status-changes)
4. [Open points in an ADR](#4-open-points-in-an-adr)
5. [Subsystem documentation](#5-subsystem-documentation)
6. [Chapter 4 Approach](#6-chapter-4-approach)
7. [ADR pages](#7-adr-pages)

## 1. Page

- Keep the page's chapter 9 heading and its anchor `section-design-decisions` as written.
- Each ADR is a heading **one level below the chapter heading** (`###` under `##` on a plain page, `==` under `=` under Antora); a level is never skipped. In adopted documentation, follow the level the existing ADRs use.
- ADRs stand in id order, a new ADR last. The chapter holds nothing else besides the help comment: no intro sentence, no index table of ADRs.
- **With an ADR folder** (`adr_pages` in `arc42.yml`), each ADR is a page of its own and the chapter 9 page is their index: section 7. Never add an ADR sub-heading to the chapter 9 page then.
- **Ids.** `ADR-<nn>` with at least two digits, anchor `adr-<nn>`. An adopted chapter keeps its own prefix and width (`SYS-014` continues with `SYS-015`); its anchor is the id in lower case. The next free id is the highest ADR id present plus one, superseded, deprecated and rejected ADRs included.
- **Field rows** in the order of `adr-templates.md` section 2: Status, Superseded by, Date, Winning goal, Deviates from, Work items. Leave a row out when it is empty; never write a row with an empty value or an Open point in it (the check reads every row; an unknown Winning goal or Date is left out). When a write changes an existing ADR's rows (a status change, a supersede), it also puts that ADR's rows into this order and drops its empty rows; the body stays as it is.

## 2. ADR block

Markdown carries no presentation markup:

```markdown
<a id="adr-05"></a>
### ADR-05 Confirm orders from the provider's webhook, never from the browser redirect

| | |
|---|---|
| label:adr.status | proposed |
| label:adr.date | 2026-12-03 |
| label:adr.winning-goal | [QG-04](01-introduction-and-goals.md#qg-04) |
| label:adr.work-items | [SHOP-212](https://shopco.atlassian.net/browse/SHOP-212), #88 |

<body of the effective template>
```

AsciiDoc always carries the presentation roles, whatever `site.presentation` says: the anchor and `arc42-entry arc42-adr` on the heading's attribute line, `arc42-fields` on the field list, and the Status word as a chip. A reason stays outside the chip.

```asciidoc
[#adr-05.arc42-entry.arc42-adr]
=== ADR-05 Confirm orders from the provider's webhook, never from the browser redirect

[horizontal.arc42-fields]
label:adr.status:: [.arc42-status.status-proposed]#proposed#
label:adr.date:: 2026-12-03
label:adr.winning-goal:: xref:01-introduction-and-goals.adoc#qg-04[QG-04]
label:adr.work-items:: https://shopco.atlassian.net/browse/SHOP-212[SHOP-212], #88

<body of the effective template>
```

The chip's value class is the status word: `status-proposed`, `status-accepted`, `status-rejected`, `status-superseded`, `status-deprecated`. A rejected ADR: `label:adr.status:: [.arc42-status.status-rejected]#rejected#: <one-line reason>`. An adopted ADR anchored as `[[sys-014]]` keeps that anchor; the first time you write the ADR, put the roles beside it (`[#sys-014.arc42-entry.arc42-adr]`). An adopted ADR anchored otherwise (`[[db-choice]]`) gets the fixed anchor and keeps its own as an alias, inline at the start of the title, never as a second block anchor line ("An alias on a heading" in `skill-behaviour.md`).

Links follow the setup (`companion/skill-behaviour.md`, Write by the conventions): within the page `<<adr-03,ADR-03>>` or `[ADR-03](#adr-03)`; to another page of the unit by relative link; under Antora by `xref:`.

**Work items.** Each entry is a link to a full `http` or `https` URL, or a short reference whose prefix the unit's effective `trackers` names (the record's `trackers:`; a subsystem inherits its system's map and overrides per prefix). An entry with an unknown prefix is written as a full link instead, or left out (CR-LNK-10). The row never says whether an item is done.

## 3. Status changes

Every status change sets Date to the day of the change: today's, or the one the architect gives.

**Accept or reject** a `proposed` ADR: only the Status and Date rows change.

**Deprecate** an `accepted` ADR: Status `deprecated` and Date; the body stays.

**Amend** an `accepted` ADR (no status change): an Open point in its body is replaced by the fact the architect gave, in its place; the Status, the Date and every other word stay.

**Supersede**, in one write: the new ADR, whose body starts with "Supersedes [ADR-03](#adr-03)." (AsciiDoc `Supersedes <<adr-03,ADR-03>>.`), and on the old ADR the Status `superseded`, the Superseded by row and the Date. Nothing else of the old ADR changes.

```markdown
<a id="adr-03"></a>
### ADR-03 Charge cards only through the provider's hosted payment page

| | |
|---|---|
| label:adr.status | superseded |
| label:adr.superseded-by | [ADR-09](#adr-09) |
| label:adr.date | 2026-12-04 |
| label:adr.winning-goal | [QG-04](01-introduction-and-goals.md#qg-04) |

<body as it was>
```

```asciidoc
[#adr-03.arc42-entry.arc42-adr]
=== ADR-03 Charge cards only through the provider's hosted payment page

[horizontal.arc42-fields]
label:adr.status:: [.arc42-status.status-superseded]#superseded#
label:adr.superseded-by:: <<adr-09,ADR-09>>
label:adr.date:: 2026-12-04
label:adr.winning-goal:: xref:01-introduction-and-goals.adoc#qg-04[QG-04]

<body as it was>
```

## 4. Open points in an ADR

A body part the architect cannot supply is an Open point in that part's place, never a plausible text. In the plugin templates it follows the part's lead word:

```markdown
**Context.** <!-- arc42:todo --> Open point: which goal forces the split into services is not decided.
```

```asciidoc
// arc42:todo
*Context.* Open point: which goal forces the split into services is not decided.
```

**A rejected option whose reason is missing** keeps its list item: the item keeps its own text, and the Open point follows it after a dash, the same visible text in both formats. In Markdown the marker stands inline before it; in AsciiDoc the comment line stands directly above the item, with no blank line, so the list continues:

```markdown
- *Nightly batch export* — <!-- arc42:todo --> Open point: why it was rejected.
```

```asciidoc
// arc42:todo
* _Nightly batch export_ — Open point: why it was rejected.
```

**A Decision with no stated force** (1.2 holds no ranked goal and the architect names no force, SKILL.md Create step 2): the Decision part keeps what is chosen, and the Open point stands on its own line under it (`companion/skill-behaviour.md`, Open point):

```markdown
**Decision.** Chosen: confirm from the webhook.

<!-- arc42:todo -->
Open point: which force drives this choice is not stated.
```

```asciidoc
*Decision.* Chosen: confirm from the webhook.

// arc42:todo
Open point: which force drives this choice is not stated.
```

An option the architect has not named is not listed; when the options were never compared, the Considered options part is an Open point ("which options besides the webhook were considered is not decided"). Status still follows the architect's word: a decided ADR is `accepted` with its Open points, and a later answer settles them in place as an amendment that keeps its Status and Date (SKILL.md, Update, amend); an answer that changes what was decided needs a superseding ADR. The first sentence of `default` states only what is decided; while the Decision is open, leave the first sentence out.

## 5. Subsystem documentation

A subsystem's chapter 9 holds only decisions whose scope is this subsystem. A deviation ADR carries the Deviates from row, linking the System documentation's item (constraint, concept or ADR) by its cross-repository link, and its Context names what it deviates from and why. The ADR template is the subsystem's own `adr_template`, else the system's (`adr-templates.md` section 1).

## 6. Chapter 4 Approach

Chapter 4 is a map: one block per **Approach**, each a link from the goals and constraints it serves to where its detail lives (chapter 5, 8 or 9). The headings are the overview.

### Page

- Keep the page's chapter 4 heading and its anchor `section-solution-strategy` as written. The chapter holds nothing else besides the help comment: no intro sentence, no summary table, no table of technologies.
- Each Approach is a heading one level below the chapter heading, or at the level the existing Approaches use.
- **Order:** by the best-ranked goal served (rank 1 first), then by id; Approaches that serve only constraints come last. A write that adds an Approach puts it at its place in this order.
- **Ids.** `SA-<nn>` with at least two digits, anchor `sa-<nn>`. Never renamed, never reused: the next free id is the highest SA id present plus one, wherever it stands in the order.

### Approach block

1. **Heading:** `SA-<nn> <the approach in a few words>`, with the anchor `sa-<nn>`.
2. **Why:** the first paragraph, one sentence naming the mechanism: what the system does, so that the goal holds. Never a sentence copied from an ADR (CR-SOL-09 reads runs of 8 words).
3. **Field line**, one line, the two fields separated by ` · `:
   - `label:approach.serves`: links to the QG ids of 1.2 and the CON ids of chapter 2, with the goal's or constraint's name as link text. Only ids that exist.
   - `label:approach.details`: links into chapter 5 (`bb-<key>`), chapter 8 (`concept-<slug>`) or chapter 9 (`adr-<nn>`). An ADR link's text is the ADR id; a block's or concept's is its name. After an ADR link whose Status is not `accepted`, write its Status word: `proposed`, `rejected` (never its reason), `superseded` or `deprecated`; after an `accepted` ADR, nothing.

Markdown carries no presentation markup:

```markdown
<a id="sa-01"></a>
### SA-01 Charge cards only through the payment provider's hosted page

Card data goes from the customer's browser straight to the provider, so no shop component ever stores or sees a card number.

*label:approach.serves*: [Secure payment data](01-introduction-and-goals.md#qg-04) · *label:approach.details*: [ADR-03](09-architecture-decisions.md#adr-03), [Payment](05-building-block-view.md#bb-payment)
```

AsciiDoc always carries the roles: the anchor and `arc42-entry arc42-approach` on the heading's attribute line, `arc42-fieldline` on the field line. The shown status word is plain text, not a chip.

```asciidoc
[#sa-02.arc42-entry.arc42-approach]
=== SA-02 Confirm orders from the provider's webhook, never from the browser redirect

A lost redirect then delays nothing: the order is confirmed when the provider reports the payment.

[.arc42-fieldline]
_label:approach.serves_: xref:01-introduction-and-goals.adoc#qg-02[Availability] · _label:approach.details_: xref:09-architecture-decisions.adoc#adr-05[ADR-05] proposed
```

Links follow the setup as for ADRs: relative links on a plain site, `xref:` under Antora (`xref:index.adoc#qg-04[Secure payment data]`). In a Subsystem documentation, a goal or constraint of the System documentation is linked by its cross-repository link.

### Open points and homeless Approaches

- A Why the architect cannot state yet is an Open point in its place, on its own line under the heading (Markdown `<!-- arc42:todo -->` then `Open point: <what is not decided>.`; AsciiDoc `// arc42:todo` above the line). The field line still follows.
- An Approach with no home in chapter 5, 8 or 9 is not written as a block. Propose a `proposed` ADR for it first (Create step 2), then the Approach linking that ADR with `proposed`. When the architect declines the ADR, write one Open point line at the end of chapter 4 ("Open point: where the detail of <approach> lives is not decided."), also when chapter 4 holds no Approach block yet: a chapter whose only content is Open points is in plugin form.

### Changes that follow an ADR

- **Status change** of a linked ADR: in the same write, the word after its link in every Approach becomes the new Status word, or goes when the ADR is now `accepted`.
- **Supersede:** in the same write, every *Details* link to the old ADR is re-pointed to the new one, with the new ADR's Status word when it is not `accepted`; when the new ADR has another Winning goal, the *Serves* field gains it (CR-SOL-07). The Approach's Why is asked again only when the new decision makes it false.
- **Deprecate or reject** an ADR an Approach links: the Approach either links its replacement or is asked about in the closing pass (CR-SOL-06). An Approach is removed only when the architect drops it.

## 7. ADR pages

When `arc42.yml` holds `adr_pages`, chapter 9 keeps one ADR per **ADR page** in the **ADR folder** it names: a folder relative to the unit folder on a plain Site (it may sit anywhere in the unit's repository, such as `../../doc/adr`), under Antora a module of the unit's component (`adr`, its pages in `modules/adr/pages/`) or a folder inside one, written `<module>/<folder>` (`ROOT/adr`, its pages in `modules/ROOT/pages/adr/`; the first part is always the module). The folder's subfolders are not read. The chapter 9 page is the index.

- **Which pages are ADRs.** A page of the folder whose file name starts with a number, whose title carries an ADR id, or that the chapter 9 page links. A README, index or template page without a number, an id or a link is not one; the custom ADR template file never is.
- **Form.** The page title is the ADR heading of section 1 at the page's top level (`#` in Markdown, `=` under Antora), with the fixed anchor `adr-<nn>` on it (in AsciiDoc on the title's attribute line with the roles of section 2: `[#adr-07.arc42-entry.arc42-adr]`); the field rows follow right under the title, then the body. Under Antora the anchor on a page title does not render, and a link to it still opens the page.

  ```markdown
  <a id="adr-07"></a>
  # ADR-07 Stop every pump on any Pod fault

  | | |
  |---|---|
  | label:adr.status | accepted |
  | label:adr.winning-goal | [QG-01](../01-introduction-and-goals.md#qg-01) |

  <body of the effective template>
  ```

- **File name.** The pattern of the pages already there: the next number at the folder's width and a slug of the title (`0007-use-postgresql.md` → `0008-cache-prices-for-one-minute.md`). In an empty folder: `<id in lower case>-<slug>`, such as `adr-08-charge-cards-through-the-hosted-page.adoc`. The id itself follows section 1 (the next free id over the chapter 9 page and every ADR page).
- **Links.** A link to an ADR is always `<page>#adr-<n>`, the anchor being the id in lower case, also from chapter 4 and from another ADR page (relative to the linking page: `adr/0005-….md#adr-05` from chapter 9 or 4, `0005-….md#adr-05` from a page beside it; under Antora the ADR page's page id as seen from the linking page: from a page in the same module `xref:<folder>/<page>.adoc#adr-05[…]` (`xref:adr/0005-….adoc#adr-05[…]` for `ROOT/adr`), from another module `xref:<module>:<folder>/<page>.adoc#adr-05[…]`, the `<folder>/` part left out for a bare module name, as `skill-behaviour.md` (Write by the conventions) renders a link to another module). *Superseded by* names the id, as on the chapter 9 page.
- **The index.** The chapter 9 page links every ADR page (CR-LNK-12), in id order, as a list or a table; a new ADR's link goes in its place by id. A status word may follow a link; when it does, it is the ADR's Status (CR-SOL-04), and a status change updates it in the same write.

  ```markdown
  - [ADR-07 Stop every pump on any Pod fault](adr/adr-07-stop-every-pump-on-any-pod-fault.md#adr-07)
  - [ADR-08 Charge cards through the hosted page](adr/adr-08-charge-cards-through-the-hosted-page.md#adr-08) proposed
  ```

- **Navigation (Antora).** When the navigation file of the ADR folder's module lists the ADR pages, a new ADR page gets its entry beside them, in id order, in the same write. Otherwise no navigation file changes.
- **One write per ADR:** the new page, its index link and, under Antora when the navigation file lists the ADR pages, its navigation entry; otherwise no navigation file changes. A status change or a supersede changes the ADR pages concerned and the status words on the index.
- **Not in plugin form** (CR-SET-06, Sharpen's restructure-only first write, no wording changed):
  - a title without an ADR id gets the id from the file-name number at that number's width (`0007-use-postgresql.md` → `ADR-0007 Use PostgreSQL`); when the numbers are dates (eight digits, `yyyymmdd`), propose ids numbered in date order (`ADR-01`, `ADR-02`, …; ties by file name);
  - fields in another form (Antora page attributes such as `:adr-status:`, YAML front matter, an adr-tools `## Status` section) move into the field rows under the title; the front matter or attributes that only carried them go, other keys stay;
  - a site part that renders the old fields (a header partial reading `:adr-status:`) is not changed: it goes to `user` in the hand-off.
- **Layout.** Moving ADRs between the chapter 9 page and an ADR folder changes every ADR URL and is out of scope; `arc42-setup` sets `adr_pages` only while chapter 9 holds no ADR.
