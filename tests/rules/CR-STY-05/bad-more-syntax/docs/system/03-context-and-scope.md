<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.

```d2
# arc42:style begin
vars: {
  d2-config: {
    layout-engine: tala
    theme-id: 0
    dark-theme-id: 200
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
vars: { d2-config: { theme-id: 4 } }
items: { shape: sql_table; id: int { constraint: primary_key } }
flow: { shape: sequence_diagram; a -> b }
later: { shape: sequence-diagram; a -> b }
levels: { shape: hierarchy; a -> b }
```
