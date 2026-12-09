<a id="section-building-block-view"></a>
## Building Block View

<!-- arc42:d2 begin id=level-1-court-booking src=d6cac1434923 -->
![Level 1 of Court Booking](diagrams/level-1-court-booking.svg)

<details><summary>D2 source</summary>

```d2
# arc42:style begin
vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
  }
}
classes: {
  subject:  { shape: rectangle; style: { stroke-width: 3 } }
  block:    { shape: rectangle }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
  actor:    { shape: person }
  boundary: { shape: rectangle; style: { stroke-dash: 2; fill-pattern: none } }
  node:     { shape: rectangle; style: { 3d: true } }
  flow:     { style: { stroke-width: 1 } }
  key:      { style: { stroke-width: 3 } }
}
# arc42:style end
court-booking: "Court Booking" {
  class: boundary
  booking: "Booking" {class: block}
  payment: "Payment" {class: block}
  notification: "Notification" {class: block}
  administration: "Administration" {class: block}
}
court-booking.booking -> court-booking.payment: "charge request" {class: key}
court-booking.booking -> court-booking.notification: "booking confirmed" {class: flow}
court-booking.administration -> court-booking.booking: "court settings" {class: flow}
court-booking.payment -> court-booking.administration: "charge export" {class: flow}
```

</details>
<!-- arc42:d2 end -->

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how [ADR-03](09-architecture-decisions.md#adr-03) keeps [Booking correctness](01-introduction-and-goals.md#qg-01).
Notification and Administration are separate because neither may slow down or block a booking.

| Interface | From | To | Data |
|---|---|---|---|
| <a id="if-charge-request"></a>Charge request | [booking](#bb-booking) | [payment](#bb-payment) | booking id, member, amount |
| <a id="if-booking-confirmed"></a>Booking confirmed | [booking](#bb-booking) | [notification](#bb-notification) | booking id, member's email address, court, slot |
| <a id="if-court-settings"></a>Court settings | [administration](#bb-administration) | [booking](#bb-booking) | opening times and the price of a slot, per court |
| <a id="if-charge-export"></a>Charge export | [payment](#bb-payment) | [administration](#bb-administration) | every charge of a month: booking id, amount, date, result |

<a id="bb-booking"></a>
### Booking

| | |
|---|---|
| Responsibility | Shows the schedule and books a free slot for a member, so that no slot is ever booked twice. |
| Interfaces | [Charge request](#if-charge-request), [Booking confirmed](#if-booking-confirmed), [Court settings](#if-court-settings) |

<a id="bb-payment"></a>
### Payment

| | |
|---|---|
| Responsibility | Charges the member's card through the payment provider once Booking has secured the slot, and keeps every charge for the treasurer. |
| Interfaces | [Charge request](#if-charge-request), [Charge export](#if-charge-export) |

<a id="bb-notification"></a>
### Notification

| | |
|---|---|
| Responsibility | Sends the booking confirmation to the member through the mail service. |
| Interfaces | [Booking confirmed](#if-booking-confirmed) |

<a id="bb-administration"></a>
### Administration

| | |
|---|---|
| Responsibility | Lets the court manager set opening times and prices, and the treasurer export the month's charges. |
| Interfaces | [Court settings](#if-court-settings), [Charge export](#if-charge-export) |
