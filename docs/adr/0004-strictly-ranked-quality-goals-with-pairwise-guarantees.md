<a id="adr-0004"></a>
# ADR-0004 Quality goals are strictly ranked, and every pair is settled with a Guarantee

| | |
|---|---|
| Status | accepted |

The quality-goal skill gives every quality goal a unique rank (no ties) and settles every pair of goals in a pairwise round: a concrete trade-off between the two, the winner, and the **Guarantee** the loser keeps. The ranking follows from the pairs; a cycle is shown to the user and asked again. The written goals carry a fixed rules paragraph: the higher-ranked goal wins a conflict, the loser stays within its Guarantee, every ADR names the goal that won, and the ranking changes only in a dedicated re-rank session.

## Considered Options

- **Priority with ties** (arc42's own examples, e.g. two goals at priority 1): rejected because a tie is a trade-off nobody has decided yet, and it gets decided later inside a single ADR, without the stakeholders.
- **Ask only about pairs that look tense**: rejected because the skill can't know in advance which pairs will clash; with at most five goals all pairs are at most ten questions, asked in one round with a proposed answer each.

## Consequences

- Generated documents look stricter than arc42's examples: a `Rank` column instead of `Prio`, and a pairwise table.
- `arc42-check` can test the ranking (unique, no cycle, every pair decided) and that ADRs name a goal.
- Changing the order is a separate entry of the skill (re-rank), not an edit to the table.
