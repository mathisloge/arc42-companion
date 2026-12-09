<a id="section-concepts"></a>
## Cross-cutting Concepts

<a id="concept-domain-model"></a>
### Domain model

An order belongs to one customer and is paid by at most one payment at a time; a failed payment leaves the order open for another.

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
customer: "Customer" { class: actor }
order: "Order\nwhat the customer buys" { class: block }
payment: "Payment" { class: block }
customer -> order: "places" { class: flow }
order -> payment: "is paid by" { class: key }
```

**Why.** Ordering and Payment both change an order, and each team named its objects differently until the model was written down.

**Limits.** Refunds are not modelled; the provider holds them.

*Applies to*: [Ordering](05-building-block-view.md#bb-ordering), [Payment](05-building-block-view.md#bb-payment)
