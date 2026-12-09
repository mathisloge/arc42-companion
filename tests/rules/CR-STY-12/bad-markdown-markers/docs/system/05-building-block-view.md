<a id="section-building-block-view"></a>
# Building Block View

The Shop is built from a few blocks.

<!-- arc42:d2 begin id=context-shop src=3f9a1c07be52 -->
![Diagram](diagrams/context-shop.svg)

<details><summary>D2 source</summary>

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
```

</details>
<!-- arc42:d2 end -->
