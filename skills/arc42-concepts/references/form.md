# Chapter 8 form

The strict form of a Concept as `arc42-concepts` writes it. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed.

## Contents

1. [Page](#1-page)
2. [Concept block](#2-concept-block)
3. [Open points in a Concept](#3-open-points-in-a-concept)
4. [Domain model](#4-domain-model)
5. [Ids, aliases and removal](#5-ids-aliases-and-removal)
6. [Restructure in Sharpen](#6-restructure-in-sharpen)
7. [Subsystem documentation](#7-subsystem-documentation)

## 1. Page

- Keep the page's chapter 8 heading and its anchor `section-concepts` as written.
- Each Concept is a heading **one level below the heading that holds it**: the chapter heading (`###` under `##` on a plain page, `==` under `=` under Antora), or a category heading when concepts are grouped; a level is never skipped. In adopted documentation, follow the level the existing concepts use.
- **Order:** the order the concepts were written in; a new concept goes last. The chapter holds nothing else besides the help comment: no intro sentence, no index table of concepts.
- **Grouping** only above about seven concepts: one heading per arc42 category (`references/arc42/en/concept-topics.md`) between the chapter heading and its concepts, only the categories that hold a concept, the concepts one level deeper. Never an empty group. Regrouping is one write that moves concepts and changes no wording.

## 2. Concept block

In this order: the heading with its anchor; the rule as the first paragraph; the Why paragraph and the Limits paragraph, each opening with its bold Label as lead word; the field line.

Markdown carries no presentation markup:

```markdown
<a id="concept-idempotent-payment-calls"></a>
### Idempotent payment calls

Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.

**label:concept.why.** The provider retries webhooks and our client retries timeouts, so the same payment can be requested twice.

**label:concept.limits.** Refunds are not idempotent at the provider; they go through the manual refund flow.

*label:concept.applies-to*: [Payment](05-building-block-view.md#bb-payment), [Ordering](05-building-block-view.md#bb-ordering) · *label:concept.code*: [provider client](../../services/payment/src/provider-client.ts)
```

AsciiDoc always carries the presentation roles, whatever `site.presentation` says: the anchor and `arc42-entry arc42-concept` on the heading's attribute line, and `arc42-fieldline` on the field line.

```asciidoc
[#concept-idempotent-payment-calls.arc42-entry.arc42-concept]
=== Idempotent payment calls

Every call to the payment provider carries the order id as its idempotency key, and a retry reuses the key.

*label:concept.why.* The provider retries webhooks and our client retries timeouts, so the same payment can be requested twice.

*label:concept.limits.* Refunds are not idempotent at the provider; they go through the manual refund flow.

[.arc42-fieldline]
_label:concept.applies-to_: xref:05-building-block-view.adoc#bb-payment[Payment], xref:05-building-block-view.adoc#bb-ordering[Ordering] · _label:concept.code_: https://github.com/example/shop/blob/main/services/payment/src/provider-client.ts[provider client]
```

- **Heading:** the concept's name as a noun phrase that names the rule ("Idempotent payment calls"), never an arc42 topic alone ("Logging", "Security").
- **Rule:** one to three sentences on what a developer of this system does: the trigger, the action, the value or key it uses. It must be false for another system.
- **Why:** the force in this system that makes the rule necessary: a partner's behaviour, a goal, an ADR consequence, a defect history. Link the source (`qg-<n>`, `adr-<n>`, `qs-<n>`, a partner) and write only what it does not say; a sentence of the source reworded is Boilerplate.
- **Limits:** where the rule stops working and what is done there instead. A rule with no Limits and nothing to explain is a decision (SKILL.md, the boundary).
- **Field line**, the two fields separated by ` · ` (a space, a middle dot, a space):
  - `label:concept.applies-to` (always written): links to the `bb-` anchors of the blocks that follow the rule, comma-separated, or the Label `label:concept.whole-system` alone. Never a free name ("backend services"): CR-CPT-02.
  - `label:concept.code` (optional): one link to an example in the code. Leave the field and its separator out when there is none. A short snippet (at most about ten lines, showing the rule) goes in a code block under the field line; pasted configuration is Boilerplate (CR-BP-07).

Links follow the setup (`companion/skill-behaviour.md`, Write by the conventions): to another page of the unit by relative link; under Antora by `xref:`; a code link is a path relative to the page in plain Markdown, a forge URL on the default branch in AsciiDoc.

## 3. Open points in a Concept

A rule, Why or Limits the architect cannot supply is an Open point in its place, never a plausible text:

```markdown
**label:concept.limits.** <!-- arc42:todo --> Open point: what is done for refunds, which the provider does not deduplicate, is not decided.
```

```asciidoc
// arc42:todo
*label:concept.limits.* Open point: what is done for refunds, which the provider does not deduplicate, is not decided.
```

A missing rule is a marker line and its visible line as the first paragraph. The Applies to field is never an Open point: a concept whose blocks are unknown is not written yet. An unknown Code field is left out.

## 4. Domain model

An optional concept with the fixed name and anchor `concept-domain-model` (heading `Domain model`, in the unit's language). Its rule paragraph says what the model fixes that no single block says (which objects exist across blocks, their multiplicities, who changes them). Then one D2 diagram, then Why, Limits and the field line as in section 2.

```d2
customer: "Customer" { class: actor }
order: "Order\nwhat the customer buys" { class: block }
payment: "Payment\none attempt to charge" { class: block }
customer -> order: "places" { class: flow }
order -> payment: "is paid by (at most one open)" { class: key }
```

- **Labels are chapter 12 terms.** The first line of every shape's label is a term of the unit's chapter 12 (in a subsystem, or of the System documentation's), spelled as there (CR-CPT-03). A second line may say the element's job in a few words. Never a class name (`OrderEntity`), a table name or a term chapter 12 does not define.
- **Definitions stay in chapter 12.** The rule paragraph and the edges say how the terms relate; they never define a term again.
- Edges carry verb phrases with multiplicities where they matter; classes come from the style file only (`companion/d2-practice.md`).
- In Markdown the fence carries the style between `# arc42:style begin` and `# arc42:style end` (the run command's `d2 <page>` refreshes it); in AsciiDoc the block includes the style file, `[d2,domain-model]`.
- The legend link line (`label:diagram.notation`) stands under the diagram, as for every diagram.

## 5. Ids, aliases and removal

- The anchor is `concept-<slug>`, the slug the readable kebab-case form of the name, fixed when the concept is first written. A renamed concept keeps its anchor; the heading text changes only.
- **Rename, merge, split:** the surviving concept keeps its own anchor first, and every old anchor follows it as an alias, forever: a second `<a id="concept-<old>"></a>` line above the heading in Markdown; in AsciiDoc an inline anchor at the start of the title, `=== [[concept-<old>]]Retries`, never a second block anchor line (Asciidoctor renders only the last block anchor, so the fixed one would disappear: CR-LNK-11). An alias is never reused for a new concept (CR-CPT-01).
- **Remove:** an unused concept is deleted, never marked Not applicable. Its anchor moves as an alias to the concept that takes over its role; when none does, the links to it go to their page owners in the hand-off.
- An adopted concept anchored otherwise keeps that anchor as an alias the first time you write it: in AsciiDoc the block anchor `[[logging]]` moves inline into the title (`=== [[logging]]Logging` under `[[concept-logging]]`), in Markdown its line stays below the fixed one. A concept heading with no explicit id keeps its generated id inline ("An alias on a heading" in `skill-behaviour.md`).

## 6. Restructure in Sharpen

A chapter 8 that is not in plugin form (CR-SET-06: no `concept-` anchor) is first restructured in one write that changes no wording: each existing sub-section becomes a concept with its fixed anchor (the slug of its current heading) and its heading kept, its text kept as written below the heading, and the field line added only where the text already names the blocks. A sub-section that is only a topic heading with general advice is kept as found and taken into the candidate round as a candidate to sharpen or drop. Then each concept is refined, its current text quoted.

## 7. Subsystem documentation

A subsystem's chapter 8 holds only local concepts: rules that several blocks of this subsystem follow. A system concept is linked, never restated: one sentence in the local concept that relies on it, linking its `concept-` anchor in the System documentation by its cross-repository link. Chapter 8 may also hold only such links, one line each with what is local: `- [Idempotent payment calls](<link to concept-idempotent-payment-calls>): Payment's retry job reuses the order id.` With or without local concepts beside them, the chapter is in plugin form. A deviation from a system concept is a local ADR with *Deviates from*, handed to `arc42-decisions`. A local concept that looks system-wide goes into the hand-off for the System documentation.
