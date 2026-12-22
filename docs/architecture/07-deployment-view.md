<a id="section-deployment-view"></a>
## Deployment View

A user's machine with the installed plugin, and the CI that releases it:

```d2
# arc42:style begin
vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
    theme-overrides: {N1: "#172033"; N2: "#475569"; N3: "#94a3b8"; N4: "#cbd5e1"; N5: "#e2e8f0"; N6: "#f1f5f9"; N7: "#ffffff"; B1: "#51617a"; B2: "#51617a"; B3: "#dbe4f0"; B4: "#eaf0f8"; B5: "#f3f6fb"; B6: "#ffffff"; AA2: "#51617a"; AA4: "#dbe4f0"; AA5: "#eaf0f8"; AB4: "#dbe4f0"; AB5: "#eaf0f8"}
    dark-theme-overrides: {N1: "#e8edf5"; N2: "#b3bfd0"; N3: "#64748b"; N4: "#475569"; N5: "#334155"; N6: "#1b2536"; N7: "#0d1422"; B1: "#8fa1ba"; B2: "#8fa1ba"; B3: "#2a3850"; B4: "#141e30"; B5: "#1a263b"; B6: "#223049"; AA2: "#8fa1ba"; AA4: "#2a3850"; AA5: "#1a263b"; AB4: "#2a3850"; AB5: "#1a263b"}
  }
}
classes: {
  subject: {shape: rectangle; style: {fill: "#0f766e"; stroke: "#0d9488"; font-color: "#ffffff"; stroke-width: 3; border-radius: 10}}
  block: {shape: rectangle; style: {border-radius: 10}}
  external: {shape: rectangle; style: {fill: transparent; stroke-dash: 4; border-radius: 10}}
  actor: {shape: person; label.near: outside-top-center; style: {fill: "#5b6b82"; stroke: "#8291a8"}}
  boundary: {shape: rectangle; style: {stroke: "#0d9488"; stroke-width: 1.5; stroke-dash: 2; border-radius: 14; font-size: 20}}
  node: {shape: rectangle; style: {3d: true; border-radius: 0}}
  flow: {style: {stroke-width: 1.5}}
  key: {style: {stroke: "#0d9488"; stroke-width: 3; bold: true}}
}
# arc42:style end
user-machine: "User's machine\nClaude Code with Node 24" {
  class: node
  skills: "Skills\ninterview the architect and write chapters" {class: block}
  shared-reference: "Shared reference\nholds what several skills follow" {class: block}
  review-pane: "Review pane\nshows a write beside the chat" {class: block}
  tool-package: "Tool package\nruns every deterministic step" {class: block}
}
ci-runner: "CI runner\nGitHub Actions, Ubuntu" {
  class: node
  ci-scripts: "CI and release\nchecks and releases the plugin" {class: block}
}
maintainer-machine: "Maintainer's machine\na checkout of the plugin" {
  class: node
  evaluation: "Evaluation data\nholds Fixtures, Personas and judges" {class: block}
}
npm: "npm registry\nserves the tool" {class: external}
github: "GitHub\nhosts the plugin and its CI" {class: external}
user-machine -> npm: "asks for the tool at the plugin's version via Installation (npx)" {class: key}
ci-runner -> npm: "publishes the tool via Publishing (Trusted Publishing)" {class: flow}
ci-runner -> github: "pushes version commits, tags and releases via Releases (git)" {class: flow}
ci-runner -> github: "publishes the documentation via Documentation site (GitHub Pages)" {class: flow}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Node | Runs | Why |
|---|---|---|
| <a id="node-user-machine"></a>User's machine | [Skills](05-building-block-view.md#bb-skills), [Shared reference](05-building-block-view.md#bb-shared-reference), [Review pane](05-building-block-view.md#bb-review-pane), [Tool package](05-building-block-view.md#bb-tool-package) | The skills work on files in the user's checkout with the user's permissions. The first three come with the plugin's clone, each skill with its own copy of the shared reference, and the tool comes from npm ([CON-02](02-architecture-constraints.md#con-02)). |
| <a id="node-ci-runner"></a>CI runner | [CI and release](05-building-block-view.md#bb-ci-scripts) | npm Trusted Publishing accepts a release only from this repository's workflow, so no publishing token is stored. The runner also builds the [documentation site](https://mathisloge.github.io/arc42-companion/) for `develop` and for each final release ([ADR-0032](../adr/0032-the-documentation-is-a-versioned-site-built-by-zensical-and-mike.md#adr-0032)). |
| <a id="node-maintainer-machine"></a>Maintainer's machine | [Evaluation data](05-building-block-view.md#bb-evaluation) | Pre-tests run on the maintainer's Claude subscription and give fast feedback while a skill is built ([Pre-tests](../spec/evaluation.md#8-pre-tests-during-development)). |
