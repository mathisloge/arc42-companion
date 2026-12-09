# Chapter 11 form

The strict form of a Risk item as `arc42-risks` writes it, risk or debt alike. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed. Kind, Priority and Status values stay in English in every language.

## Contents

1. [Page](#1-page)
2. [Risk item block](#2-risk-item-block)
3. [Status changes](#3-status-changes)
4. [Open points in a Risk item](#4-open-points-in-a-risk-item)
5. [Restructure in Sharpen](#5-restructure-in-sharpen)
6. [Subsystem documentation](#6-subsystem-documentation)

## 1. Page

- Keep the page's chapter 11 heading and its anchor `section-technical-risks` as written.
- Each Risk item is a heading **one level below the chapter heading** (`###` under `##` on a plain page, `==` under `=` under Antora); a level is never skipped. In adopted documentation, follow the level the existing items use.
- **Order:** items that are not `closed` by Priority (`high`, `medium`, `low`), then by id; then every `closed` item. A new or changed item goes to its place in this order (CR-RSK-04). The chapter holds nothing else besides the help comment: no intro sentence, no index table of risks.
- **Ids.** `RISK-<nn>` with at least two digits, anchor `risk-<nn>`. The next free id is the highest RISK id present plus one, `closed` items included. An id never changes and is never reused (CR-RSK-01).
- **Field rows** in this order: `label:risk.kind`, `label:risk.priority`, `label:risk.status`, `label:risk.source`, `label:risk.work-items`. Kind, Priority and Status are always written. Leave Source out when the item comes from no chapter 3, 9 or 10 item, and Work items when no work is tracked; never write an empty row, and never an Open point in a row (the check reads every row).

## 2. Risk item block

The heading is the id and what might go wrong, or what is broken, in one line. Below the fields: the cause as the first paragraph, then the Consequence and the Measure, each opening with its bold Label as lead word.

Markdown carries no presentation markup:

```markdown
<a id="risk-01"></a>
### RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

| | |
|---|---|
| label:risk.kind | risk |
| label:risk.priority | high |
| label:risk.status | open |
| label:risk.source | [Card payment](03-context-and-scope.md#if-card-payment) |
| label:risk.work-items | [SHOP-88](https://example.atlassian.net/browse/SHOP-88) |

Ordering acknowledges the provider's webhook before it stores the result, and a deploy restarts Ordering several times a day.

**label:risk.consequence.** A paid order stays open, and the customer pays a second time, which breaks [Availability](01-introduction-and-goals.md#qg-02) for the checkout.

**label:risk.measure.** Store each webhook before acknowledging it. Owner: Ordering team.
```

AsciiDoc always carries the presentation roles, whatever `site.presentation` says: the anchor and `arc42-entry arc42-risk` on the heading's attribute line, `arc42-fields` on the field list, and the Kind, Priority and Status words as chips. A reason stays outside the chip.

```asciidoc
[#risk-01.arc42-entry.arc42-risk]
=== RISK-01 Paid orders stay unconfirmed when Ordering restarts during a webhook

[horizontal.arc42-fields]
label:risk.kind:: [.arc42-kind.kind-risk]#risk#
label:risk.priority:: [.arc42-priority.priority-high]#high#
label:risk.status:: [.arc42-status.status-open]#open#
label:risk.source:: xref:03-context-and-scope.adoc#if-card-payment[Card payment]
label:risk.work-items:: https://example.atlassian.net/browse/SHOP-88[SHOP-88]

Ordering acknowledges the provider's webhook before it stores the result, and a deploy restarts Ordering several times a day.

*label:risk.consequence.* A paid order stays open, and the customer pays a second time, which breaks xref:01-introduction-and-goals.adoc#qg-02[Availability] for the checkout.

*label:risk.measure.* Store each webhook before acknowledging it. Owner: Ordering team.
```

Chip value classes are the field name and the word: `kind-risk`, `kind-debt`; `priority-high`, `priority-medium`, `priority-low`; `status-open`, `status-mitigated`, `status-accepted`, `status-occurred`, `status-closed`. An adopted item anchored as `[[risk-03]]` keeps that anchor; the first time you write the item, put the roles beside it (`[#risk-03.arc42-entry.arc42-risk]`). An adopted item anchored otherwise (`[[legacy-db]]`) gets the fixed anchor and keeps its own as an alias, inline at the start of the title, never as a second block anchor line ("An alias on a heading" in `skill-behaviour.md`).

- **Cause:** one or two sentences naming the block, interface, person's role or node of this system and what makes it fragile here.
- **Consequence:** what happens when the risk occurs (or, for debt, what goes wrong while it waits), linking the quality goal (`qg-<n>`) or the Stakeholder (`sh-<id>`) it hits.
- **Measure:** what is done about it, ending with `Owner: <role or team>`. For an `accepted` item the measure may be "None beyond <the reason>", still with its owner, who decided to accept it.
- **Source:** a link to the chapter 3 interface or partner, the chapter 9 ADR or the chapter 10 scenario the item comes from; a debt item that follows an `occurred` risk links that risk's `risk-<n>` anchor. Never an ADR whose Status is `superseded` (link the ADR that superseded it), never another chapter (CR-RSK-03). Link it; never restate what the source says.
- **Work items:** each entry a link to a full `http` or `https` URL, or a short reference whose prefix the unit's effective `trackers` names (the record's `trackers:`; a subsystem inherits its system's map and overrides per prefix). An entry with an unknown prefix is written as a full link instead, or left out (CR-LNK-10). The row never says whether an item is done.

Links follow the setup (`companion/skill-behaviour.md`, Write by the conventions): within the page `<<risk-01,RISK-01>>` or `[RISK-01](#risk-01)`; to another page of the unit by relative link; under Antora by `xref:`.

## 3. Status changes

Only the Status row changes, plus the moves named here; the cause, Consequence and Measure stay unless the user changes them.

- **mitigated:** the measure is done and the risk is smaller. Status `mitigated`. When the architect also changes the Priority, the item moves to its new place.
- **accepted:** `accepted: <reason>`, the reason from the architect, outside the chip in AsciiDoc: `label:risk.status:: [.arc42-status.status-accepted]#accepted#: the provider's SLA covers it`.
- **occurred:** Status `occurred`. Propose the `debt` item that follows it, with the next free id and its Source linking the risk: `| label:risk.source | [RISK-01](#risk-01) |`.
- **closed:** Status `closed`; the item moves to the end of the chapter, after every other `closed` item, and stays there as a tombstone. Never delete it.

## 4. Open points in a Risk item

A cause, Consequence or Measure the architect cannot supply is an Open point in its place, never a plausible text:

```markdown
<!-- arc42:todo -->
Open point: which part of the checkout only one person knows is not decided.

**label:risk.consequence.** <!-- arc42:todo --> Open point: which goal a lost signing key hits is not decided.

**label:risk.measure.** <!-- arc42:todo --> Open point: who owns rotating the signing key is not decided.
```

```asciidoc
// arc42:todo
Open point: which part of the checkout only one person knows is not decided.

// arc42:todo
*label:risk.consequence.* Open point: which goal a lost signing key hits is not decided.
```

A measure without an owner is an Open point that keeps the measure's fact: "Open point: who owns storing each webhook before acknowledging it is not decided." Kind, Priority and Status are never Open points: ask them again at the end of the item. An unknown Source or Work items row is left out.

## 5. Restructure in Sharpen

A chapter 11 that is not in plugin form (CR-SET-06: no `risk-<n>` anchor) is first restructured in one write that changes no wording: each risk becomes an item with its heading and anchor, the next free id for each, the field rows filled from what the text already says, the rest of its text kept as written below the fields, and the items ordered by Priority. A field the text does not state (often Priority or Kind) is asked in the same round as a numbered proposal before the write, never guessed.

## 6. Subsystem documentation

A subsystem's chapter 11 holds only local risks: risks whose cause and consequence stay inside this subsystem. A risk that affects the whole system or a level-1 interface goes into the hand-off for the System documentation's `arc42-risks`. Ids are the subsystem's own; a local item may link the System documentation's item it relates to by its cross-repository link in its cause, never in Source.
