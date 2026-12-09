# ADR templates

How every skill writes a chapter 9 ADR or a draft ADR: the strict fields, the title, and the body of the unit's effective ADR template. `arc42-setup` also writes a custom ADR template file from section 5.

## Contents

1. [Effective ADR template](#1-effective-adr-template)
2. [Fields and title (every template)](#2-fields-and-title-every-template)
3. [Writing checklist (every template)](#3-writing-checklist-every-template)
4. [The three plugin templates](#4-the-three-plugin-templates)
5. [Custom ADR template file](#5-custom-adr-template-file)

## 1. Effective ADR template

Read `adr_template` in the unit's `arc42.yml`:

| Record | Effective template |
|---|---|
| `default`, `nygard` or `madr` | that plugin template (section 4) |
| a path | the custom file at that path, relative to the unit folder: follow its body skeleton and its guidance |
| absent, System or Single-repo documentation | `default` |
| absent, Subsystem documentation | the System documentation's value, read through the system pointer like `labels:`; an inherited path resolves in the System documentation's unit folder |
| absent, Subsystem documentation, System documentation out of reach | `default`, and say so in one line ("System documentation not reachable: draft ADRs use the default template.") |

A subsystem's own `adr_template` overrides the inherited one, and its own path resolves in its own folder. Existing ADRs stay as written; the template shapes new ADRs and drafts only.

## 2. Fields and title (every template)

Every template keeps the strict fields. Field names are Labels; leave a row out when it is empty.

| Field | Label | When written | Value |
|---|---|---|---|
| Status | `adr.status` | always | `proposed`, `accepted`, `rejected: <one-line reason>`, `superseded` or `deprecated` |
| Superseded by | `adr.superseded-by` | only on a `superseded` ADR | the id of the ADR that replaces it, linked |
| Date | `adr.date` | when known | `YYYY-MM-DD` of the last status change |
| Winning goal | `adr.winning-goal` | when the decision trades quality goals | the QG id, linked |
| Deviates from | `adr.deviates-from` | only on a deviation ADR | link to the System documentation item |
| Work items | `adr.work-items` | when the follow-up work is tracked | the tracker items, comma-separated: each a link to a full `http(s)` URL, or a short reference (`SHOP-123`, `#42`) whose prefix the unit's effective `trackers` names; never an item's state |

- **Title.** The heading is the id and the decision as an imperative phrase, naming the problem and the solution in one line: "ADR-07 Stop every pump on any Pod fault", never a topic such as "ADR-07 Pump stop strategy".
- **Rejected.** A rejected proposal keeps its id and body, and its Status carries the reason, so nobody proposes it again without new facts: `rejected: a second USB hub adds a fault path and saves no wiring`.
- **Supersede.** An accepted decision changes only through a new ADR. The new ADR names the old one in its body ("Supersedes [ADR-03](#adr-03)."); the old ADR's Status becomes `superseded` and its Superseded by names the new one.
- **Draft ADRs** (hand-off lists of the quality skills): Status `proposed`, Winning goal filled, the next free ADR id, the body of the effective template. Printed in the hand-off, never written into chapter 9.

Markdown:

```markdown
<a id="adr-07"></a>
### ADR-07 Stop every pump on any Pod fault

| | |
|---|---|
| Status | accepted |
| Date | 2026-11-20 |
| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Work items | [POD-41](https://example.atlassian.net/browse/POD-41) |

<body of the effective template>
```

AsciiDoc:

```asciidoc
[[adr-07]]
=== ADR-07 Stop every pump on any Pod fault

[horizontal]
Status:: accepted
Date:: 2026-11-20
Winning goal:: xref:01-introduction-and-goals.adoc#qg-01[QG-01]
Work items:: https://example.atlassian.net/browse/POD-41[POD-41]

<body of the effective template>
```

## 3. Writing checklist (every template)

- One decision per ADR.
- Full sentences in active voice; one or two pages at most.
- The context names the forces in tension, as facts.
- The decision is stated plainly: what is chosen, and why.
- The consequences go both ways, good and bad, and name the follow-on ADRs they cause.
- What will go stale (a version, a price, a supplier promise) carries a date.
- A decision that trades goals names the goal that lost and the Guarantee it keeps (1.2 pairwise table).

## 4. The three plugin templates

Each body part opens with a **bold lead word**, written in the unit's `language` (`*Context.*` in AsciiDoc, `**Context.**` in Markdown), never with a sub-heading: chapter 9 keeps one heading per ADR. Lead words are not Labels; translate them freely.

### `default`

Decision first, then the reasons. Parts in order:

1. **First sentence** (no lead word): the decision, the goal it serves and the downside it accepts.
2. **Context.** Two or three sentences, facts only.
3. **Considered options.** A list: the chosen option first, marked "(chosen)"; each other option with the reason it was rejected.
4. **Decision.** "Chosen: X, because …", naming the goal that lost and its Guarantee.
5. **Consequences.** "Good: …" and "Bad: …".
6. **Confirmation.** The fitness function that checks the decision and the QS ids it measures, linked.

```markdown
We stop every pump of every Pod when any Pod reports a fault, to keep Guests safe, and accept that the event pauses until the Operator clears the fault.

**Context.** A Pod fault can leave a pump running while the Station waits for a reply. Guests stand next to the pumps.

**Considered options.**

- *Stop every Pod* (chosen).
- *Stop only the faulty Pod*: rejected, because a fault in the shared link is not always visible to the other Pods.

**Decision.** Chosen: stop every Pod, because it is the only option that holds QS-02 when the link itself fails. QG-01 wins over QG-03; QG-03 keeps its Guarantee: ready to serve again within 2 min of the Operator clearing the fault.

**Consequences.** Good: one stop path, testable on the rig. Bad: a single faulty Pod pauses the whole event.

**Confirmation.** HIL stop test on every release candidate ([fitness functions of QG-01](10-quality-requirements.md#fitness-functions-qg-01)), measuring QS-01 and QS-02.
```

### `nygard`

Three parts, after Michael Nygard's original form (<https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions>):

1. **Context.** The forces at play, as facts.
2. **Decision.** "We will …", in full sentences.
3. **Consequences.** Every consequence, good and bad.

### `madr`

Seven parts, after MADR (<https://adr.github.io/madr/>):

1. **Context and problem.** Two or three sentences; the problem may be a question.
2. **Decision drivers.** A list of the forces and goals that decide.
3. **Considered options.** A list of option names.
4. **Decision outcome.** "Chosen option: X, because …".
5. **Consequences.** "Good, because …" and "Bad, because …".
6. **Confirmation.** How compliance with the decision is checked.
7. **Pros and cons of the options.** Per option, its good and bad points.

## 5. Custom ADR template file

`arc42-setup` writes this file when the user picks a custom template. Once written, the user owns it: skills read it and never rewrite it.

**Location.** Under Antora: `modules/ROOT/partials/adr-template.adoc` of the unit's component. Otherwise `adr-template.<ext>` in the unit's `format` (`md` or `adoc`), in the folder of the 1.4 page, or in the unit folder when 1.4 is `absent`. `adr_template` records the path relative to the unit folder. 1.4 links to it, relative to the 1.4 page: "ADRs follow [the ADR template](adr-template.md)." (AsciiDoc: `ADRs follow link:adr-template.adoc[the ADR template].`). Antora cannot link to a partial, so there 1.4 names it: "ADRs follow the ADR template in the partial `adr-template.adoc`."

**Starting point**, which the user picks:

- one of the three plugin templates (section 4);
- in Adopt, the form the existing chapter 9 ADRs already use;
- a template of the catalogue in the architecture-decision-record skill (<https://github.com/architecture-decision-record/architecture-decision-record/blob/main/skills/architecture-decision-record-skill/SKILL.md>, templates in its `reference/templates.md`): Nygard, MADR, Tyree and Akerman, Y-statement (Alexandrian), Planguage, business case. Name the catalogue and let the user open it; write the file in your own words from the parts the user names, and copy no text from it (its licence is CC BY-NC-SA);
- a template the team brings: use its parts and wording as the user supplies them.

**The file holds three parts**, in the unit's format and language:

1. **Fields.** Every field of the section 2 table, in its order (*Work items* optional), written exactly as chapter 9 writes them: a row of a two-column table (Markdown) or an entry of a `[horizontal]` list (AsciiDoc), each name the field's Label in the unit (with its `labels:` override). Each value says when the row is written. `arc42-check` reports CR-SET-10 when the file is missing or lacks a field.
2. **Body skeleton.** The heading line (`ADR-<nn> <decision as an imperative phrase>`) and the body parts of the starting point, in order, each with a one-line hint of what goes there.
3. **Guidance**, one short paragraph or list each:
   - when a decision needs an ADR here: it is architecturally significant, people not in the room need it, it has a real trade-off;
   - who decides, and who is asked first;
   - the status lifecycle: `proposed` → `accepted`, or `rejected: <reason>`; later `superseded` or `deprecated`;
   - how the decision names the winning quality goal and the Guarantee the losing goal keeps;
   - the Date rule: the date of the last status change;
   - supersede, don't edit: an accepted decision changes only through a new ADR, linked both ways.

Fill the guidance with what the user said during setup (who decides, review habits); propose the rest from the lines above and let the user correct it in the Write review.

Markdown example (default as the starting point):

```markdown
# ADR template

Every ADR in chapter 9 follows this template.

## Form

<a id="adr-nn"></a>
### ADR-nn <the decision as an imperative phrase>

| | |
|---|---|
| Status | proposed, accepted, rejected: <reason>, superseded or deprecated |
| Superseded by | the replacing ADR; only on a superseded ADR |
| Date | YYYY-MM-DD of the last status change |
| Winning goal | the QG id that won; only when goals were traded |
| Deviates from | the System documentation item; only on a deviation |
| Work items | links to the tracker items of the follow-up work; only when tracked |

<One sentence: the decision, the goal it serves, the downside it accepts.>

**Context.** <Two or three sentences of facts.>

**Considered options.** <The chosen option first; each other option with the reason it was rejected.>

**Decision.** <Chosen: X, because …; the goal that lost and its Guarantee.>

**Consequences.** <Good: … Bad: …>

**Confirmation.** <The fitness function and the QS ids it measures.>

## When to write an ADR

…
```
