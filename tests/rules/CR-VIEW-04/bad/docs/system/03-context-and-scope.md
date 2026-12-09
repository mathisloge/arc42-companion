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
shop: "Shop\nsells goods to customers" { class: subject }
customer: "Customer\nbuys goods" { class: actor }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop: "places orders (HTTPS)" { class: key }
shop -> payment-provider: "requests card payments (REST)" { class: flow }
payment-provider -> shop: "reports payment results (webhook)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Input | Output | Interface |
|---|---|---|---|
| <a id="cp-customer"></a>Customer | orders | | |
| <a id="cp-payment-provider"></a>Payment provider | payment results | card payment requests | |
