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
shop-cluster: "Shop cluster" { class: node
  order-intake: "Order intake" { class: block }
  order-state: "Order state" { class: block }
}
payment-host: "Payment host" { class: node
  payment: "Payment" { class: block }
}
shop-cluster.order-state -> payment-host.payment: "requests payment (HTTPS)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Node | Runs | Why |
|---|---|---|
| <a id="node-shop-cluster"></a>Shop cluster | [Order intake](05-building-block-view.md#bb-order-intake), [Order state](05-building-block-view.md#bb-order-state) | One managed cluster, because the two-person operations team runs no machines of its own. |
| <a id="node-payment-host"></a>Payment host | <!-- arc42:todo --> Open point: whether Payment moves into the cluster is not decided | A host of its own, so that only it falls under the card-data audit. |

## Test

The test environment runs every block on one machine.

| Node | Runs | Why |
|---|---|---|
| <a id="node-test-machine"></a>Test machine | [Ordering](05-building-block-view.md#bb-ordering), [Payment](05-building-block-view.md#bb-payment) | One machine per pull request, rebuilt for each run. |
