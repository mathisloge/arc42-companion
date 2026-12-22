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
b1: "Block 1\nholds part 1" { class: block; if-part-1: "Part 1" { shape: port } }
b2: "Block 2\nholds part 2" { class: block; if-part-2: "Part 2" { shape: port } }
b3: "Block 3\nholds part 3" { class: block; if-part-3: "Part 3" { shape: port } }
b4: "Block 4\nholds part 4" { class: block; if-part-4: "Part 4" { shape: port } }
b5: "Block 5\nholds part 5" { class: block; if-part-5: "Part 5" { shape: port } }
b6: "Block 6\nholds part 6" { class: block; if-part-6: "Part 6" { shape: port } }
b7: "Block 7\nholds part 7" { class: block; if-part-7: "Part 7" { shape: port } }
b8: "Block 8\nholds part 8" { class: block; if-part-8: "Part 8" { shape: port } }
b9: "Block 9\nholds part 9" { class: block; if-part-9: "Part 9" { shape: port } }
b10: "Block 10\nholds part 10" { class: block; if-part-10: "Part 10" { shape: port } }
b11: "Block 11\nholds part 11" { class: block; if-part-11: "Part 11" { shape: port } }
b12: "Block 12\nholds part 12" { class: block; if-part-12: "Part 12" { shape: port } }
b13: "Block 13\nholds part 13" { class: block; if-part-13: "Part 13" { shape: port } }
b14: "Block 14\nholds part 14" { class: block; if-part-14: "Part 14" { shape: port } }
b15: "Block 15\nholds part 15" { class: block; if-part-15: "Part 15" { shape: port } }
b16: "Block 16\nholds part 16" { class: block; if-part-16: "Part 16" { shape: port } }
b17: "Block 17\nholds part 17" { class: block; if-part-17: "Part 17" { shape: port } }
b18: "Block 18\nholds part 18" { class: block; if-part-18: "Part 18" { shape: port } }
b19: "Block 19\nholds part 19" { class: block; if-part-19: "Part 19" { shape: port } }
b20: "Block 20\nholds part 20" { class: block; if-part-20: "Part 20" { shape: port } }
b21: "Block 21\nholds part 21" { class: block; if-part-21: "Part 21" { shape: port } }
b22: "Block 22\nholds part 22" { class: block; if-part-22: "Part 22" { shape: port } }
b23: "Block 23\nholds part 23" { class: block; if-part-23: "Part 23" { shape: port } }
b24: "Block 24\nholds part 24" { class: block; if-part-24: "Part 24" { shape: port } }
b25: "Block 25\nholds part 25" { class: block; if-part-25: "Part 25" { shape: port } }
b26: "Block 26\nholds part 26" { class: block; if-part-26: "Part 26" { shape: port } }
```
