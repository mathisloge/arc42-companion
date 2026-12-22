<a id="adr-0011"></a>
# ADR-0011 A quality goal added late must pass a challenge before it is written

| | |
|---|---|
| Status | accepted |

Quality goals are cheap to add at the start and expensive later, because the decisions already made were weighed against the old set. So once a documentation unit is **late**, meaning its chapter 9 holds at least one ADR, both `arc42-quality-goals` (new ranked goal, or promotion of a further goal) and `arc42-quality-scenarios` (new further goal) challenge every new goal before writing it. The challenge is one numbered round, each item with the skill's own proposal:

1. **Fit**: could it be a scenario under an existing goal? The skill names the parent goal and drafts the scenario. This is the default answer.
2. **Constraint**: is it a fixed constraint or a project goal (deadline, budget)? If so, it belongs in chapter 2, not in the goals.
3. **Replay**: which existing ADRs would have been decided differently under this goal? The skill reads chapter 9 and proposes the list. If the list is empty, the goal does not steer the architecture, and the most it can become is a further goal.
4. **Trigger**: which stakeholder asks for it, and what changed since the goals were set (a new stakeholder, a regulation, an incident)?

A goal that passes is written as usual. A new ranked goal also goes through the pairwise round against every goal (Re-rank), and the hand-off list carries the replayed ADRs for review and a draft ADR that records the new goal and its trigger. A unit with no ADRs is early, and a new goal there needs no challenge.

## Considered Options

- **Treat every new goal the same**: rejected because a late goal quietly changes the rules that earlier ADRs were decided under, and nobody revisits them.
- **Forbid new goals once ADRs exist**: rejected because real triggers (a regulation, an incident) do arrive late. The goals must be able to follow them, just not by accident.
- **Judge "late" by age or by the number of ADRs**: rejected because a fixed threshold is arbitrary. One ADR already means one decision was made under the old goals.

## Consequences

- Adding a goal late is slower on purpose. Most late candidates end up as scenarios.
- The challenge outcome is part of the hand-off list, so the reason a goal was added or turned away is not lost.
- `arc42-quality-goals` gains this step in Create, Sharpen and Re-rank whenever it adds or promotes a goal.
