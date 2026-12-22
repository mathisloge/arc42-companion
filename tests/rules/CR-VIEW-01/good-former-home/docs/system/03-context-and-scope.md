<a id="section-context-and-scope"></a>
# Context and Scope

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
customer: "Customer\nbuys goods" { class: actor }
shop: "Shop\nsells goods to customers" {
  class: subject
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card payment" { shape: port }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop.if-storefront: "places orders (HTTPS)" { class: flow }
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
```

| Partner | Input | Output | Interface |
|---|---|---|---|
| <a id="cp-customer"></a>Customer | orders | order status | <a id="if-storefront"></a>Storefront |
| <a id="cp-payment-provider"></a>Payment provider | payment results | card payment requests | <a id="if-card-payment"></a>Card payment |
