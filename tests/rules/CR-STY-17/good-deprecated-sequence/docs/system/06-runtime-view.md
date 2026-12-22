<a id="section-runtime-view"></a>
# Runtime View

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
shape: sequence-diagram
payment: "Payment" { class: block }
payment-provider: "Payment provider" { class: external }
payment.note: "retries once" { shape: page }
payment -> payment-provider: "requests card payment" { class: flow }
declined: "payment declined" {
  shape: edge-group
  payment-provider -> payment: "reports the refusal" { class: flow }
}
```
