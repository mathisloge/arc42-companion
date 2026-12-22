<a id="section-building-block-view"></a>
# Building Block View

The Shop at this level.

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
direction: right
shop: "Shop\nsells goods to customers" {
  class: boundary
  direction: right
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
  ordering: "Ordering\ntakes and tracks orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
  if-storefront -> ordering: { class: flow }
  ordering.if-order: "Order" { shape: port }
  ordering.if-order -> payment: { class: flow }
  payment -> if-card-payment: "requests card payment" { class: key }
}
customer: "Customer\nbuys goods" { class: actor }
customer -> shop.if-storefront
```
