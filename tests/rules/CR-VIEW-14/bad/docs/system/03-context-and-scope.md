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
shop: "Shop\nsells goods to customers" { class: subject }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop: "places and cancels orders (HTTPS)" { class: flow }
shop -> payment-provider: "requests card payment (REST)" { class: key }
payment-provider -> shop: "reports a chargeback (REST)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | | orders | |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Payment | — | — |
| <a id="cp-warehouse"></a>Warehouse | — | Shop | — | picking lists |
| [PSP](#cp-payment-provider) | <!-- arc42:todo --> Open point: name the dispute interface with the provider. | Payment provider | chargeback notices | <!-- arc42:todo --> Open point: ask what the provider needs. |
| Bank | | shop | statements | — |
