<a id="section-context-and-scope"></a>
## Context and Scope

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
vars: {d2-config: {layout-engine: elk}}
architect: "Architect\ndocuments a system" {class: actor}
arc42-companion: "arc42-companion\nwrites arc42 chapters" {
  class: subject
  if-interview: "Interview" {shape: port}
  if-plugin: "Plugin" {shape: port}
  if-working-tree: "Working tree" {shape: port}
  if-system-link: "System link" {shape: port}
  if-installation: "Installation" {shape: port}
  if-publishing: "Publishing" {shape: port}
  if-ci: "CI" {shape: port}
  if-documentation-site: "Documentation site" {shape: port}
  if-releases: "Releases" {shape: port}
  if-editor-view: "Editor view" {shape: port}
  if-review-page: "Review page" {shape: port}
}
claude-code: "Claude Code\nruns the plugin" {class: external}
user-repository: "User's repository\nholds the documentation and the code" {class: external}
system-repository: "System's repository\nholds the System documentation" {class: external}
npm: "npm registry\nserves the tool" {class: external}
github: "GitHub\nhosts the plugin and its CI" {class: external}
vs-code: "VS Code\nshows diffs and previews" {class: external}
browser: "Browser\nshows the Review page" {class: external}
architect -> arc42-companion.if-interview: "answers, corrects and decides in chat" {class: key}
claude-code -> arc42-companion.if-plugin: "loads the skills and runs their tool calls" {class: flow}
arc42-companion.if-working-tree -> user-repository: "reads pages and code, writes and stages pages" {class: flow}
arc42-companion.if-system-link -> system-repository: "reads and extends the System documentation (git)" {class: flow}
arc42-companion.if-installation -> npm: "gets the tool (npx)" {class: flow}
arc42-companion.if-publishing -> npm: "publishes the tool" {class: flow}
github -> arc42-companion.if-ci: "starts CI on pull requests and pushes" {class: flow}
arc42-companion.if-documentation-site -> github: "publishes the documentation" {class: flow}
arc42-companion.if-releases -> github: "pushes version commits, tags and releases" {class: flow}
arc42-companion.if-editor-view -> vs-code: "opens diff tabs and previews (code)" {class: flow}
arc42-companion.if-review-page -> browser: "opens the Review page of a large write" {class: flow}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-architect"></a>Architect | <a id="if-interview"></a>Interview | Architect | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists |
| <a id="cp-claude-code"></a>Claude Code | <a id="if-plugin"></a>Plugin | Claude Code | skill loading, tool calls, the language model's turns | the registered tool `review_write` |
| <a id="cp-user-repository"></a>User's repository | <a id="if-working-tree"></a>Working tree | arc42-companion | pages, Setup record, code, tracked files, git's index | unstaged pages, staged files, the ignored folder `.arc42/` |
| <a id="cp-system-repository"></a>System's repository | <a id="if-system-link"></a>System link | arc42-companion | pages and Setup record of the System documentation | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable |
| <a id="cp-npm"></a>npm registry | <a id="if-installation"></a>Installation | arc42-companion | the package `arc42-companion` at the pinned version | — |
| [npm registry](#cp-npm) | <a id="if-publishing"></a>Publishing | arc42-companion | whether the published version is available | dev releases under the tag `dev`, final releases under `latest` |
| <a id="cp-github"></a>GitHub | <a id="if-ci"></a>CI | GitHub | pull request and push events | check results |
| [GitHub](#cp-github) | <a id="if-releases"></a>Releases | arc42-companion | — | version commits, `v` tags, GitHub releases |
| [GitHub](#cp-github) | <a id="if-documentation-site"></a>Documentation site | arc42-companion | — | this documentation as a website, one version per release and one for `develop` |
| <a id="cp-vs-code"></a>VS Code | <a id="if-editor-view"></a>Editor view | arc42-companion | — | the two sides of each changed file, new files, preview images |
| <a id="cp-browser"></a>Browser | <a id="if-review-page"></a>Review page | arc42-companion | — | one local HTML page per large write |
