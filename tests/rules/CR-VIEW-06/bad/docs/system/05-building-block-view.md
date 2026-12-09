<a id="section-building-block-view"></a>
# Building Block View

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
  node:     { shape: cylinder }
  flow:     { style: { stroke-width: 1 } }
  key:      { style: { stroke-width: 3 } }
}
# arc42:style end
shop: "Shop" { class: boundary
  ordering: "Ordering\ntakes orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
  audit: "Audit\nkeeps the audit log" { class: block }
}
shop.ordering -> shop.payment: "requests payment (REST)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** Payment is separate because only it handles payment data, which keeps the audit scope to one team.

<a id="bb-ordering"></a>
## Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |
| Code | `services/ordering/` |
| Why refined | Order state changes come from three sources (customer, provider webhook, warehouse), and their races are where most defects were found. |

**Why this split.** Order intake and order state change at different rates.

<a id="bb-order-intake"></a>
### Order intake

| | |
|---|---|
| Responsibility | Validates a basket and turns it into an order. |

<a id="bb-order-state"></a>
### Order state

| | |
|---|---|
| Responsibility | Moves an order through paid, shipped and cancelled. |

<a id="bb-payment"></a>
## Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |

<a id="bb-audit"></a>
## Audit

| | |
|---|---|
| Responsibility | Keeps the tamper-evident log of every payment change for the yearly audit. |
