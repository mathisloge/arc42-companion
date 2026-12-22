# Chapter 6 Runtime View

How the elements of chapters 3 and 5 work together at run time, shown only for the few **Runtime scenarios** worth a diagram: the ones with a risk, a ranked goal or a surprise in them. A scenario for every use case is an anti-pattern. Load this file when chapter 6 is touched.

## 1. The form

Under the chapter heading (`label:chapter.6`, anchor `section-runtime-view`) stands one entry per selected scenario, in the order the architect chose. Nothing else is required.

**A scenario entry** is a heading one level below the chapter heading, `RS-<n> <scenario>`, with the anchor `rs-<n>`, then, in this order:

| Part | Label | Strict | Holds |
|---|---|---|---|
| *Why kept* | `runtime.why-kept` | yes | the criterion it was selected by, or the QG or QS ids it shows, linked: true for this scenario, false for the others |
| sequence diagram | — | yes | one D2 `layout: sequence` board (diagram id `runtime-<short name>`), with the Notation line under it |
| steps | — | no | a numbered list, only for what the diagram cannot show (a retry count, a timeout rule, data kept between messages) |
| partial-scenario note | — | no | one line naming what the scenario leaves out, when it shows only part of a flow |

`<n>` has at least two digits; the next id is the highest RS id of chapter 6 plus one. An adopted chapter keeps its own width (`RS-3` continues with `RS-4`).

**The sequence diagram** follows `d2-practice.md` section 6:

- the board itself is the sequence: `layout: sequence` at its top, no container around it, because the heading already names the scenario;
- **actors are element keys of chapters 3 and 5 only**: a `cp-` or `bb-` anchor of the unit, or a shape of the context diagram (the subject, for a scenario at context level). Each actor copies its key, label and class exactly as its home diagram writes them (`"Payment provider\nsettles card payments"`, not `"Payment provider"`), because one key has one label in the unit (CR-STY-14) and an unknown key is a warning (CR-VIEW-04). A bare name stays a bare name; fixing it is a change of its home chapter. Actors are declared first, in reading order. Two instances of one element (two members in a race) share one lifeline; the message labels tell them apart;
- one level per scenario: level-1 blocks with partners, or the blocks of one whitebox; never a block next to its own inner parts;
- the first message is the **Trigger**; every message is `->` with a verb phrase in its direction, a reply its own message back; the technology in parentheses only when the architect named or confirmed it. The first message that crosses a named interface names it after `via`, as its row in chapter 3 or 5 writes it (CR-VIEW-16): `"requests card payment via Card payment (REST)"`; later messages, replies and callbacks do not repeat it. Actors have no ports;
- a self-message (`booking -> booking: "locks the slot"`) only for a step the scenario turns on;
- an **Error variant** is a group with `shape: edge-group`, labelled with its condition, with no class (`declined: "payment declined" { shape: edge-group; … }`); alternatives are the branches of one group (`d2-practice.md` section 6);
- an annotation, only on a fact the page states (SKILL.md "Diagrams"): here in the scenario's heading, its *Why kept* or a step;
- no prose that walks through the messages (CR-BP-06): what the diagram shows is not written again.

Markdown:

````markdown
<a id="section-runtime-view"></a>
## Runtime View

<a id="rs-01"></a>
### RS-01 Checkout when the provider's webhook arrives late

