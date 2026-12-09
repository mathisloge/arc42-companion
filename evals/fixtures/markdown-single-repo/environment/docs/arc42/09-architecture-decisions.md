<a id="section-design-decisions"></a>
## Architecture Decisions

<a id="adr-01"></a>
#### ADR-01 Prevent double bookings in the database

| | |
|---|---|
| Status | accepted |
| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Superseded by | |
| Deviates from | |

Two members can tap the same slot within the same second.
We put an exclusion constraint on court and time range into PostgreSQL, so the database refuses the second booking.
The application catches the refusal and shows "just taken".
Booking logic needs no locks in code.
A database outage stops bookings, which is the price of [`QG-01`](01-introduction-and-goals.md#qg-01) over [`QG-02`](01-introduction-and-goals.md#qg-02).

<a id="adr-02"></a>
#### ADR-02 Render pages on the server, with no front-end framework

| | |
|---|---|
| Status | accepted |
| Winning goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| Superseded by | |
| Deviates from | |

A single-page app would make taps feel faster and would add a second deployable.
We render every page on the server and add only small scripts.
One process serves the site, so there is less that can fail during opening hours.
The schedule needs a round trip for every tap, which [`QG-03`](01-introduction-and-goals.md#qg-03) accepts within its Guarantee.

<a id="adr-03"></a>
#### ADR-03 Charge the card after the slot is secured

| | |
|---|---|
| Status | accepted |
| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Superseded by | |
| Deviates from | |

We reserve the slot first and charge the card second, with one idempotency key per booking.
A failed charge releases the slot again.
A member never pays for a slot that someone else holds, and a retry never charges twice.
The booking takes one more step, which [`QG-03`](01-introduction-and-goals.md#qg-03) accepts within its Guarantee.
