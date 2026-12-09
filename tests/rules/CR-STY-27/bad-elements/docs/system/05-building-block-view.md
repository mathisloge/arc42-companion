<a id="section-building-block-view"></a>
# Building Block View

The Shop at this level.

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
b1: "Block 1\nholds part 1" { class: block }
b2: "Block 2\nholds part 2" { class: block }
b3: "Block 3\nholds part 3" { class: block }
b4: "Block 4\nholds part 4" { class: block }
b5: "Block 5\nholds part 5" { class: block }
b6: "Block 6\nholds part 6" { class: block }
b7: "Block 7\nholds part 7" { class: block }
b8: "Block 8\nholds part 8" { class: block }
b9: "Block 9\nholds part 9" { class: block }
b10: "Block 10\nholds part 10" { class: block }
b11: "Block 11\nholds part 11" { class: block }
b12: "Block 12\nholds part 12" { class: block }
b13: "Block 13\nholds part 13" { class: block }
b14: "Block 14\nholds part 14" { class: block }
b15: "Block 15\nholds part 15" { class: block }
b16: "Block 16\nholds part 16" { class: block }
b17: "Block 17\nholds part 17" { class: block }
b18: "Block 18\nholds part 18" { class: block }
b19: "Block 19\nholds part 19" { class: block }
b20: "Block 20\nholds part 20" { class: block }
b1 -> b2:"hands over part 1" { class: flow }
b2 -> b3:"hands over part 2" { class: flow }
b3 -> b4:"hands over part 3" { class: flow }
b4 -> b5:"hands over part 4" { class: flow }
b5 -> b6:"hands over part 5" { class: flow }
b6 -> b7:"hands over part 6" { class: flow }
b7 -> b8:"hands over part 7" { class: flow }
b8 -> b9:"hands over part 8" { class: flow }
b9 -> b10:"hands over part 9" { class: flow }
b10 -> b11:"hands over part 10" { class: flow }
b11 -> b12:"hands over part 11" { class: flow }
b12 -> b13:"hands over part 12" { class: flow }
b13 -> b14:"hands over part 13" { class: flow }
b14 -> b15:"hands over part 14" { class: flow }
b15 -> b16:"hands over part 15" { class: flow }
b16 -> b17:"hands over part 16" { class: flow }
b17 -> b18:"hands over part 17" { class: flow }
b18 -> b19:"hands over part 18" { class: flow }
b19 -> b20:"hands over part 19" { class: flow }
b20 -> b1:"hands over part 20" { class: flow }
b1 -> b2:"hands over part 21" { class: flow }
```
