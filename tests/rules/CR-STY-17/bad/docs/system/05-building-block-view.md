<a id="section-building-block-view"></a>
# Building Block View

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
payment: "Payment\ntakes card payments" { class: block; shape: cylinder }
payment-provider: "Payment provider" { class: external; style.fill: red }
audit: "Audit log\nkeeps every change" {
  class: block
  icon: https://icons.example.com/log.svg
  style: { stroke: blue }
}
note: "Remember" { shape: page }
payment -> payment-provider: "requests card payment (REST)" { class: key; style.stroke-dash: 3 }
audit.annotation: "grows without limit" { style.stroke: red }
```
