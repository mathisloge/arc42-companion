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
ordering: "Ordering" {
  class: block
  if-payment: "Order payment" { shape: port }
  if-refund-notice: "Refund notice" { shape: port }
}
payment: "Payment" { class: block }
ordering.if-payment -> payment: "requests payment" { class: key }
payment -> ordering.if-refund-notice: "reports a refund" { class: flow }
```

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-payment"></a>Order payment | [ordering](#bb-ordering) | [payment](#bb-payment) | order id, amount, result |
| <a id="if-refund-notice"></a>Refund notice | [payment](#bb-payment) | [ordering](#bb-ordering) | order id, refunded amount |

<a id="bb-ordering"></a>
## Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |
| Subsystem documentation | [Ordering](../ordering/01-introduction-and-goals.md#section-introduction-and-goals) |

<a id="bb-payment"></a>
## Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |

<a id="bb-picking"></a>
### Picking

| | |
|---|---|
| Responsibility | Picks the goods of an order. |

### Interfaces inside

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-pick-list"></a>Pick list | [picking](#bb-picking) | [payment](#bb-payment) | items |
