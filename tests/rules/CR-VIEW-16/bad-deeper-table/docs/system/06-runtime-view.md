<a id="section-runtime-view"></a>
# Runtime View

<a id="rs-01"></a>
## RS-01 Checkout when the provider's webhook arrives late

| | |
|---|---|
| Why kept | Shows how ordering stays consistent while the provider is slow. |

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
checkout: "Checkout when the webhook arrives late" {
  layout: sequence
  customer: "Customer\nbuys goods" { class: actor }
  ordering: "Ordering\ntakes orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
  payment-provider: "Payment provider\nsettles card payments" { class: external }
  customer -> ordering: "submits order via Storefront (HTTPS)"
  ordering -> payment: "requests payment via Order payment"
  payment -> payment-provider: "creates hosted payment \nvia Card payment\n(REST)"
  payment-provider -> payment: "reports result (webhook, up to 10 min late)"
  payment -> ordering: "confirms payment via Pick list"
  ordering -> customer: "sends receipt (e-mail)"
  declined: "card declined" {
    shape: edge-group
    payment -> ordering: "reports the card declined, seen via the queue via Order payment"
    ordering -> customer: "asks for another card"
  }
}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)
