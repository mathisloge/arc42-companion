# Challenge round

A goal that arrives late must show it steers the architecture. The quality skills run this round in a **late unit** (chapter 9 holds at least one ADR whose status, the Status text before the first `:` read without markup and in any case, is not `rejected`: a rejected proposal decided nothing) before they write a new goal; each skill's `SKILL.md` says which goals and what each outcome writes.

One numbered round, four items, each with your proposal:

1. **Fit.** Could it be a scenario under an existing goal? Name the parent goal and draft the scenario. This is the default proposal.
2. **Constraint.** Is it a fixed constraint or a project goal? Then it goes to `arc42-constraints` in the hand-off, with its source.
3. **Replay.** Which ADRs of chapter 9 would have been decided differently under this goal? Propose the list, from the ADRs that are not `rejected`. An empty list means it does not steer the architecture: the most it can become is a further goal.
4. **Trigger.** Which stakeholder asks for it, and what changed since the goals were set (a new stakeholder, a regulation, an incident)?

> **1 Fit.** This fits under QG-05 Usability as a scenario: *"In standby the machine draws at most 10 W"*, kind usage. I propose this.
> **2 Constraint.** Not a constraint.
> **3 Replay.** No ADR would have been decided differently.
> **4 Trigger.** No stakeholder named; nothing changed.

The outcome is one of four, agreed by the user: **Fits**, **Constraint**, **Empty Replay**, **Passes**. A goal that passes hands off the replayed ADRs for review and a draft ADR recording the goal and its trigger, under `arc42-decisions`, written as `adr-templates.md` section 2 says for draft ADRs.
