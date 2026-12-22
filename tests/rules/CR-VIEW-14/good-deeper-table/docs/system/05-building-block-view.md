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
shop: "Shop\nsells goods to customers" { class: boundary
  ordering: "Ordering\ntakes orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
}
shop.ordering -> shop.payment: "requests payment (in-process)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-order-payment"></a>Order payment | [ordering](#bb-ordering) | [payment](#bb-payment) | order id and amount; paid amount and result |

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

<a id="bb-picking"></a>
### Picking

| | |
|---|---|
| Responsibility | Picks the goods of an order. |

### Interfaces inside

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-pick-list"></a>Pick list | | the shelf | |

| Interface | From | To | Data |
|---|---|---|---|
| <a id="if-label"></a>Label | [picking](#bb-picking) | [payment](#bb-payment) | address |
