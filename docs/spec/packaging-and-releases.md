# Packaging and releases

How the plugin is laid out, built, licensed, versioned and released. One repository holds the plugin, its marketplace, the tool package, `shared/arc42-cc-by-sa/`, the glossary, the ADRs and this spec.

## Contents

1. [Repository layout](#1-repository-layout)
2. [Manifests and installation](#2-manifests-and-installation)
3. [Shared-reference build step](#3-shared-reference-build-step)
4. [Licences and attribution](#4-licences-and-attribution)
5. [Versions and releases](#5-versions-and-releases)
6. [CI](#6-ci)
7. [Directory readiness and going public](#7-directory-readiness-and-going-public)

## 1. Repository layout

Paths that are part of the product contract:

```text
.claude-plugin/plugin.json
.claude-plugin/marketplace.json
skills/
  arc42-setup/SKILL.md
  arc42-purpose/SKILL.md
  arc42-stakeholders/SKILL.md
  arc42-constraints/SKILL.md
  arc42-glossary/SKILL.md
  arc42-quality-goals/SKILL.md
  arc42-quality-scenarios/SKILL.md
  arc42-views/SKILL.md
  arc42-views/references/               # context.md, building-blocks.md, runtime.md, deployment.md: one per View chapter
  arc42-decisions/SKILL.md
  arc42-concepts/SKILL.md
  arc42-risks/SKILL.md
  arc42-check/SKILL.md
  <each skill>/references/arc42/        # copy of shared/arc42-cc-by-sa/, with LICENSE and ATTRIBUTION.md
  <each skill>/references/companion/    # copy of shared/companion/ (MIT)
hooks/hooks.json                        # declares the review-pane mod (`modules`), nothing else (ADR 0026)
hooks/register.tsx                      # the review-pane mod: its `review_write` tool and its pane
hooks/*.test.ts                         # the mod's tests, run by `claude plugin test`
shared/companion/                       # plugin-authored shared reference (MIT): run command, D2 pin, detection, conventions steps, shared behaviour, hand-off text
  diagram-bridge-workflow.yml           # template of the Diagram bridge CI workflow
  no-boilerplate.md                     # ADR 0019: the eight review questions and the named anti-patterns
  d2-practice.md                        # how to draw a good architecture diagram in D2
  sketch-intake.md                      # how to take the architect's sketch or description
  arc42-entries.css, arc42-entries.js   # default entry stylesheet and its Markdown script (ADR 0025)
  writing-for-agents/                   # third-party excerpt with its own MIT notice
  domain-modeling/                      # adapted third-party text for arc42-glossary, with its own MIT notice
shared/arc42-cc-by-sa/
  LICENSE                               # CC BY-SA 4.0
  ATTRIBUTION.md
  en/labels.yml                         # Labels, one folder per language; en/ defines which keys exist
  en/…                                  # adapted help text
  …                                     # adapted Q42 dimensions, stakeholder → dimension hints, scenario format, chapter templates
  en/concept-topics.md                  # arc42's concept topics, the checklist arc42-concepts scans evidence against
package.json                            # the arc42-companion npm package (TypeScript, pnpm)
pnpm-lock.yaml
LICENSE                                 # MIT
README.md                               # includes "Credits & licences" and the no-endorsement statement
CONTRIBUTING.md                         # how to report, propose and build a change; points to AGENTS.md
SECURITY.md                             # how to report a vulnerability privately
CHANGELOG.md
docs/guide/                             # the user documentation, published on the documentation site
mkdocs.yml, docs-site/                  # the documentation site: configuration, look, D2 diagrams, locked tools (ADR 0032)
```

**Where material goes.** Instructions live as files in the skill: plugin-authored ones in `shared/companion/` → `references/companion/`, arc42/Q42-derived ones in `shared/arc42-cc-by-sa/` → `references/arc42/`. Data a deterministic step needs lives in the package, and skills read it through the CLI (for example `arc42-companion q42`). Instructions never come from the CLI: a skill must work without the tool, and the run command cannot come from the tool it starts.

- Components are skills plus one optional mod (ADR 0026): no other hooks, no `commands/`, no output style, no MCP server, no plugin-root `CLAUDE.md`. A skill may start a subagent where it needs one (the background evidence sweep).
- **The review-pane mod** is a Claude Code extra; no skill depends on it (ADR 0026, ADR 0027, ADR 0028). It draws on every surface except the terminal: it checks `surface !== "terminal"`, as today. Claude Code in VS Code is the required host. The desktop app and mobile get the same pane, untested.
  - **Requirements.** It needs Claude Code 2.1.323 or later and runs unsandboxed JavaScript. In VS Code, the extension draws mods from 2.1.299 on. An older Claude Code or another host ignores the mod. Any element newer than 2.1.323 that the pane uses is checked for in the elements the host offers before use, as `Svg` is.
  - **Declaration.** `hooks/hooks.json` declares only its `modules` entry.
  - **The tool.** The mod registers one tool, `review_write`, that takes the paths of the files of one write. Skills call it only for a git Write review, never in the workspace fallback.
  - **In the terminal** the mod opens no pane and runs nothing. `review_write` returns at once with "No review pane in the terminal: take the answer in chat." Large writes there get a Review page from `changes --open` instead. The CLI does not know whether the mod is loaded, so in the desktop app (not VS Code) a large write opens a Review page beside the pane; this duplicate is accepted on a host that is not required.
  - **Which CLI it runs.** The mod should run a CLI from its own tree, so that the view it reads has the shape it draws. The format check below is what guards that; the choice of CLI makes a mismatch rare.
    - **Installed plugin:** the run command of `shared/companion/` at the plugin's version (`npx`, then `pnpm dlx`, then an `arc42-companion` on `PATH`), the first whose `--version` prints the version in `plugin.json`. The installed plugin is a clone of the repository at that version, and `build/` is not committed, so it holds no build of its own; the npm package of the same version is built from the same commit.
    - **Plugin loaded from a source checkout** (`--plugin-dir`, or a marketplace that is a local folder, whose install copies the folder, `build/` included, and copies it again on `/reload-plugins`): where the plugin's root holds `build/cli/bin.js`, the mod runs `node <root>/build/cli/bin.js`, under the same version check, before any form of the run command. `pnpm build` writes it from the checkout itself, so a changed `hooks/` or view type runs against the CLI of the same tree, not the published CLI of the same version string. A checkout without a build falls back to the run command. A build older than its source, a linked `arc42-companion` on `PATH`, or a checkout without a build can still give a view of another shape; the format check catches each. Running `pnpm build` before `/reload-plugins` stays a development habit, not a guard.
    - **Tested as its own module.** The choice (the checkout's build, then the run command's forms in order, each under the version check, and none when nothing answers) sits in an engine-free module beside the drawing of the view, typechecked with the package; the mod keeps its result for as long as it is loaded. It takes the plugin's root, the version, and the means to test a file's presence and run a command, and its `claude plugin test` cases stub them, one case per branch.
  - **On every other surface**, on a call it runs one command through that CLI, `changes <file>… --json --preview` ([tool-package.md](tool-package.md#the-change-summary)), in the session's folder. It parses the output and checks no shape of it beyond its `format`. When the command exits other than 0, its output is no JSON, or it carries no `review`, the mod opens no pane and says so, as for a failed run. When the view's `format` is not the mod's own, it opens no pane either (below). Otherwise it opens a pane beside the chat that draws the output's `review`, the review view the Review page draws too ([tool-package.md](tool-package.md#the-review-view), ADR 0028):
    - the view's `title` as the pane's title, its `totals` line, then **Yes, stage it** and **No, undo it**;
    - the view's blocks, in order, in the confirmed look of the review view: each file's heading, then its cards.

    The mod adds no word, block, order, collapse, tone, width or link of its own, and reads no file of `.arc42/sketch/`: each sketch carries its SVG text and width. When drawing the view throws, the mod closes the pane, forgets the write and shows the failure toast of a failed run ("The review pane could not open; review the write in the chat."), so the user answers in chat. Its own choices:
    - the means of the confirmed look on its surface: a round border for an `item` card, the surface's colours for each badge tone (added, removed, moved, changed), the surface's removed colour for the removed look, and its word-diff colours for `add` and `del` segments;
    - collapse: a card with a `toggle` starts collapsed and shows its head (badge, `entry_kind`, `name`, place) and its `note`; a toggle keyed by the card's `key`, labelled with the view's `show` and `hide`, opens and closes its `body`;
    - a place with a `link` is drawn as its `label` linked to that line of the file, as a `file://` URL from the folder the mod ran `changes` in; a place without one as its plain `label`;
    - a sketch is drawn as an `Svg` element at its `width` where the surface offers `Svg` and the SVG is within that element's size limit, and as its `alt` text otherwise;
    - its interaction words: the two buttons, its toasts and its empty pane.
  - **Format check.** The drawing module declares the one format it draws, `FORMAT`, typed as the view's `format` literal, so a change of the view's types that is not matched in the mod fails the typecheck. When `review.format` is not `FORMAT`, the mod opens no pane and shows the failure toast, naming both formats ("The review pane draws view format <n>; the CLI gave <m>. Review the write in the chat."), or, for a view with no `format`, "The review pane draws view format <n>; the CLI gave a view without one. Review the write in the chat."
  - **Code.** The mod reaches the tool package in two ways only: the CLI call per write, and a type-only import (`import type`) of the view's types from the package's one module that declares them, which holds no import and no value. The import is erased before the mod runs, so neither the installed plugin nor the mod's test copy needs the package's sources. The drawing of the view sits in a module of its own beside the mod's entry, imported by an ordinary `import` declaration (the mod runtime loads the plugin's own `.ts` files that way); it is engine-free and typechecked with the package. Only the engine adapter, the buttons and git depend on the mod runtime's `claude-code` types ([chapter 5, Review pane](../architecture/05-building-block-view.md#bb-review-pane)).
  - **Its test fixture** (`hooks/review-pane.fixture.ts`) carries the CLI's real output for one write, `review` included, and a vitest test holds it to what `run` prints, as it does today, so the mod's tests draw the view the CLI really builds.
  - **Yes and No.** Yes runs `git add` on every file. No runs `git restore` on every tracked file and deletes every new one. Neither uses a shell. Then the mod starts the next turn as the user's: "Staged." or "Undone. What should change?". It never commits.
- Every `SKILL.md` uses standard frontmatter only (plus `disable-model-invocation` on user-only skills) and stays under 500 lines; critical rules come first. Skill names carry the `arc42-` prefix so they read unambiguously without the plugin namespace (`arc42-companion:arc42-check`).
- Plugin-authored content never sits in `shared/arc42-cc-by-sa/`, with one named exception: `<lang>/labels.yml`, an adaptation of the arc42 template's headings that also holds the plugin's other Labels, licensed CC BY-SA as a whole.

## 2. Manifests and installation

- `plugin.json`: `name: arc42-companion` (permanent), `version` (equal to `package.json`'s, which commitizen reads; section 5), and a description saying the plugin is "an independent project, not affiliated with or endorsed by the arc42 authors".
- `marketplace.json`: the repository is its own marketplace, plugin `source: "./"`, no version.
- Install: `/plugin marketplace add mathisloge/arc42-companion`, then `/plugin install arc42-companion@arc42-companion`. Dev builds come from `#develop`.

## 3. Shared-reference build step

- Shared material is written once and copied into each skill's `references/` by a build step, so each skill is self-contained and correctly licensed when copied out on its own.
- **CC BY-SA material:** `shared/arc42-cc-by-sa/` → `skills/<name>/references/arc42/`, with `LICENSE` and `ATTRIBUTION.md` in every copy.
- **Plugin-authored material** (MIT): `shared/companion/` → `skills/<name>/references/companion/`, holding the run command and its fallback, the D2 target pin, the detection procedure, the Documentation-conventions steps, and the `writing-for-agents` excerpt (copied with its MIT notice) that runtime output for agents follows (the Setup record header comment, the `AGENTS.md` line). There is no runtime dependency on the `writing-for-agents` plugin.
- The build copies all of `shared/companion/` into every skill, the new shared references included (`no-boilerplate.md`, `d2-practice.md`, `sketch-intake.md`, `arc42-entries.css`, `arc42-entries.js`), even where only some skills read a file; there is no per-skill selection.
- Copies are committed: plugins install from git with no build step.
- The default entry stylesheet exists once, in `shared/companion/`; `arc42-setup` copies it into the unit, and the package does not need it.
- The default style file exists twice: `shared/companion/diagram-style.d2`, which `arc42-setup` copies, and the package's built-in default style, which the tool uses for a unit without a style file. A test keeps the two equal.
- The build step also writes the hand-off text into each skill, so a future skill joining the chain changes the text in one place.

## 4. Licences and attribution

ADR 0003. The plugin (skill text, CLI, build step, manifests) is **MIT**. All material derived from arc42 or Q42 is **CC BY-SA 4.0** and lives in `shared/arc42-cc-by-sa/` and its copies, except the Q42 characteristic list, which is data inside the package. The package's licence metadata is `MIT AND ISC AND CC-BY-SA-4.0 AND OFL-1.1`: OFL for the bundled font, ISC for some of the npm packages bundled into the CLI. The CLI ships as a bundle; `build/cli/THIRD-PARTY-LICENSES.txt` holds the licence text of every package in it, and only packages under MIT or ISC are bundled.

| Material | Treatment |
|---|---|
| Q42 dimensions (nine names + short description) | adapted (own condensed wording), CC BY-SA |
| Q42 characteristics (191, plus 42 synonyms, at the pinned upstream commit) | every name with its dimension tags, URL and synonym → canonical mapping; no definitions; CC BY-SA data inside the `arc42-companion` package only (with its own `LICENSE` and `ATTRIBUTION.md`), read by skills through `arc42-companion q42` |
| Q42 requirement examples (150) | linked only; skills write their own examples |
| Q42 scenario format (Tier 1 and 2, acceptance-criteria rules) | adapted, CC BY-SA |
| arc42 AsciiDoc and Markdown templates | adapted: chapter skeleton, condensed help text, the ISO 25010 diagram removed, CC BY-SA |
| docs.arc42.org help texts | adapted into short per-chapter guidance where a skill needs it; the rest linked |
| ISO 25010, Bass, IEEE quotes | never bundled |
| Source Sans 3 font, regular and bold (Adobe, SIL Open Font License 1.1) | bundled unchanged inside the `arc42-companion` package for `d2 preview`, with its `OFL.txt`; listed in "Credits & licences" |

- No arc42 or Q42 material is shipped unchanged. Any non-English text derived from arc42 or Q42 counts as an adaptation.
- `SKILL.md` bodies never paraphrase arc42 or Q42 text; they point to `references/arc42/`. A paraphrase would turn MIT text into a CC BY-SA adaptation.
- **Attribution:** a header comment in every adapted file (source URL, "adapted from … by …", licence, changes); `ATTRIBUTION.md` per folder listing sources with upstream commit or date pins; a "Credits & licences" section in the plugin README.
- **Generated documents** belong to the user and carry no arc42 credit.
- **Upstream refresh** is manual: re-adapt, bump the pin in `ATTRIBUTION.md`, release.

## 5. Versions and releases

ADR 0014. Plugin, marketplace, package and repository share one name and one version.

- **commitizen**, `semver2` scheme, `major_version_zero` below 1.0 (a breaking change raises the minor version). 1.0 is a manual bump, made once the Harbor suite passes on all four Fixtures.
- **Breaking** (`!` or `BREAKING CHANGE:`) is required when a commit changes the Setup record schema incompatibly, removes or renames a Check rule id, removes a CLI subcommand, or changes the meaning of a CLI exit code.
- **Version files:** `package.json` is commitizen's version source; `plugin.json` and the run-command pins in `shared/companion/` (the run command and the Diagram bridge workflow template) follow it. CI fails when they differ.
- **Push to `develop`:** `cz bump --devrelease <CI run number>` (for example `0.3.0-dev.57`) writes the version into every version file, runs the build step so the skills' copies match, commits with `[skip ci]`, tags, builds, and publishes once public. The changelog is untouched. The version files are committed because Claude Code updates an installed plugin only when the version in `plugin.json` changes.
- **Manual release check** (ADR 0026, ADR 0027), before each push to `main`. A person runs one recorded brownfield `arc42-views` transcript (one that holds a large write: a changed diagram or a section change) twice:
  - **In the terminal:** they read the chat, then open and read the Review page of each large write. Its cards and diagrams are drawn, everything is open, and it agrees with the chat.
  - **In VS Code, with the review-pane mod loaded:** they read the pane's cards and answer once with its buttons. Pre-tests run with hooks off, so `review_write` is otherwise never called.

  Image drawing in kitty, Ghostty and iTerm2 is checked by hand where available. The result is one line in the release notes.
- **Push to `main`:** `cz bump` to the final version, `CHANGELOG.md` (merging the entries of its dev releases into the final one), commit, `vX.Y.Z` tag and release; then CI merges `main` back into `develop`.
- **Merging:** PRs into `develop` are squash-merged with a conventional-commit title, the squash message taken from the PR title and description. `develop` → `main` uses merge commits only.
- **Version forms:** SemVer 2 everywhere (`0.3.0-dev.57`); dev releases are published to npm with `--tag dev`, so `latest` always names a final release.
- **While private:** nothing goes to npm except an empty `0.0.0` placeholder that reserves the name; the tool runs from the working tree during development.
- **Once public:** published from this repository's CI through npm Trusted Publishing (`id-token: write`, protected `npm` environment, provenance). The steps are in section 7.
- **Documentation site** (ADR 0032): every release also publishes the user documentation (`docs/guide/`) and the architecture documentation with its ADRs to GitHub Pages, `https://mathisloge.github.io/arc42-companion/`.
  - **Versions.** A dev release publishes the version `dev`, with a banner that it is not released. A final release publishes its minor version (`0.3.0` and `0.3.1` both publish `0.3`). An older release never replaces a newer one, and other versions stay as they are. The root address opens the newest final version, and `dev` until there is one.
  - **Sources.** The Markdown files stay as they are and keep rendering on GitHub. A link to a file that is not on the site leads to GitHub, at the release's tag for a final version and at `develop` for `dev`.
  - **Jobs.** They run after the release job. The release, the npm publish and the release check do not depend on them, so a failed site job leaves all three alone. The job that runs the site's tools has no permission to deploy, and the job that deploys runs none of these tools.
  - **Repository settings.** The Pages source is "GitHub Actions", and the environment `github-pages` allows `develop` and `main`.

## 6. CI

| When | Check |
|---|---|
| every PR | all version files agree; `cz check`; PR title is a conventional commit |
| every PR | copies in `skills/*/references/` equal their sources (CC BY-SA folder and the plugin-authored shared reference, including the `writing-for-agents` excerpt) |
| every PR | packaging smoke test: `claude plugin validate` passes and the twelve skills are listed |
| every PR | each structural grader passes its known-good and fails its known-bad document ([evaluation.md](evaluation.md)) |
| every PR | the review-pane mod's tests: `node scripts/test-mod.mjs` runs `claude plugin test` (offline, no model) in the packaging smoke-test job, which already installs `claude`; `AGENTS.md` lists it among the local checks too (ADR 0028) |
| every PR | the CLI test suite: every Check rule against its good and bad snippet ([check-rules.md](check-rules.md)) |
| every PR | the documentation site builds, and nothing is published: a link, an anchor or a diagram that is broken fails it, and so does a page whose text, lists or tables differ from GitHub's reading of its source |
| push to `develop` / `main` | bump, commit, tag, build, release and documentation site as in section 5 |
| release, once public | the run command, written exactly as in the shared reference, resolves with `npx` |
| on demand, and before 1.0 and each release after it | the full Harbor suite ([evaluation.md](evaluation.md)) |

## 7. Directory readiness and going public

The repository meets the official plugin directory's blocking checklist so it can be submitted later: a README of at least 40 words, a LICENSE, exact `npx` pins, no symlinks, no LFS, no submodules, no file over 256 KiB. Submitting is not part of v1.

**Going public.** The maintainer chooses when. A release below 1.0 does not wait for the Harbor suite: pre-tests and the CI checks of section 6 are its verification, and the README says the plugin is pre-1.0. Before the switch:

1. The repository holds `CONTRIBUTING.md` and `SECURITY.md` (section 1), and nothing in its tree or its history that the maintainer may not publish. Commit authors carry no private email address.
2. `"private": true` is gone from `package.json`.
3. The npm name is reserved: the maintainer publishes the empty `0.0.0` placeholder by hand, because npm Trusted Publishing can be set up only for a package that exists.
4. The trusted publisher is set up for the `npm` environment, and the repository variable `PUBLISH_TO_NPM` is `true`, which enables the publish step and the release check (section 6).

Then the repository is made public. The next push to `develop` publishes the first dev release to npm, and merging `develop` into `main` cuts the first final release. A plugin installed before its version is on npm finds no tool, so the README's install instructions are announced only after that.

**Quickstart check.** After every final release, the maintainer follows the README's Quickstart by hand in a fresh container that holds only Claude Code and Node 24. It passes when it ends with a written 1.1 in a sample repository. When it fails, the README or the release is fixed before the release is announced.
