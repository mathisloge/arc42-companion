<a id="section-context-and-scope"></a>
## Context and Scope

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
architect: "Architect\ndocuments a system" {class: actor}
arc42-companion: "arc42-companion\nwrites arc42 chapters" {class: subject}
claude-code: "Claude Code\nruns the plugin" {class: external}
user-repository: "User's repository\nholds the documentation and the code" {class: external}
system-repository: "System's repository\nholds the System documentation" {class: external}
npm: "npm registry\nserves the tool" {class: external}
github: "GitHub\nhosts the plugin and its CI" {class: external}
vs-code: "VS Code\nshows diffs and previews" {class: external}
browser: "Browser\nshows the Review page" {class: external}
architect -> arc42-companion: "answers, corrects and decides in chat" {class: key}
arc42-companion -> architect: "asks, challenges and shows each change" {class: flow}
claude-code -> arc42-companion: "loads the skills and runs their tool calls" {class: flow}
arc42-companion -> claude-code: "registers the tool review_write" {class: flow}
user-repository -> arc42-companion: "gives pages, code and git state" {class: flow}
arc42-companion -> user-repository: "writes pages and stages accepted changes" {class: flow}
system-repository -> arc42-companion: "gives the System documentation (shallow git fetch)" {class: flow}
arc42-companion -> system-repository: "adds the level-1 entry or a shell (local checkout)" {class: flow}
npm -> arc42-companion: "gives the tool (npx)" {class: flow}
arc42-companion -> npm: "publishes the tool" {class: flow}
github -> arc42-companion: "starts CI on pull requests and pushes" {class: flow}
arc42-companion -> github: "pushes version commits, tags and releases" {class: flow}
arc42-companion -> vs-code: "opens diff tabs and previews (code)" {class: flow}
arc42-companion -> browser: "opens the Review page of a large write" {class: flow}
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Partner | Input | Output |
|---|---|---|
| <a id="cp-architect"></a>Architect | answers, corrections, yes or no to each write | questions, proposals, Change summaries, hand-off lists |
| <a id="cp-claude-code"></a>Claude Code | skill loading, tool calls, the language model's turns | the registered tool `review_write` |
| <a id="cp-user-repository"></a>User's repository | pages, Setup record, code, tracked files, git's index | unstaged pages, staged files, the ignored folder `.arc42/` |
| <a id="cp-system-repository"></a>System's repository | pages and Setup record of the System documentation | the subsystem's level-1 entry, or a System documentation shell, when a local checkout is writable |
| <a id="cp-npm"></a>npm registry | the package `arc42-companion` at the pinned version | dev releases under the tag `dev`, final releases under `latest` |
| <a id="cp-github"></a>GitHub | pull request and push events | version commits, `v` tags, GitHub releases, the documentation site |
| <a id="cp-vs-code"></a>VS Code | | the two sides of each changed file, new files, preview images |
| <a id="cp-browser"></a>Browser | | one local HTML page per large write |
