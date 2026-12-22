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
payment-provider: "Payment provider\nsettles card payments" { class: external }
warehouse: "Warehouse\nships orders" { class: external }
shop: "Shop\nsells goods to customers" {
  class: subject
  if-store-front: "Storefront" { shape: port }
  if-card-payment: "Payment result" { shape: port }
  if-refunds: "Refunds" { shape: port }
  if-disputes: "Disputes" { shape: port }
  if-settlement: "Settlement" { shape: port }
  if-fulfilment: "Fulfilment" { shape: port }
  if-stock: "Stock" { shape: port }
  if-returns: "Returns" { shape: port }
}
customer -> shop.if-store-front: "places orders (HTTPS)" { class: flow }
payment-provider -> shop.if-card-payment: "reports payment result (REST)" { class: flow }
shop.if-disputes -> payment-provider: "sends proof of delivery (REST)" { class: flow }
payment-provider -> shop.if-disputes: "reports a chargeback (REST)" { class: flow }
shop.if-settlement <-> payment-provider: "settles accounts (SFTP)" { class: flow }
shop.if-fulfilment -> payment-provider: "sends picking lists (SFTP)" { class: flow }
warehouse -> shop.if-stock: "reports stock (SFTP)" { class: flow }
shop.if-returns -> warehouse: "announces returns (SFTP)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders | order status |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Shop | payment results | card payment requests |
| [Payment provider](#cp-payment-provider) | <a id="if-refunds"></a>Refunds | Shop | refund results | refund requests |
| [Payment provider](#cp-payment-provider) | <a id="if-disputes"></a>Disputes | Payment provider | chargeback notices | proof of delivery |
| [Payment provider](#cp-payment-provider) | <a id="if-settlement"></a>Settlement | Shop | statements | — |
| <a id="cp-warehouse"></a>Warehouse | <a id="if-fulfilment"></a>Fulfilment | Shop | — | picking lists |
| [Warehouse](#cp-warehouse) | <a id="if-stock"></a>Stock | Shop | stock levels | — |
| [Warehouse](#cp-warehouse) | <a id="if-returns"></a>Returns | Warehouse | returned goods | — |
