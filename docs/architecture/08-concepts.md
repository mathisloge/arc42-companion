<a id="section-concepts"></a>
## Cross-cutting Concepts

### User experience

<a id="concept-write-review"></a>
#### Write review

A skill writes its files unstaged, shows the output of `changes` in the chat, and asks once for the whole write.
Yes runs `git add` on every file of the write, and no runs `git restore` on the tracked files and deletes the new ones.

**Why.** Earlier accepted writes are staged, so the unstaged change is exactly the proposal that [QG-02](01-introduction-and-goals.md#qg-02) wants the user to see ([ADR-0026](../adr/0026-skills-present-through-text-rules-and-the-cli-a-write-is-reviewed-unstaged.md#adr-0026)).

**Limits.** Git cannot undo a write outside a repository, nor give back the user's own version of a file that was untracked or had unstaged changes.
When one file of a write is such a case, the skill writes the whole proposal into copies under `.arc42/proposed/` and copies them over on yes.

*Applies to*: [Skills](05-building-block-view.md#bb-skills), [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane) · *Code*: [reviewer](../../ts/commands/reviewer.ts)

### Architecture and design patterns

<a id="concept-import-direction"></a>
#### Imports point one way

A module imports only the modules its arrows reach, directly or through other modules.
The dependency check in CI fails any other import:

```text
cli       ──▶ commands
commands  ──▶ workspace, engine, report, domain, diagrams, q42
engine    ──▶ rules, workspace
report    ──▶ engine, workspace
rules     ──▶ domain, q42
domain    ──▶ document, labels, workspace, entries
workspace ──▶ document, diagrams, labels, entries
diagrams  ──▶ document
document, labels, q42, entries: import no other module
```

**Why.** Page syntax ends in `document` and Site differences, but for a few Check rules, end in `workspace`, which holds only while nothing above reaches past them.

**Limits.** Three places have a stricter rule: a Check rule imports only `rules` and `domain`, a test only `cli`, and the review pane only the types of the data it draws.
An import cycle fails too, also between the files of one module.

*Applies to*: [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane) · *Code*: [dependency rules](../../.dependency-cruiser.cjs)

<a id="concept-async-shell"></a>
#### Async shell, pure core

The waiting for a unit happens up front, in `workspace`: a subcommand asks for the units it needs, and each is opened as an immutable snapshot, with the System documentation it belongs to.
For `check` it also fetches other repositories and runs D2.js on the diagrams.
`domain`, `rules`, `engine` and `report` are synchronous and pure over that snapshot.

**Why.** What a check waits for, such as the file reads, the fetch and D2.js, all fits in the load phase.
Async from the ground up was rejected: every reader and rule would return a promise, and rules would gain `await` and the risk of floating promises with no benefit.

**Limits.** A subcommand still waits for its own input and output, such as writing files, drawing a diagram or reading another version of a page.

*Applies to*: [workspace](05-building-block-view.md#bb-workspace), [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules), [engine](05-building-block-view.md#bb-engine), [report](05-building-block-view.md#bb-report) · *Code*: [workspace](../../ts/workspace/index.ts)

<a id="concept-adapters"></a>
#### Adapters where something varies

A seam, a place where one variant can stand in for another, exists only where two real variants do.
There are three: the page format (Markdown and AsciiDoc), the Site (plain and Antora), and showing a write for review (VS Code and the Review page).

**Why.** Each of these differences would otherwise be a branch in every module that meets it, against [QG-05](01-introduction-and-goals.md#qg-05).

**Limits.** The fetch, D2.js and the rasteriser have one real variant each, and only a test replaces them, for example to need no network or to make them fail.
Reading the unit's own repository is no seam: it runs the real `git` read-only, and tests stage a real repository.

*Applies to*: [document](05-building-block-view.md#bb-document), [workspace](05-building-block-view.md#bb-workspace), [commands](05-building-block-view.md#bb-commands) · *Code*: [formats](../../ts/document/formats/index.ts)

<a id="concept-rules-read-the-domain"></a>
#### Rules read the domain, not the markup

A Check rule sees typed, located domain objects (`QualityGoal`, `Stakeholder`, `Scenario`, …) that `domain` builds once per unit.
No rule parses Markdown or AsciiDoc, not even a rule about one of the two.

**Why.** In the earlier Python tool rules read raw pages, and every rule had its own table and Label matching, so a form change touched many rules.

**Limits.** The locality check in CI reads only the literals of the code.
It allows format knowledge in `document` and in the Antora Site, whose pages are always AsciiDoc, and the name of a help file in `labels`.

*Applies to*: [document](05-building-block-view.md#bb-document), [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules) · *Code*: [locality check](../../scripts/check-format-locality.mjs)

### Under the hood

<a id="concept-findings-are-data"></a>
#### Findings are data, failures are exceptions

A document that breaks a Check rule yields `Finding`s and never throws.
A usage problem throws, and so does a machine that cannot do what the run needs, such as load D2.js or open a file; only `cli` turns that into exit code 2.
Any other exception, such as a file that cannot be written, passes through `run` unhandled.

**Why.** <!-- arc42:todo --> Open point: no source states the reason.

**Limits.** <!-- arc42:todo --> Open point: no source names a case this rule does not cover.

*Applies to*: [rules](05-building-block-view.md#bb-rules), [engine](05-building-block-view.md#bb-engine), [commands](05-building-block-view.md#bb-commands), [cli](05-building-block-view.md#bb-cli) · *Code*: [errors](../../ts/commands/io.ts)

<a id="concept-locations"></a>
#### Locations, not owners

A `Finding` carries the file and line it is about, where it has one.
A rule whose Findings can sit in any chapter names the "owner of the page" instead of a skill, and `engine` derives the owner from the location.

**Why.** The chapter that holds a line already decides which skill owns it, so a rule does not repeat it.

**Limits.** Most rules concern one skill's form, and there the catalogue fixes the owner; a rule that only reports has none.

*Applies to*: [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules), [engine](05-building-block-view.md#bb-engine) · *Code*: [owner of the page](../../ts/engine/owner.ts)

<a id="concept-deterministic-output"></a>
#### Deterministic output

Each report lists its Findings in a fixed order, and nothing reads the clock or randomness.
Paths are POSIX: a unit's is relative to the working directory, a Finding's to its unit.

**Why.** [QG-03](01-introduction-and-goals.md#qg-03) promises the same findings each time, and the `changes` cases compare whole outputs with expected files.

**Limits.** The expected files that hold a diagram sketch are rewritten whenever D2, the bundled style, the overlay or the view changes ([RISK-07](11-technical-risks.md#risk-07)).

*Applies to*: [engine](05-building-block-view.md#bb-engine), [report](05-building-block-view.md#bb-report), [commands](05-building-block-view.md#bb-commands) · *Code*: [engine](../../ts/engine/index.ts)

### Development

<a id="concept-tested-through-run"></a>
#### Tested through run

The tool's behaviour is tested through `run(argv, io)`, and no test imports a module below `cli`.
When a behaviour is hard to reach through the command line, the module has the wrong shape and is reshaped.

A test passes a case folder as the working directory and compares what `run` writes with what it should write.
It replaces only what `run` is given from outside: the fetch, the editor and the browser, and where a test needs it D2.js or the rasteriser.
Every Check rule in the code has at least one good and one bad case, and CI fails when one is missing or the catalogue does not list the rule.

**Why.** Tests that know only the command line survive any change inside the modules.
Spawning the built CLI in every test was rejected: it is slower and adds nothing over calling `run` with the same `argv`.

**Limits.** The built `bin` has a few smoke tests of its own.
The review pane runs inside Claude Code, so its drawing and interaction are tested by `claude plugin test`, against texts that a test through `run` holds to the real output.

*Applies to*: [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane) · *Code*: [rule case harness](../../tests/rule-cases/cases.ts)

<a id="concept-declared-once"></a>
#### Declared once

A strict form, an Entry kind, a text form or a fact two rules need is declared in one place, and recognising it and reading it go through the same matcher.

- **Forms** in `ts/domain/forms.ts`; a reader of a form takes a row's cells by column name.
- **Entry kinds**, with their ids and anchors, in [entries](05-building-block-view.md#bb-entries).
- **Text forms**, such as how two names are compared, in `ts/domain/text.ts`.
- **Facts two rules need** in a view of `domain`, such as what a cell of an interface table names.

**Why.** CR-SET-06 says whether a chapter is in its form, and a reader then reads that form, so two matchers could disagree about the same page.

**Limits.** The script that decorates the Entries on a published page runs in the browser and cannot import `entries`.
Its block of Entry kinds is generated from them instead, and CI fails when the block is stale.

*Applies to*: [entries](05-building-block-view.md#bb-entries), [domain](05-building-block-view.md#bb-domain), [rules](05-building-block-view.md#bb-rules), [Shared reference](05-building-block-view.md#bb-shared-reference) · *Code*: [forms](../../ts/domain/forms.ts)

<a id="concept-one-source-copied"></a>
#### One source, committed copies

Text that several skills follow is written once under `shared/`, and `scripts/build-shared-reference.mjs` copies it into the `references/` folder of every skill, where the copies are committed.

**Why.** An installed plugin has no build step ([CON-02](02-architecture-constraints.md#con-02)), and a skill that is copied out on its own has to stay complete and correctly licensed ([CON-01](02-architecture-constraints.md#con-01)).

**Limits.** An edit in a copy is lost at the next build, and CI fails when a copy differs from its source.
Data that only the tool needs is not copied: it lives in the tool package, as the Q42 list does.
The Labels and the help texts serve both, so the tool reads them from `shared/` and the skills from their copies.

*Applies to*: [Shared reference](05-building-block-view.md#bb-shared-reference), [Skills](05-building-block-view.md#bb-skills), [CI and release](05-building-block-view.md#bb-ci-scripts) · *Code*: [build step](../../scripts/build-shared-reference.mjs)

<a id="concept-one-version"></a>
#### One version for plugin and tool

The plugin, its npm package and the pinned run command carry the same version, and CI writes it into all of them in one commit.
The marketplace carries none.

**Why.** The skills call the tool at exactly the version they were written for, and Claude Code updates the plugin only on a new version ([CON-03](02-architecture-constraints.md#con-03)).

**Limits.** A checkout that is loaded as a plugin can hold a build older than its source under the same version string.
The review pane therefore also compares the format number of the data it reads before it draws.

*Applies to*: [Skills](05-building-block-view.md#bb-skills), [Shared reference](05-building-block-view.md#bb-shared-reference), [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane), [CI and release](05-building-block-view.md#bb-ci-scripts) · *Code*: [version check](../../scripts/check-version-agreement.mjs)

<a id="concept-guardrails"></a>
#### Mechanical guardrails in CI

A rule about the code's shape holds only through a check that fails the pull request.
Beside the import direction and the format locality above, CI runs:

- **Types:** `tsc` in strict mode.
- **Lint and format:** oxlint with type-aware rules, and Prettier.
- **Dead code:** knip, with no unused files, exports or dependencies.
- **Package:** publint on `package.json`.

**Why.** <!-- arc42:todo --> Open point: no source states the reason; coding agents build most tickets, which may be it.

**Limits.** `hooks/register.tsx` and the review pane's tests are outside the typecheck ([RISK-03](11-technical-risks.md#risk-03)), and so are the scripts in `scripts/` and `docs-site/`.

*Applies to*: [Tool package](05-building-block-view.md#bb-tool-package), [Review pane](05-building-block-view.md#bb-review-pane), [CI and release](05-building-block-view.md#bb-ci-scripts) · *Code*: [pull request workflow](../../.github/workflows/pr.yml)
