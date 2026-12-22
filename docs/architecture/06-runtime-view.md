<a id="section-runtime-view"></a>
## Runtime View

<a id="rs-01"></a>
### RS-01 Review of a large write

| | |
|---|---|
| Why kept | Shows how [QG-02](01-introduction-and-goals.md#qg-02) holds on both hosts: the write stays unstaged until the architect answers ([QS-03](10-quality-requirements.md#qs-03)). |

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
review: "Review of a large write" {
  shape: sequence-diagram
  architect: "Architect\ndocuments a system" {class: actor}
  skills: "Skills\ninterview the architect and write chapters" {class: block}
  tool-package: "Tool package\nruns every deterministic step" {class: block}
  review-pane: "Review pane\nshows a write beside the chat" {class: block}
  browser: "Browser\nshows the Review page" {class: external}
  user-repository: "User's repository\nholds the documentation and the code" {class: external}
  architect -> skills: "answers the last stage of an Entry"
  skills -> user-repository: "writes the files, unstaged"
  skills -> tool-package: "runs changes --open"
  tool-package -> skills: "prints the Change summary"
  skills -> review-pane: "in VS Code: hands over the paths (review_write)"
  review-pane -> tool-package: "runs changes --json --preview"
  tool-package -> review-pane: "gives the review view"
  tool-package -> browser: "outside VS Code: opens the Review page"
  skills -> architect: "shows the Change summary and asks yes or no"
  architect -> skills: "answers"
  skills -> user-repository: "on yes: stages every file (git add)"
  skills -> user-repository: "on no: restores tracked files, deletes new ones"
}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

Leaves out the workspace fallback for files git cannot restore, and the click on the review pane's buttons, which runs the same two git steps.

<a id="rs-02"></a>
### RS-02 One check run through the modules

| | |
|---|---|
| Why kept | Shows where all waiting ends, which [Async shell, pure core](08-concepts.md#concept-async-shell) rests on, and how [QG-04](01-introduction-and-goals.md#qg-04) gets the same findings each time. |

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
check: "One check run through the modules" {
  shape: sequence-diagram
  cli: "cli\nparses arguments and sets the exit code" {class: block}
  commands: "commands\nruns one subcommand" {class: block}
  workspace: "workspace\nloads every unit once" {class: block}
  engine: "engine\nruns the rules over the units" {class: block}
  rules: "rules\ndecides one condition per rule" {class: block}
  domain: "domain\nreads chapters into typed views" {class: block}
  report: "report\nlays out the findings" {class: block}
  cli -> commands: "calls check"
  commands -> workspace: "opens the workspace"
  workspace -> workspace: "reads pages, fetches the system, runs D2.js"
  workspace -> commands: "gives an immutable snapshot"
  commands -> engine: "asks for the narrowed check"
  engine -> rules: "runs each rule on each unit"
  rules -> domain: "asks for a view"
  domain -> rules: "gives typed objects with locations"
  rules -> engine: "gives findings"
  engine -> commands: "gives findings with owners, sorted"
  commands -> report: "asks for the text"
  report -> commands: "gives the report"
  commands -> cli: "gives the exit code"
}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

<a id="rs-03"></a>
### RS-03 A push to develop becomes a dev release

| | |
|---|---|
| Why kept | The version commit back into the repository looks redundant, and [CON-03](02-architecture-constraints.md#con-03) makes it necessary. |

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
release: "A push to develop becomes a dev release" {
  shape: sequence-diagram
  github: "GitHub\nhosts the plugin and its CI" {class: external}
  ci-scripts: "CI and release\nchecks and releases the plugin" {class: block}
  tool-package: "Tool package\nruns every deterministic step" {class: block}
  npm: "npm registry\nserves the tool" {class: external}
  github -> ci-scripts: "reports a push to develop"
  ci-scripts -> ci-scripts: "writes the dev version into every version file"
  ci-scripts -> github: "pushes the version commit and its tag"
  ci-scripts -> tool-package: "builds and packs"
  ci-scripts -> npm: "publishes under the tag dev"
  ci-scripts -> npm: "waits until the version is served"
  ci-scripts -> tool-package: "resolves the run command with npx"
}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

Leaves out the push to `main`, which also writes the changelog, creates a GitHub release and merges `main` back into `develop`.
