<a id="section-deployment-view"></a>
# Deployment View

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
shop-cluster: "Shop cluster" { class: node
  ordering: "Ordering\ntakes orders" { class: block }
  payment: "Payment\ntakes card payments" { class: block }
}
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop-cluster: "places orders via Storefront (HTTPS)" { class: flow }
shop-cluster -> payment-provider: "requests card payment via Card payment (REST, TLS)" { class: key }
payment-provider -> shop-cluster: "reports a chargeback, for a trivial or viable claim, via Disputes (REST)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Node | Runs | Why |
|---|---|---|
| <a id="node-shop-cluster"></a>Shop cluster | [Ordering](05-building-block-view.md#bb-ordering), [Payment](05-building-block-view.md#bb-payment) | One managed cluster, because the two-person operations team runs no machines of its own. |
