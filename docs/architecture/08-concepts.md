<a id="section-concepts"></a>
## Cross-cutting Concepts

### User experience

<a id="concept-write-review"></a>
#### Write review

A skill writes its files unstaged, shows the output of `changes` in the chat, and asks once for the whole write.
Yes runs `git add` on every file of the write, and no runs `git restore` on the tracked files and deletes the new ones.

**Why.** Earlier accepted writes are staged, so the unstaged change is exactly the proposal that [QG-02](01-introduction-and-goals.md#qg-02) wants the user to see ([ADR-0026](../adr/0026-skills-present-through-text-rules-and-the-cli-a-write-is-reviewed-unstaged.md#adr-0026)).

**Limits.** Outside a git repository, and for a file with unstaged changes or an untracked one, `git restore` would lose the user's own work.
There the skill writes its proposal into copies under `.arc42/proposed/` and copies them over on yes.

*Applies to*: [Skills](05-building-block-view.md#bb-skills), [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane) · *Code*: [reviewer](../../ts/commands/reviewer.ts)

### Architecture and design patterns

<a id="concept-import-direction"></a>
#### Imports point one way

A module imports only the modules its arrows reach.
The arrows show the only allowed import direction, and the dependency check in CI fails any other import:

```text
cli       ──▶ commands
commands  ──▶ workspace, engine, report, domain, diagrams, q42
engine    ──▶ rules, workspace, domain (Open points)
report    ──▶ engine, workspace (types of the result; `commentIn` for the ignore comment)
rules     ──▶ domain, q42, workspace (types: `DocumentationUnit`, `Location`, `ChapterKey`)
domain    ──▶ document, labels, workspace, diagrams, entries (a board's types, how a D2 key is read, the style markers, a page's diagrams and their identity)
workspace ──▶ document, diagrams, labels, entries (the ADR id and the `bb-` prefix)
diagrams  ──▶ document          (a page's diagram blocks and its Format)
document, labels, q42, entries: import no other module
```

**Why.** Page syntax ends in `document` and Site differences end in `workspace`, which holds only while nothing above reaches past them.

**Limits.** dependency-cruiser also fails on cycles, on a catalogue rule importing anything but `rules` and `domain`, and on tests importing anything but `cli`.
For the review pane it fails on any reach into `ts/` but a type-only import of `ts/commands/review-view.ts` by `draw-view.ts`, and on `review-view.ts` importing anything.
An inline `import { type … }` in `hooks/` leaves a side-effect import behind, which the oxlint rule `no-import-type-side-effects` fails instead.

*Applies to*: [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane) · *Code*: [dependency rules](../../.dependency-cruiser.cjs)

<a id="concept-async-shell"></a>
#### Async shell, pure core

All waiting happens once, up front: `openWorkspace` reads every page, resolves every System documentation, including the fetch, runs D2.js on every diagram of the run's units, and returns an immutable snapshot.
`domain`, `rules`, `engine` and `report` are synchronous and pure over that snapshot.

**Why.** There are three waits, the file reads, the fetch and D2.js, and all fit in the load phase.
Async from the ground up was rejected: every reader and rule would return a promise, and rules would gain `await` and the risk of floating promises with no benefit.

**Limits.** `openWorkspace`, the file-writing commands and `run` are async, and so is the one-time load of the rule catalogue (`ts/rules/index.ts`, dynamic imports of `catalogue/*.ts` at module load).
The rules themselves stay synchronous.

*Applies to*: [workspace](05-building-block-view.md#bb-workspace), [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules), [engine](05-building-block-view.md#bb-engine), [report](05-building-block-view.md#bb-report) · *Code*: [workspace](../../ts/workspace/index.ts)

<a id="concept-adapters"></a>
#### Adapters where something varies

A seam exists only where two real variants do.
There are four: the page format (Markdown and AsciiDoc), the Site (plain and Antora), fetching another repository (git, and the redirect of the tests), and showing a write for review (VS Code and the Review page).

**Why.** Each of these differences would otherwise be a branch in every module that meets it, against [QG-05](01-introduction-and-goals.md#qg-05).

**Limits.** Everything else is a plain module.
Reading the unit's own repository (`ts/workspace/repository.ts`) is no seam: it runs the real `git` read-only in the load phase, and tests stage a real repository.

*Applies to*: [document](05-building-block-view.md#bb-document), [workspace](05-building-block-view.md#bb-workspace), [commands](05-building-block-view.md#bb-commands) · *Code*: [formats](../../ts/document/formats/index.ts)

<a id="concept-rules-read-the-domain"></a>
#### Rules read the domain, not the markup

A Check rule sees typed, located domain objects (`QualityGoal`, `Stakeholder`, `Scenario`, …) that `domain` builds once per unit.
Neither Markdown nor AsciiDoc appears in a rule.

**Why.** In the earlier Python tool rules read raw pages, and every rule had its own table and Label matching, so a form change touched many rules.

**Limits.** `scripts/check-format-locality.mjs` fails on a format name, a page suffix (`.md`, `.adoc`, also ending a file name) or page syntax in a literal of a `ts/` file outside `ts/document/` and the Antora Site files.
Page syntax there means `<!--`, `include::`, `xref:`, a code fence, and AsciiDoc's block delimiter lines, anchors `[[`, tables `|===`, block attribute lines such as `[source` or `[d2`, and heading lines `= …`.
Only string, template and regular-expression literals count: comments, identifiers, import paths and a capitalised format name in a message do not.
`ts/labels/` may name a page suffix for its bundled help text.

*Applies to*: [document](05-building-block-view.md#bb-document), [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules) · *Code*: [locality check](../../scripts/check-format-locality.mjs)

### Under the hood

<a id="concept-findings-are-data"></a>
#### Findings are data, failures are exceptions

A document that breaks a Check rule yields `Finding`s and never throws.
Only usage and environment problems throw (`UsageError`, `EnvironmentError`), and only `cli` turns them into exit code 2.

**Why.** <!-- arc42:todo --> Open point: no source states the reason.

**Limits.** <!-- arc42:todo --> Open point: no source names a case this rule does not cover.

*Applies to*: [rules](05-building-block-view.md#bb-rules), [engine](05-building-block-view.md#bb-engine), [commands](05-building-block-view.md#bb-commands), [cli](05-building-block-view.md#bb-cli) · *Code*: [errors](../../ts/commands/io.ts)

<a id="concept-locations"></a>
#### Locations, not owners

Every domain object and every `Finding` carries a `Location` (`file`, `line`).
`engine` derives the owning skill from the location, the "owner of the page".

**Why.** The chapter that holds a line already decides which skill owns it, so a rule does not repeat it.

**Limits.** A rule names an owner itself where the catalogue fixes one.

*Applies to*: [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules), [engine](05-building-block-view.md#bb-engine) · *Code*: [owner of the page](../../ts/engine/owner.ts)

<a id="concept-deterministic-output"></a>
#### Deterministic output

Findings are sorted by unit, severity and catalogue order, paths are POSIX and relative to the working directory, and nothing reads the clock or randomness.

**Why.** [QG-03](01-introduction-and-goals.md#qg-03) promises the same findings each time, and the `changes` cases compare whole outputs with expected files.

**Limits.** The expected files that hold a diagram sketch are rewritten whenever D2, the bundled style, the overlay or the view changes ([RISK-07](11-technical-risks.md#risk-07)).

*Applies to*: [engine](05-building-block-view.md#bb-engine), [report](05-building-block-view.md#bb-report), [commands](05-building-block-view.md#bb-commands) · *Code*: [engine](../../ts/engine/index.ts)

### Development

<a id="concept-tested-through-run"></a>
#### Tested through run

Every behaviour of the tool is tested through `run(argv, io)`, with no test below it.
When a behaviour is hard to reach through the command line, the module has the wrong shape and is reshaped.

- **Rule cases.** One vitest file runs every `tests/rules/<rule-id>/good*` and `bad*` folder through `run(["check", "--json"], io)` and compares with `expected.json` (good: no finding of that rule). Adding a rule never touches the harness.
- **Git in rule cases.** A case folder holding the marker `repository` is staged as a git repository that tracks every file in it, for the rules that read tracked files. Every other case runs outside any repository: the harness stops git's search for a repository above the staging folder. The marker is the harness's one rule-agnostic switch for git, beside `siblings/`, `remotes/`, `args.json` and `no-d2`.
- **Subcommand cases.** `tree`, `d2`, `d2 read-back`, `d2 preview`, `q42`, `todos`, `bridge verify`, `changes`, `place`, `markup` and `contrast` are tested the same way.
- **`changes` cases** compare the text, the `--json` and, for `--open` outside VS Code, the written Review page and the recording browser's calls with expected files. The optional `options.json` adds arguments to every run (`--preview`) and a stand-in rasteriser that fails. The review view is part of each case's expected `--json`, each sketch's SVG text in full, so the review pane's layout is tested through `run`.
- **What tests pass as `io`:** the working copy of a case folder and string buffers, the redirecting fetcher and, where they need one, a recording editor, a recording browser, or a stand-in D2.js or rasteriser. The reviewers are real in every test: a `changes --open` case runs them over the recording editor or browser.
- **Coverage.** The rule registry, the catalogue in [check rules](../spec/check-rules.md) and the case folders must agree, which the rule-coverage check verifies from the TypeScript registry.

**Why.** Tests that know only the command line survive any change inside the modules.
Spawning the built CLI in every test was rejected: it is slower and adds nothing over calling `run` with the same `argv`.

**Limits.** The bin has one smoke test of its own, which also covers the environment-built browser with a recording `$BROWSER`.
The review pane's `hooks/*.test.ts` run under `claude plugin test`, offline and with no model, through `scripts/test-mod.mjs`.
That script tests a copy of the manifest and `hooks/`, because `claude plugin test` at the root would also run vitest's files, and CI runs it in the plugin smoke-test job.
The mod's tests keep only drawing and interaction, with one case per branch of `chooseCli`, and answer its CLI calls with fixture texts.
A vitest test holds those texts to what `run` prints, `review` and its SVG texts included, so the two cannot drift.
Another holds `{ <format>: <SHA-256 of review-view.ts> }`, so an edit of the view's types without a new `format` fails.

*Applies to*: [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane) · *Code*: [rule cases](../../tests/rules/)

<a id="concept-declared-once"></a>
#### Declared once

A strict form, an Entry kind, a text form or a fact two rules need is declared in one place, and recognising it and reading it go through the same matcher.

- **Forms** live in `ts/domain/forms.ts`, and a reader takes their rows typed by column name (`FormRow`), never by position.
- **Entry kinds** live in [entries](05-building-block-view.md#bb-entries), the ADR ids and the id token included. No other module writes an Entry prefix, id pattern or kind name, pads an id, tests a slug, builds an ADR comparison key or changes an anchor's case.
- **Text forms** live in `ts/domain/text.ts` ([Text forms](05-building-block-view.md#text-forms)). No rule or reader composes one inline.
- **What a cell of an interface table names** is decided in `ts/domain/interface-rows.ts`, for rules, Shared elements and the Change summary alike.
- **Facts two rules need** are offered by a view. The `diagrams` view gives an edge's label without its technology, once per edge, as its *edge description* (CR-BP-06, CR-STY-25). `isEnglish` (`ts/domain/labels.ts`) says whether a unit is English: every English-only rule asks it, CR-STY-25 included, and none reads `record.language`.

**Why.** CR-SET-06 says whether a chapter is in its form, and a reader then reads that form, so two matchers could disagree about the same page.

**Limits.** `shared/companion/arc42-entries.js` runs in the browser and cannot import `entries`.
Its block of Entry kinds is generated with `pnpm build && node scripts/entry-kinds-script.mjs --write`, as the Setup record schema is, and the script's check mode fails when the block is stale.

*Applies to*: [entries](05-building-block-view.md#bb-entries), [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules), [Shared reference](05-building-block-view.md#bb-shared-reference) · *Code*: [forms](../../ts/domain/forms.ts)

<a id="concept-one-source-copied"></a>
#### One source, committed copies

Text that several skills follow is written once under `shared/`, and `scripts/build-shared-reference.mjs` copies it into the `references/` folder of every skill, where the copies are committed.

**Why.** An installed plugin has no build step ([CON-02](02-architecture-constraints.md#con-02)), and a skill that is copied out on its own has to stay complete and correctly licensed ([CON-01](02-architecture-constraints.md#con-01)).

**Limits.** An edit in a copy is lost at the next build, and CI fails when a copy differs from its source.
Data that a script needs is not copied: it lives in the tool package, as the Q42 list does.

*Applies to*: [Shared reference](05-building-block-view.md#bb-shared-reference), [Skills](05-building-block-view.md#bb-skills), [CI and release](05-building-block-view.md#bb-ci-scripts) · *Code*: [build step](../../scripts/build-shared-reference.mjs)

<a id="concept-one-version"></a>
#### One version for plugin and tool

The plugin, its marketplace, its npm package and the pinned run command carry the same version, and CI writes it into all of them in one commit.

**Why.** The skills call the tool at exactly the version they were written for, and Claude Code updates the plugin only on a new version ([CON-03](02-architecture-constraints.md#con-03)).

**Limits.** A checkout that is loaded as a plugin can hold a build older than its source under the same version string.
The review pane therefore also compares the review view's `format` before it draws.

*Applies to*: [Skills](05-building-block-view.md#bb-skills), [Shared reference](05-building-block-view.md#bb-shared-reference), [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane), [CI and release](05-building-block-view.md#bb-ci-scripts) · *Code*: [version check](../../scripts/check-version-agreement.mjs)

<a id="concept-guardrails"></a>
#### Mechanical guardrails in CI

A rule about the code's shape holds only through a check that fails the pull request.
Beside the import direction and the format locality above, CI runs:

- **Types:** `tsc` strict, with no `any` in exported types.
- **Lint and format:** oxlint with type-aware rules, and Prettier.
- **Dead code:** knip, with no unused files, exports or dependencies. `hooks/register.tsx` and `hooks/*.test.ts` are entries, so a file only the mod imports counts as used.
- **Package:** publint on `package.json`.

**Why.** <!-- arc42:todo --> Open point: no source states the reason; coding agents build most tickets, which may be it.

**Limits.** `hooks/register.tsx` and the mod's tests are outside the typecheck ([RISK-03](11-technical-risks.md#risk-03)).

*Applies to*: [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane), [CI and release](05-building-block-view.md#bb-ci-scripts) · *Code*: [pull request workflow](../../.github/workflows/pr.yml)
