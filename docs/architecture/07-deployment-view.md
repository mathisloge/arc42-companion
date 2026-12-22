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
  }
}
classes: {
  subject:  { shape: rectangle; style: { stroke-width: 3 } }
  block:    { shape: rectangle }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
  actor:    { shape: person }
  boundary: { shape: rectangle; style: { stroke-dash: 2; fill-pattern: none } }
  node:     { shape: rectangle; style: { 3d: true } }
  flow:     { style: { stroke-width: 1 } }
  key:      { style: { stroke-width: 3 } }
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
user-machine -> npm: "asks for the tool at the plugin's version (npx)" {class: key}
ci-runner -> npm: "publishes the tool (Trusted Publishing)" {class: flow}
ci-runner -> github: "pushes version commits, tags and releases (git)" {class: flow}
ci-runner -> github: "publishes the documentation site (GitHub Pages)" {class: flow}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Node | Runs | Why |
|---|---|---|
| <a id="node-user-machine"></a>User's machine | [Skills](05-building-block-view.md#bb-skills), [Shared reference](05-building-block-view.md#bb-shared-reference), [Review pane](05-building-block-view.md#bb-review-pane), [Tool package](05-building-block-view.md#bb-tool-package) | The skills work on files in the user's checkout with the user's permissions. The first three come with the plugin's clone, each skill with its own copy of the shared reference, and the tool comes from npm ([CON-02](02-architecture-constraints.md#con-02)). |
| <a id="node-ci-runner"></a>CI runner | [CI and release](05-building-block-view.md#bb-ci-scripts) | npm Trusted Publishing accepts a release only from this repository's workflow, so no publishing token is stored. The runner also builds the [documentation site](https://mathisloge.github.io/arc42-companion/) for `develop` and for each final release ([ADR-0032](../adr/0032-the-documentation-is-a-versioned-site-built-by-zensical-and-mike.md#adr-0032)). |
| <a id="node-maintainer-machine"></a>Maintainer's machine | [Evaluation data](05-building-block-view.md#bb-evaluation) | Pre-tests run on the maintainer's Claude subscription and give fast feedback while a skill is built ([Pre-tests](../spec/evaluation.md#8-pre-tests-during-development)). |
