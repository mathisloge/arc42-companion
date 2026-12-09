<a id="section-context-and-scope"></a>
## Context and Scope

Court Booking sits between the members, the club's staff and two services we do not build.
Members book courts.
The court manager and the treasurer use the same site with their own roles.
The payment provider charges the member's card.
The mail service sends the booking confirmation.

<!-- arc42:d2 begin id=context-court-booking src=6a01e645797e -->
![Context of Court Booking](diagrams/context-court-booking.svg)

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
member: "Member" {class: actor}
court-manager: "Court manager" {class: actor}
treasurer: "Treasurer" {class: actor}
court-booking: "Court Booking" {class: subject}
payment-provider: "Payment provider" {class: external}
mail-service: "Mail service" {class: external}
member -> court-booking: "book a court" {class: key}
court-manager -> court-booking: "set times and prices" {class: flow}
treasurer -> court-booking: "export payments" {class: flow}
court-booking -> payment-provider: "charge a card" {class: flow}
court-booking -> mail-service: "send a confirmation" {class: flow}
```

</details>
<!-- arc42:d2 end -->
