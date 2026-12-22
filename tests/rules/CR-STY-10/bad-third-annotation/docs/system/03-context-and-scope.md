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
shop: "Shop" { class: subject; annotation: "single point of failure" }
payment-provider: "Payment provider" { class: external }
shop -> payment-provider: "card payment" { class: key }
payment-provider.annotation: "no contract yet"
payment-provider.annotation.shape: box
(shop -> payment-provider)[0].annotation: "times out after 30 s"
warehouse: "Warehouse" { class: external; annotation: "a fourth is not reported again" }
```
