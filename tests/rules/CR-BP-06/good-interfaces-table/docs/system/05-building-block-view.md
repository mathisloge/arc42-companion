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
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
shop.ordering -> shop.payment: "requests payment (in-process)" { class: key }
payment-provider -> shop.payment: "reports payment results (webhook)" { class: flow }
shop.payment -> payment-provider: "requests card payments (REST)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

**Why this split.** Payment is separate because only it handles payment data, which keeps the audit scope to one team.

| Interface | From | To | Data |
|---|---|---|---|
| <a id="if-payment-request"></a>Payment request | [ordering](#bb-ordering) | [payment](#bb-payment) | payment requests |
| [Card payment](03-context-and-scope.md#if-card-payment) | [payment](#bb-payment) | [payment-provider](03-context-and-scope.md#cp-payment-provider) | see [Card payment](03-context-and-scope.md#if-card-payment) |

<a id="bb-ordering"></a>
## Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |

<a id="bb-payment"></a>
## Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |
