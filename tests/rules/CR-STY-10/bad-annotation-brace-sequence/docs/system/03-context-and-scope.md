<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.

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
layout: sequence
shop: "Shop" { class: subject }
payment-provider: "Payment provider" { class: external }
shop -> payment-provider: "requests card payment" { class: flow }
declined: "payment declined" {
  shape: edge-group
  annotation: "one order in fifty"
  payment-provider -> shop: "reports the refusal" { class: flow }
  retried: "customer retries" {
    shape: edge-group
    annotation: "at most twice"
    shop -> payment-provider: "requests card payment again" { class: flow }
  }
}
```
