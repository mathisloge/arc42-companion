<a id="section-introduction-and-goals"></a>
## Introduction and Goals

<a id="section-requirements-overview"></a>
### Requirements Overview

Members of Lakeside Tennis Club reserve one of the six courts for a 60-minute slot from wherever they are, mostly from a phone, and pay for it online.
Court Booking replaces the paper list in the clubhouse, which members could only sign at the club.
A volunteer maintains and runs it.

**Success:** By the end of the 2027 season, every court of the club is booked online and the paper list is gone.

**Functions:**

- Show the schedule of every court for one day, with its free and taken slots.
- Book a slot for a member and charge the member's card once the slot is secured.
- Send the member a confirmation of each booking.
- Let the court manager set opening times and prices.
- Export the online payments, so the treasurer reconciles them with the bank statement.

<a id="section-quality-goals"></a>
### Quality Goals

These quality goals are strictly ranked. When two goals conflict, the higher-ranked goal wins and the lower-ranked goal stays within its Guarantee. Every architecture decision names the goal that won. The ranking changes only in a dedicated re-rank session.

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Booking correctness](#qg-01) | A court is never booked twice for the same slot, and a member is charged exactly once for a booking. | Double-booked slots per 10,000 bookings: 0 |
| 2 | [QG-02 Availability](#qg-02) | Members can see and book courts whenever the courts are open. | Availability between 06:00 and 23:00, per month: ≥ 99.5 % |
| 3 | [QG-03 Ease of booking](#qg-03) | A first-time member books a court from a phone without help. | Time from opening the page to a confirmed booking, median of first-time members: ≤ 60 s |

| Pair | Trade-off | Winner | Guarantee |
|---|---|---|---|
| QG-01 / QG-02 | Confirming a slot needs the database, so a database outage stops bookings | QG-01 | The schedule stays readable for up to 15 min of database downtime |
| QG-01 / QG-03 | The final slot check adds a step to every booking | QG-01 | A booking still takes at most 4 taps and shows no extra page |
| QG-02 / QG-03 | Pages rendered on the server need a round trip for every tap | QG-02 | The schedule opens within 3 s on a 4G phone |

<a id="qg-01"></a>
#### QG-01 Booking correctness

| | |
|---|---|
| Rank | 1 (beats QG-02, QG-03) |
| Statement | A court is never booked twice for the same slot, and a member is charged exactly once for a booking. |
| Why | Members plan their week around a booking, and the treasurer reconciles every charge against the bank statement. |
| Serves | [`member`](#sh-member), [`treasurer`](#sh-treasurer) |
| Q42 | `#suitable` |
| Floor | ≤ 1 per 10,000 bookings |
| Not this goal | Refund rules and prices |
| Scenarios | [Chapter 10](10-quality-requirements.md#section-quality-scenarios) |

<a id="qg-02"></a>
#### QG-02 Availability

| | |
|---|---|
| Rank | 2 (beats QG-03, loses to QG-01) |
| Statement | Members can see and book courts whenever the courts are open. |
| Why | The court manager gets the phone calls when the site is down during opening hours, and members fall back to the paper list. |
| Serves | [`member`](#sh-member), [`court-manager`](#sh-court-manager) |
| Q42 | `#reliable` |
| Floor | ≥ 99 % |
| Not this goal | Availability outside opening hours |
| Scenarios | [Chapter 10](10-quality-requirements.md#section-quality-scenarios) |

<a id="qg-03"></a>
#### QG-03 Ease of booking

| | |
|---|---|
| Rank | 3 (loses to QG-01, QG-02) |
| Statement | A first-time member books a court from a phone without help. |
| Why | Most members book on the way to the club, and the court manager does not want to explain the site. |
| Serves | [`member`](#sh-member) |
| Q42 | `#usable` |
| Floor | ≤ 120 s |
| Not this goal | Managing prices and opening times |
| Scenarios | [Chapter 10](10-quality-requirements.md#section-quality-scenarios) |

<a id="section-stakeholders"></a>
### Stakeholders

| ID | Role | Concerns | Expectations | Approval relevance |
|---|---|---|---|---|
| <a id="sh-member"></a>`member` | Member: a club member who books courts, mostly from a phone | Books a court in about a minute, sees at once whether it is confirmed, and is never charged for a booking that does not exist | One short page that explains booking, cancelling and refunds in the words members use | Medium |
| <a id="sh-court-manager"></a>`court-manager` | Court manager: sets opening times and prices and settles disputes between members | The schedule is right and the site is up during opening hours, so nobody phones the club | Which numbers on the schedule page come from where, and which faults the court manager may clear alone | High |
| <a id="sh-treasurer"></a>`treasurer` | Treasurer: reconciles the online payments with the bank statement each month | Every charge belongs to exactly one booking and appears once | The payment data flow and the export format, in enough detail to audit one month | High |
| <a id="sh-maintainer"></a>`maintainer` | Maintainer: the volunteer who deploys and fixes the system in their free time | A change is deployed in an evening and rolled back just as fast | Where each decision lives (chapter 9) and how to run and deploy the system, short enough to read in 15 minutes | Medium |

<a id="section-documentation-conventions"></a>
### Documentation Conventions

#### Writing guide

**Voice.** Active voice, present tense. "We" is the volunteers who build the system.

**Sentences.** Short sentences. One sentence per line in the source. No semicolons, no dash breaks.

**Terms.** One term per concept. Every term is defined in chapter 12 and never restated elsewhere.

**Ids and links.** Ids are written in code font (`QG-01`, `court-manager`). Every mention of an id links to its definition.

**Avoid.**

| Word | Replacement |
|---|---|
| simply | (delete) |
| should (in a requirement) | shall |

#### Diagram guide

Every diagram is D2 inside its page and uses only the classes of [`diagram-style.d2`](diagram-style.d2).
TALA is the default layout engine.
A diagram with many parallel flows may use ELK.
Each diagram is also committed as an image in `diagrams/`, because GitHub cannot render D2.

| Class | Meaning |
|---|---|
| `subject` | The system or subsystem this diagram is about |
| `block` | A building block inside it |
| `external` | A neighbouring system we do not build |
| `actor` | A person or role |
| `boundary` | A grouping: a system boundary or a level of the quality tree |
| `node` | A deployment target |
| `flow` | A connection |
| `key` | The one connection the diagram is about |
