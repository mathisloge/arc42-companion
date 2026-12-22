<a id="section-context-and-scope"></a>
# Context and Scope

The context diagram is not drawn yet; 3.2 draws the channels.

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders | — |

## Technical Context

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
shop: "Shop\nsells goods to customers" { class: subject }
customer: "Customer\nbuys goods" { class: actor }
shop -> customer: "sends order status (email)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Interface | Channel |
|---|---|
| [Storefront](#if-storefront) | email |
