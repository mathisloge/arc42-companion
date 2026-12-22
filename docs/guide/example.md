# Example

The booking site of a tennis club already has three ranked quality goals and three architecture decisions. Its maintainer asks for a new top goal:

> **You:** We need a new top goal: fast pages on mobile. Make it QG-04, rank 1.
>
> **arc42-quality-goals:** Chapter 9 has three accepted ADRs, so a new goal has to pass a short challenge round before I write anything.
>
> 1. **Fit.** `QG-03` Ease of booking is about "a first-time member books a court from a phone", and the QG-02/QG-03 pair already promises "the schedule opens within 3 s on a 4G phone." I'd propose a scenario under `QG-03` instead of a new goal.
> 2. **Constraint.** I don't think it's a fixed constraint or a project goal.
> 3. **Replay.** At rank 1 it would reopen ADR-02 (server-rendered pages) and ADR-03 (charge after the slot is secured).
> 4. **Trigger.** Who asked for this, and what changed since the ranking was set?
>
> Rank 1 means speed beats `QG-01` Booking correctness when the two conflict. For example, a cached schedule could show a slot as free when it has just been taken. Is that really what you want?
>
> **You:** Nobody asked. I tried the site on a slow train last week. OK, a scenario.
>
> **arc42-quality-goals:** Agreed, it becomes a scenario under QG-03 and not a new goal. Nothing in 1.2 changes. I'm handing the scenario to `arc42-quality-scenarios`: *on a slow mobile connection, a member opens the day schedule within 2 s (p75), and every booking tap answers within 1 s.*

The quality goals it keeps in chapter 1.2 look like this:

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | QG-01 Booking correctness | A court is never booked twice for the same slot, and a member is charged exactly once for a booking. | Double-booked slots per 10,000 bookings: 0 |
| 2 | QG-02 Availability | Members can see and book courts whenever the courts are open. | Availability between 06:00 and 23:00, per month: ≥ 99.5 % |
| 3 | QG-03 Ease of booking | A first-time member books a court from a phone without help. | Time from opening the page to a confirmed booking, median of first-time members: ≤ 60 s |
