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
shop: "Shop" { class: subject }
payment-provider: "Payment provider" { class: external }
shop -> payment-provider: "card payment" { class: key }
payment: "Payment" { class: block; link: "https://github.com/example/payment/blob/main/docs/payment/01-introduction-and-goals.md" }
```

Payment lives at https://github.com/example/payment/blob/main/docs/payment/01-introduction-and-goals.md and its older notes at [old notes](https://github.com/example/payment/blob/main/docs/payment/01-introduction-and-goals.md.orig).

```d2
payment: "Payment" { class: block; link: "https://github.com/example/payment/blob/main/docs/payment/01-introduction-and-goals.md" }
```
