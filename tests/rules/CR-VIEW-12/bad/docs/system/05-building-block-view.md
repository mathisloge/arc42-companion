<a id="section-building-block-view"></a>
# Building Block View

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
shop: "Shop" { class: boundary
  ordering: "Ordering\ntakes orders" { class: block }
  search: "Search\nfinds goods" { class: block }
}
shop.ordering -> shop.search: "looks up goods (in-process)" { class: key }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

<a id="bb-ordering"></a>
## Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |

<a id="bb-audit"></a>
## Audit

| | |
|---|---|
| Responsibility | Keeps every order change for the yearly audit. |
