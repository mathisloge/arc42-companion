<a id="section-runtime-view"></a>
## Runtime View

<a id="rs-01"></a>
### RS-01 Review of a large write

| | |
|---|---|
| Why kept | Shows how [QG-02](01-introduction-and-goals.md#qg-02) holds on both hosts: the write stays unstaged until the architect answers ([QS-04](10-quality-requirements.md#qs-04)). |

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
layout: sequence
architect: "Architect\ndocuments a system" {class: actor}
skills: "Skills\ninterview the architect and write chapters" {class: block}
tool-package: "Tool package\nruns every deterministic step" {class: block}
review-pane: "Review pane\nshows a write beside the chat" {class: block}
browser: "Browser\nshows the Review page" {class: external}
user-repository: "User's repository\nholds the documentation and the code" {class: external}
architect -> skills: "answers the last stage of an Entry via Interview"
skills -> user-repository: "writes the files, unstaged, via Working tree"
skills -> tool-package: "runs changes --open via Run command"
tool-package -> skills: "prints the Change summary"
skills -> review-pane: "in VS Code: hands over the paths via review_write"
review-pane -> tool-package: "runs changes --json --preview via Review view"
tool-package -> review-pane: "gives the review view"
tool-package -> browser: "outside VS Code: shows the write via Review page"
skills -> architect: "shows the Change summary and asks yes or no"
architect -> skills: "answers"
skills -> user-repository: "on yes: stages every file (git add)"
skills -> user-repository: "on no: restores tracked files, deletes new ones"
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

Leaves out the workspace fallback for files git cannot restore, and the click on the review pane's buttons, which runs the same two git steps.

<a id="rs-02"></a>
### RS-02 One check run through the modules

| | |
|---|---|
| Why kept | Shows where all waiting ends, which [Async shell, pure core](08-concepts.md#concept-async-shell) rests on, and how [QG-03](01-introduction-and-goals.md#qg-03) gets the same findings each time. |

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
layout: sequence
cli: "cli\nparses arguments and sets the exit code" {class: block}
commands: "commands\nruns one subcommand" {class: block}
workspace: "workspace\nloads the units a run needs" {class: block}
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
layout: sequence
github: "GitHub\nhosts the plugin and its CI" {class: external}
ci-scripts: "CI and release\nchecks and releases the plugin" {class: block}
tool-package: "Tool package\nruns every deterministic step" {class: block}
npm: "npm registry\nserves the tool" {class: external}
github -> ci-scripts: "reports a push to develop via CI"
ci-scripts -> ci-scripts: "writes the dev version into every version file"
ci-scripts -> github: "pushes the version commit and its tag via Releases"
ci-scripts -> tool-package: "builds and packs"
ci-scripts -> npm: "publishes under the tag dev via Publishing"
ci-scripts -> npm: "waits until the version is served"
ci-scripts -> tool-package: "resolves the run command with npx"
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

Leaves out the push to `main`, which also writes the changelog, creates a GitHub release and merges `main` back into `develop`.
