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
shop-cluster: "Shop cluster\nruns the shop" { class: node }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Node | Runs | Why |
|---|---|---|
| <a id="node-shop-cluster"></a>Shop cluster | [Ordering](05-building-block-view.md#bb-ordering) | One managed cluster, because the operations team runs no machines of its own. |
| <a id="node-backup"></a>Backup store | [Audit](05-building-block-view.md#bb-audit) | Off-site, because the audit log must survive the loss of the cluster. |
