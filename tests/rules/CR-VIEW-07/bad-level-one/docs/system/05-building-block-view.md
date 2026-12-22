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
  if-storefront: "Storefront" { shape: port }
  ordering: "Ordering\ntakes orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block
    if-refunds: "Refunds" { shape: port }
  }
  warehouse: "Warehouse\nships orders" { class: block }
}
shop.payment.if-refunds -> shop.ordering: "reports result (in-process)" { class: key }
shop.ordering -- shop.warehouse: "shipment (in-process)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-order-payment"></a>Order payment | [ordering](#bb-ordering) | [payment](#bb-payment) | order id and amount; paid amount and result |
| <a id="if-shipment"></a>Shipment | [ordering](#bb-ordering) | [warehouse](#bb-warehouse) | picking lists |
| <a id="if-stock"></a>Stock | [warehouse](#bb-warehouse) |  | stock levels |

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
