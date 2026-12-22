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
    web: "Web\nserves the storefront" { class: block }
  }
  payment: "Payment\ntakes card payments" { class: block }
}
customer: "Customer\nbuys goods" { class: actor }
payment-provider: "Payment provider\nsettles card payments" { class: external }
shop.ordering -> shop.payment: "requests payment (in-process)" { class: key }
customer -> shop.ordering.web: "places orders (HTTPS)"
shop.payment -> payment-provider: "requests card payment (REST)"
payment-provider -> shop.payment: "reports a chargeback (REST)"
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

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
