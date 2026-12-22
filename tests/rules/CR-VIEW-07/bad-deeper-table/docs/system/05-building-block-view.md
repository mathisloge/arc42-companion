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
  ordering: "Ordering\ntakes orders" { class: block
    if-order-payment: "Order payment" { shape: port }
    web: "Web\nserves the storefront" { class: block }
  }
  payment: "Payment\ntakes card payments" { class: block
    if-order-payment: "Order payment" { shape: port }
  }
  warehouse: "Warehouse\nships orders" { class: block
    picking: "Picking\npicks the goods" { class: block
      if-pick-list: "Pick list" { shape: port }
    }
  }
}
shop.ordering.if-order-payment -> shop.payment.if-order-payment: "requests payment (in-process)" { class: key }
shop.payment -> shop.ordering: "reports result (in-process)" { class: flow }
shop.ordering.web -> shop.warehouse.picking: "requests shipment (in-process)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-order-payment"></a>Order payment | [ordering](#bb-ordering) | [payment](#bb-payment) | order id and amount; paid amount and result |
| <a id="if-shipment"></a>Shipment | [ordering](#bb-ordering) | [warehouse](#bb-warehouse) | picking lists |

<a id="bb-ordering"></a>
## Ordering

| | |
|---|---|
| Responsibility | Does the ordering part of an order. |

<a id="bb-payment"></a>
## Payment

| | |
|---|---|
| Responsibility | Does the payment part of an order. |

<a id="bb-warehouse"></a>
## Warehouse

| | |
|---|---|
| Responsibility | Does the warehouse part of an order. |

<a id="bb-picking"></a>
### Picking

| | |
|---|---|
| Responsibility | Picks the goods of an order. |

### Interfaces inside

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-pick-list"></a>Pick list | [payment](#bb-payment) | [warehouse](#bb-warehouse) | items |
