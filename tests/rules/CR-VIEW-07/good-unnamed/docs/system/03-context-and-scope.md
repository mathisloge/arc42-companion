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
operator: "Operator\nruns the shop" { class: actor }
shop: "Shop\nsells goods to customers" { class: subject
  web: "Web\nserves the storefront" { class: block }
}
customer -> shop.web: "places orders (HTTPS)" { class: flow }
operator -> shop: "changes prices (HTTPS)" { class: flow }
shop -> operator: "reports failures (email)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | — | Customer | orders | order status |
| <a id="cp-operator"></a>Operator | — | Operator | price changes | — |
| [Operator](#cp-operator) | — | Shop | — | failure reports |