| | |
|---|---|
| Why kept | Shows how [QG-02](01-introduction-and-goals.md#qg-02) holds while the provider is slow ([QS-03](10-quality-requirements.md#qs-03)). |

```d2
# arc42:style begin
…
# arc42:style end
layout: sequence
customer: "Customer\nbuys goods" { class: actor }
ordering: "Ordering\ntakes and tracks orders" { class: block }
payment: "Payment\ntakes card payments" { class: block }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> ordering: "submits order via Storefront (HTTPS)"
ordering -> payment: "requests payment via Order payment (REST)"
payment -> payment-provider: "creates hosted payment via Card payment (REST)"
payment-provider -> payment: "reports result (webhook, up to 10 min late)"
payment -> ordering: "confirms payment"
ordering -> customer: "sends receipt"
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

Leaves out the refund path; see RS-02.
````

AsciiDoc (plain: include the style file by its relative path; Antora: `include::partial$<style partial>[]`). Each scenario carries its presentation roles:

```asciidoc
[#rs-01.arc42-entry.arc42-runtime]
=== RS-01 Checkout when the provider's webhook arrives late

[horizontal.arc42-fields]
Why kept:: Shows how xref:index.adoc#qg-02[QG-02] holds while the provider is slow (xref:quality-requirements.adoc#qs-03[QS-03]).

[d2,runtime-late-webhook]
----
include::diagram-style.d2[]
layout: sequence
customer: "Customer\nbuys goods" { class: actor }
…
----

Notation: xref:index.adoc#section-documentation-conventions[Documentation Conventions]
```

With the Diagram bridge on, the diagram sits inside the `arc42:d2` markers of SKILL.md "Diagrams".

## 2. Structure round questions

Settled in the round: **the selection** — which scenarios, by which named criterion, in which order — and their RS ids. Nothing is written to the page in this round; each scenario is written when it is refined.

1. **Transcribe** the architect's intake (SKILL.md step 1: the flows they have in mind, a sketch of one, or a list) into a numbered candidate list, one line each: the flow in the architect's words and the elements it touches, by their keys. A participant the architect names that has no key in chapters 3 or 5 is a question ("Is *the PSP* the Payment provider of chapter 3?"), never a new key.
2. **The whole:**
   1. **Candidates**, each with its source, after the architect's own: a ranked goal of 1.2 or a scenario of chapter 10 a flow shows; a risk of chapter 11; an ADR of chapter 9 whose consequence shows at run time; the `key` edge of the context diagram; in brownfield, an end-to-end test and the flow it walks through.
   2. **The criterion**: ask the architect to pick a few by one named criterion each: **risk** (where it breaks or is slow), **importance** (the flow the system exists for, or a ranked goal), **surprise** (what a newcomer would get wrong). Propose the pick and its criterion; a candidate no criterion holds is dropped, and a list of every use case is the anti-pattern.
   3. **The order** of the picked scenarios and their ids (`RS-01` up, after the ids already written).
3. **Brownfield differences:** a flow the architect describes that the evidence contradicts (an end-to-end test that calls the blocks in another order, a queue the description lacks), with its file and the question which one is intended. Never correct a flow from the code silently.

## 3. The Entry and its Refinement order

One Runtime scenario is one Entry. The scenarios are refined in the selection's order (not by edge count). Its stages, one per message:

1. **Why kept**: the criterion it was picked by, written as the fact behind it, with the QG or QS ids it shows linked. "An important flow" fails the swap test: challenge once (SKILL.md step 3). Question: "Why does <scenario> belong in the runtime view?"
2. **Trigger**: who starts it and with which message: the first message of the diagram. Question: "What starts <scenario>?"
3. **Sequence**: the messages after the trigger, from the architect's words or sketch. Transcribe them into the diagram, write the scenario into the page, unstaged (heading, anchor, *Why kept*, diagram, Notation line; in the workspace fallback, into the page's copy, as SKILL.md step 2 says), run the loop of `d2-practice.md` section 9 (`d2`, `d2 read-back`, `d2 preview`, and read the PNG), and show the counts and one line per message, with the preview linked. Each answer changes the same unstaged page; a rejected transcription is put back with `git restore`. The scenario's Write review comes after its last stage. A message without words or direction is a question with a proposal, never an invented label. Question: "Which steps does <scenario> take, between which elements?"
4. **Error variants**: what goes wrong in this flow that the architect wants shown: an `edge-group` for one condition, a branched one for alternatives, or a numbered step only for what the diagram cannot show. None is a valid answer. When the scenario shows only part of a flow, propose the partial-scenario note here. Question: "What happens when <scenario> goes wrong?"

After the last stage, "Write and verify" for the scenario, then the next.

**Done when** every selected scenario has its heading and `rs-<n>` anchor, a non-empty *Why kept* (or an Open point), its sequence diagram passing `d2` with the Notation line under it and read back, its error variants shown or declined; and the check shows on chapter 6 no CR-VIEW-04, CR-VIEW-10, CR-VIEW-16, CR-SET-06 and no CR-STY warning. A scenario that shows a goal no chapter 10 scenario measures goes into the hand-off for `arc42-quality-scenarios`.
