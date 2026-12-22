<a id="adr-0024"></a>
# ADR-0024 Chapter 4 is a map of Approaches, and decisions are never invented

| | |
|---|---|
| Status | accepted |

`arc42-decisions` owns chapters 9 and 4 (ADR 0021). The [solution strategy research](https://github.com/mathisloge/arc42-companion/blob/research/solution-strategy-chapter/docs/research/solution-strategy-chapter.md) finds strong agreement across arc42, Views and Beyond, ATAM, ADD and Keeling's Architecture Haiku. Chapter 4 is a map, not a store: the few fundamental approaches, each with what it serves and where its detail lives. The [chapter research](https://github.com/mathisloge/arc42-companion/blob/research/remaining-chapters-content/docs/research/remaining-chapters-content.md) names chapter 9 as the chapter with the highest risk of invented history.

**Chapter 4: one block per Approach.**

- Each **Approach** has the id `SA-<n>` (anchor `sa-01`), never reused, and its own small heading: `SA-01 Lockers check pickup codes themselves`. The headings give the overview, so there is no intro sentence and no summary table.
- Under the heading: the *Why*, one sentence naming the mechanism. Then one field line:
  - *Serves*: links to QG or CON ids, with the goal's or constraint's name as link text.
  - *Details*: links into chapter 5, 8 or 9, with a linked ADR's status shown when it is not `accepted`.
- Blocks are sorted by the best-ranked goal they serve. Approaches that serve only constraints come last.
- *Serves* accepts only ids that exist in 1.2 or chapter 2. An approach with no home in 5, 8 or 9 becomes a `proposed` ADR first, or an Open point (ADR 0019).
- A row is proposed when an ADR it would summarise is added or changes status, or when the architect names an approach.

**Chapter 9: decisions are never invented.**

- An ADR is written only for a decision that is hard to reverse, surprising without context, and the result of a real trade-off.
- The skill writes as `accepted` only what the architect says was decided; anything else is `proposed`.
- The Date is today's or the one the architect gives, never guessed.
- An option or reason the architect cannot supply is an Open point, never a plausible invented alternative.
- Reconstructing an old decision in brownfield needs the architect's confirmation of each field.
- An accepted ADR changes only through a new ADR that supersedes it, linked both ways.

## Considered Options

- **A goal → approach table, as in arc42's DokChess example**: rejected for this plugin. Full *Why* sentences and link lists wrap into tall, thin cells on narrow screens and in rendered pages, and the headings of the block form give the same overview.
- **Grouping approaches under each goal**: rejected because an approach serving several goals would appear twice or need "also serves" notes, and approaches serving only constraints have no goal to sit under.
- **No id for approaches, identified by their first ADR link**: rejected because rows linking only to a concept or block, and rows whose ADR is superseded, would lose their handle for hand-offs and Findings.
- **Letting the skill draft plausible options and reasons for a decision**: rejected because a made-up ADR reads as settled history.

## Consequences

- A new id kind, `SA-<n>`, joins the ids table.
- Check rules CR-SOL check the form, the links and their consistency with 1.2, 2 and 9.
- ADR sessions take longer when the architect lacks the reasons. The gaps stay visible as Open points.
- **Amendment (spec gaps of #146):** settling an Open point of an accepted ADR (a missing Context fact, a Consequence, an option's reason) is an in-place amendment, shown as a diff and confirmed, and keeps the ADR's Status. Only a change to what was decided (the chosen option, the Winning goal, a reason that turns out false) needs a superseding ADR. Common ADR guidance forbids changing a decision, not completing it; forcing a supersede to fill a gap would multiply ADRs and leave gaps open. A Decision no ranked goal pays for is challenged once; without one it names its driving force instead of a Winning goal, and the significance gate is offered again.
