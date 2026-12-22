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
ordering: "Ordering\ntakes orders" {
  class: subject
  if-storefront: "Storefront" { shape: port }
  if-card-payment: "Card   payment" { shape: port }
  if-payment: "Order payment" { shape: port }
  if-refund-notice: "Refund notice" { shape: port }
}
payment: "Payment\ncharges cards" { class: external }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> ordering.if-storefront: "places orders (HTTPS)" { class: flow }
ordering.if-card-payment -> payment-provider: "checks a card (REST)" { class: flow }
ordering.if-payment -> payment: "requests payment (gRPC)" { class: key }
payment -> ordering.if-refund-notice: "reports a refund (gRPC)" { class: flow }
```

Ordering asks for money only through [Order payment](../system/05-building-block-view.md#if-payment).

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| [Customer](../system/03-context-and-scope.md#cp-customer) | [Storefront](../system/03-context-and-scope.md#if-storefront) | Customer | | |
| [Payment provider](../system/03-context-and-scope.md#cp-payment-provider) | [Card payment](../system/03-context-and-scope.md#if-card-payment) | *Ordering* | | |
| [Payment](../system/05-building-block-view.md#bb-payment) | [Order payment](../system/05-building-block-view.md#if-payment) | Ordering | | |
| [Payment](../system/05-building-block-view.md#bb-payment) | [Refund notice](../system/05-building-block-view.md#if-refund-notice) | Payment | | |
| [Payment](../system/05-building-block-view.md#bb-payment) | <a id="if-pick-list"></a>Pick list | Ordering | items | receipts |
