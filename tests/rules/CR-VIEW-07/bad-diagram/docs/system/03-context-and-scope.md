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
operator: "Operator\nruns the shop" { class: actor }
auditor: "Auditor\nchecks the books" { class: actor }
payment-provider: "Payment provider\nsettles card payments" { class: external }
shop: "Shop\nsells goods to customers" {
  class: subject
  if-card-payment: "Card payment" { shape: port }
  if-refunds: "Refunds" { shape: port }
}
shop.if-card-payment -> payment-provider: "requests card payment (REST)" { class: key }
payment-provider -> shop: "reports payment result (webhook)" { class: flow }
shop -> customer: "sends order status (email)" { class: flow }
operator <-> shop: "changes prices (HTTPS)" { class: flow }
auditor -- shop: "reads the books (HTTPS)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Shop | payment results | card payment requests |
| <a id="cp-customer"></a>Customer | <!-- arc42:todo --> Open point: the name | Customer | orders | order status |
| <a id="cp-operator"></a>Operator | <!-- arc42:todo --> Open point: the name | Operator | price changes | — |
| <a id="cp-auditor"></a>Auditor | <!-- arc42:todo --> Open point: the name | Auditor | queries | reports |
