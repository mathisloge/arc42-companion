<a id="adr-0028"></a>
# ADR-0028 The review pane and the Review page draw one review view, built by the CLI

| | |
|---|---|
| Status | accepted |
| Date | 2026-12-17 |

**Partly supersedes ADR 0027**: "Renderers decide presentation only: layout, collapse and badges", and the Review page's collapsed sections. The CLI now lays out one review view, and both renderers draw it. Everything else in ADR 0027 stands: the grouped model, the said model, the chat text and its cut rule, when a Review page opens, and the pane's Yes and No.

**Partly supersedes ADR 0026** in one point: the review-pane mod reached the tool package only through one run-command call. It now also imports the review view's types, and that import is erased before the mod runs. Everything else in ADR 0026 stands.

After ADR 0027, the report of `changes --json` and its layout were each written twice:
- the CLI writes the said model as JSON, untyped (`itemJson` returns `Record<string, unknown>`);
- the review-pane mod (`hooks/register.tsx`) restates that shape as hand-written type guards, which no typecheck covers, and lays it out;
- the Review page (`review-page.ts`) lays out the same said model again.

The two layouts already disagree, in most of the nineteen points of the table below. Nothing holds the mod's restated shape to the JSON. Its guards check the fields every item shares. About a dozen reads of one kind's fields (`text`, `fields`, `paragraphs`, `preview.changes`, …) are not checked at all. The pane's layout is tested only by the mod's own tests, below the `run` seam of Principle 1 (architecture.md), and those tests run only on a developer's machine.

**The CLI builds one review view of a write, and the pane and the Review page both draw it.**

- **The review view** is a semantic layout of one write, built from the said model in `commands`. It decides:
  - which blocks there are, in which order;
  - which start collapsed;
  - each place's label (`line <n>`, or `was line <n>` on the old side) and its link or none (the old side has none);
  - each sketch's width, both sketches of a diagram on one scale;
  - every word, all taken from the said module;
  - the look both renderers draw, as the architect confirmed it on a real write: the order inside a card's head, which parts are muted or strong, fields as label and value rows, and one shared sketch width (640 CSS pixels for the wider sketch). These are look values, kept in the spec on purpose, because the two views must look alike.

  Its vocabulary is semantic: heading, card (`level` item or unit), text, field, sketch and list, each with a tone where it has one. It never names the engine's elements (`Box`, `Text`) or HTML. The exact shape is in [tool-package.md](../spec/tool-package.md#the-review-view).
- **Renderers decide two things only:** the means their surface draws the confirmed look with (colours, borders, fonts, sizes, and what the surface cannot draw), and their interaction.
  - The pane has Yes and No, a toggle per collapsed card, and a place's link opened as its surface opens files.
  - The Review page shows everything open, with no buttons and no script. ADR 0027 already said it "shows everything in full".
- **`changes --json` carries the view as `review`, beside the said model (`files`)**, which stays as it is.
  - `files` states what changed and how each change is said: kinds, Entry kinds, names, `was`, `from`, segments, counts as numbers. The `run` cases of the model are written against it.
  - The view is a layout of it and leaves out what a layout does not draw.
  - Replacing `files` by the view would push those facts into a layout that never draws them, or drop them from the one output the tests observe. ADR 0027 rejected two shapes for one consumer; here each shape has its own consumer: renderers read `review`, and the tests and any reader of facts read `files`.
  - **`review` is internal.** Its one reader ships in the same plugin release, so its shape may change in any release without a breaking change. A reader outside the plugin reads `files`. ADR 0014's list of breaking changes names no `--json` shape, so this states what would otherwise be left open, rather than carving out an exception; recording a semver cost instead would bind a layout that changes whenever the look does.
  - `review` is present whenever `changes` exits 0. A run that exits 2 carries none, and the mod then opens no pane, as for a failed run.
- **One declaration of the view's types.** `ts/commands/review-view.ts` holds only types: no import and no value.
  - The CLI's builder returns that type, and the Review page draws it.
  - The mod imports it with `import type`. The import is erased under `claude plugin test` and in the installed plugin, so neither needs `ts/`.
  - **The view carries its `format`**, a whole number declared once as a literal type in `review-view.ts`, raised with every change to the view's shape. `hooks/draw-view.ts` declares `const FORMAT: ReviewView["format"] = <n>`, so a type change the mod does not follow fails the typecheck. At run time the mod opens no pane when `review.format` is not `FORMAT`, and its failure toast names both formats, or says the view carries none. A test holds `{ <format>: <SHA-256 of review-view.ts> }` for the current format, so any edit to the file without a raised format fails; even an edit to a comment forces a raise, accepted for a guard that cannot miss. Beyond that it parses the JSON and checks no shape.
  - **Why a format, not only the choice of CLI.** The mod tries to run a CLI from its own tree: an installed plugin runs the run command at its own version (the plugin is a clone of the repository at that version, and the npm package of that version is built from the same commit); a plugin loaded from a source checkout (`--plugin-dir`, or a marketplace that is a local folder, which copies the folder, `build/` included) runs the checkout's build, `node <root>/build/cli/bin.js`, when it holds one. Yet a version string cannot tell a tree apart: a checkout without a build falls back to the published CLI of the same version, a build can be older than its source, and a linked `arc42-companion` on `PATH` passes the version check. A shape mismatch rarely throws; it draws a wrong pane. The format check catches every one of these at the seam. `pnpm build` before `/reload-plugins` stays a development habit, not a guard.
  - **The choice of CLI is its own module**, `hooks/choose-cli.ts`, engine-free and typechecked: `chooseCli({ root, version, exists, run }): Promise<readonly string[] | null>`, the argv prefix to run, or null when nothing answers. `register.tsx` caches the result per mod load, as it does today: probing `npx` can take minutes, and the root and version cannot change before `/reload-plugins` loads the mod again; drift inside one load is the format check's. Its `claude plugin test` cases stub `exists` and `run`, one per branch: the checkout's build; a build that prints a wrong version, falling through to the run command; each form of the run command; a form that cannot start at all, as distinct from one that prints a wrong version; and nothing that answers.
  - When drawing the view throws, the mod closes the pane and shows the failure toast of a failed run, so the user answers in chat.
- **The mod is split in two.**
  - `hooks/draw-view.ts` draws the view through a small drawing interface. It is engine-free, exhaustive over the block kinds, and typechecked with the package. `register.tsx` imports it with an ordinary `import` declaration, which the mod runtime loads (its type file: "A file of the plugin is imported with an `import` declaration").
  - `hooks/register.tsx` keeps the rest: that interface in the engine's elements, the buttons, git, and the wiring of the choice of CLI to the engine's file and process calls.
- **Tests.**
  - The view is part of each `changes` case's expected `--json`, so the pane's layout is tested through `run`. A new case, `tests/changes/cases/diagram-rejected/`, run with `--preview`, holds a diagram D2 rejects: its `Not rendered: D2 rejects it` text and its list of D2's problems at their lines. Two more hold adopted D2 files: a page that adds a macro for an adopted file the write does not change, and a write that changes both a page's macro line and the file. A case with a stand-in rasteriser that fails holds point 13.
  - The mod's fixture (`hooks/review-pane.fixture.ts`) already holds the CLI's real output, held to `run` by `tests/hooks/review-pane-fixture.test.ts`. It carries `review` too and stays held to the CLI, SVG texts included.
  - **SVG texts in expected output.** A case's expected `--json` holds each sketch's `svg` in full, as `expected.html` of the Review page case already does. That is the CLI's real output, deterministic because D2.js and the style are pinned. The cost: these files change whenever D2, the bundled style or the overlay changes, and are rewritten then. Leaving `svg` out of the comparison was rejected, because it would let a wrong or missing SVG pass.
  - `node scripts/test-mod.mjs` joins CI in the plugin smoke-test job, which already installs `claude`.
  - The mod's own tests keep only drawing and interaction.

How each point is settled. Points 5, 7 and 9 are not disagreements: the architect reviewed a prototype of this layout on a real write and found both views wanting there.

| # | Point | Pane today | Review page today | Settled |
|---|---|---|---|---|
| 1 | What sits on top | each file's path and counts line | each changed file's place header | **One `totals` line** for the whole write, worded in the said module with the counts line's words: `3 files · 2 added · 2 changed · 1 moved · 1 removed`. Then Yes and No in the pane, the answer line on the page. No list of files on top. |
| 2 | A file's heading | its place header (`Section › Entry — path:line`), bold | its place header, with its counts line under it | A `heading` block: the file's name strong, its folder muted, its counts line small and muted. The file's path appears only here. The place header leaves the view: it stays in the chat text. |
| 3 | Title | `Write review` | `Review of this write` | One title in the view: `Review of this write`, already a fixed word. |
| 4 | A file with no change | not shown | a `No change. · <path>` heading | Its `heading`, with `No change.` as its counts and no card. |
| 5 | A card's head | badge, then the whole headline (`Added: Quality goal QG-01 Safe error handling: <its values>`) | the same | Badge, then the Entry kind muted and the name strong. No verb: the badge says it. No path: the heading says it. An item with no Entry name shows a short title without the verb: a section's title, a diagram's key, a file's name. |
| 6 | A place | a link labelled `<path>:<line>`; on the old side `:<line>`, which lost its file (`:8`) | plain `<path>:<line>` or `:<line>` | At the right of the head: `line <n>` on the new side, with a link `{ file, line }`; `was line <n>` on the old side, with none. The file is the heading's, so the `:8` bug goes. **Page's choice:** it draws the label only. A file URL in a browser opens the raw page at its top, and through VS Code Remote's `$BROWSER` it names a path on another machine. |
| 7 | A move or rename | inside the headline (`… from A to B`, `(was X)`) | the same | A `note` line under the head: `RoverControl → Telemetry`; `was <old id>` for a rename; `from <old id> · line <n>` for a restructure; also a removed section's `<n> lines` and a diagram's edge counts. |
| 8 | A changed field | `field: words` on one line | a definition list | Label and value rows: the label muted in a column of its own, the value with its word diff beside it, a long value wrapping inside its own column, never under the label. |
| 9 | An added or removed Entry's fields | its values joined by ` · `, with no labels, in the headline | the same, plus its text | The same label and value rows (`Status  proposed`), never in the head. The domain must carry each value's field name (Consequences). |
| 10 | Old-side words (template paragraphs, Removed or reworded lines, a removed Entry's fields) | dimmed, or plain | struck through, or plain | One tone, `removed`, on every text, field and list whose words exist only on the old side. Each surface has its own means for the removed look. |
| 11 | Badge colour | one look for all | coloured by reading the badge's last word (CSS `class$="added"`) | The view gives each badge a tone: `added`, `removed`, `moved` or `changed`. Its words always show. Neither renderer reads words for a look. |
| 12 | A diagram's change lines | only as alt text where no image draws | always, beneath the sketches | Both draw them as a list beneath the sketches. They are also each sketch's `alt`. |
| 13 | `Not rendered: …` | only when no sketch draws | always | Both draw it as a text block, and only when there is no sketch to draw. When only the PNG failed and an After SVG exists, the sketches speak; the chat text, which shows the PNG, still says it. A diagram D2 rejects adds a list of D2's problems at their lines. |
| 14 | Sketch scale | wider sketch at 640 px, the other by the same factor | each image as wide as the page allows | The view gives both widths on one scale, After then Before. **Page's choice:** it shrinks a sketch to fit a window narrower than the sketch. |
| 15 | Collapse | a Show/Hide toggle per collapsed part | a `<details>` per collapsed part (the spec said an inline script) | The pane keeps its toggles. The page draws everything open, with no script. |
| 16 | Change lines in monospace | no | yes | Dropped: a list has one look per surface. |
| 17 | Where an SVG and its width come from | the mod reads each SVG file and finds its width with a regular expression | the CLI's SVG texts, inlined | The view carries each sketch's SVG text and width. No renderer reads a file. |
| 18 | An SVG that cannot be drawn | alt text where the surface has no `Svg` element or the SVG exceeds the element's limit | always drawn | **Pane's choice:** a surface limit, kept in the engine adapter. |
| 19 | Interaction words | Yes, No, Show, Hide, toasts, `No write to review.` | its document title `Review: <files>` and `Answer yes or no in the chat.` | **Renderer choices:** they are interaction and page chrome, not the Change summary. The pane's words live in the mod. The page's words are fixed words of the said module, listed with the others, and only the page draws them. |

A collapse key is no longer the pane's own. Its `file:kind:line` keys could collide. The view gives each card a `key`, its index path in the view.

## Considered Options

- **(a) One types-only declaration of the said JSON, imported by type:** rejected.
  - The seam stays at the said JSON, so the layout is still written twice and the differences stay.
  - The mod's dozen reads of one kind's fields would be typed only in an editor: they sit in `register.tsx`, which CI cannot typecheck (below).
- **(b) A zod schema of the said JSON, with the mod's reader generated from it and a check mode in CI:** rejected.
  - It is the most machinery: a schema, a generator, a check, and runtime validation of what one release already guarantees.
  - It has the same thin spots as (a): two layouts, and reads in an untypechecked file.
- **(c) The CLI emits the engine's elements as JSON** (`Box`, `Text`, `Svg` trees with their props): rejected.
  - The package would copy the mod engine's element contract (props, colour names such as `diffAddedWord`, the `Svg` size limit) and change with Claude Code releases.
  - The Review page could not draw it without mapping engine elements to HTML, a second engine.
- **The view replaces the said model in `--json`:** rejected, for the reasons in the decision above.
- **A `file://` URL in the view instead of `{ file, line }`:** rejected.
  - An absolute URL breaks the package's relative, deterministic paths (architecture.md, Principle 5) and names the machine the CLI ran on.
  - How a place opens differs by surface, so the pane builds the URL from its session's folder.
- **The Review page keeps collapsed sections:** rejected. The page is read, not answered. A large write is exactly where a hidden removal is missed, and an all-open page can be searched and printed.

## Consequences

- `commands` gains the view's builder and `review-view.ts`. The Review page draws the view instead of the said model. Its map of SVG texts goes, because each sketch carries its own.
- `--json` gains `review`. With previews it holds each sketch's SVG text, so it grows by tens of kilobytes per changed diagram. Adding a field is no breaking change (ADR 0014).
- The pane and the page now look alike where the table says so. The pane's title becomes `Review of this write`. The page loses its `<details>` and its place headers. Neither shows a verb or a path in a card's head.
- **The domain carries field names for added and removed Entries.** Today an `EntryChange` carries only their values (`text`, a list of `Words`), so no view can label them. It carries each value with its `FieldName` instead, in page order, and the said model names them as it names a changed field (`Heading`, `Text`, `column <n>` included). `--json` items gain `values: [ { field, text } ]`. The chat text is unchanged: it still joins the values with ` · `.
- **The said module words more:** the write's `totals` line, each card's head (Entry kind and name, or a short title without the verb), its `note`, and the place labels `line <n>` and `was line <n>`. The fixed words gain `files`, `→` and the reason `D2 rejects it`.
- **`register.tsx` is still not typechecked in CI.** Its `claude-code` types exist only once an interactive session loads a dev mod. What is left in it is the engine adapter, the buttons, git, and the wiring of `chooseCli` to the engine's file and process calls. Its mistakes show in the mod's tests, which now run in CI.
- **Guardrails grow.**
  - `hooks/draw-view.ts` and the CLI-choice module join the `tsconfig`. knip takes `hooks/register.tsx` and `hooks/*.test.ts` as entries and `hooks/*.{ts,tsx}` as project files, so a file only `register.tsx` imports counts as used; `claude-code`, which the mod runtime provides, joins `ignoreDependencies`.
  - dependency-cruiser cruises `hooks` beside `ts` and `tests`. Its swc parser marks an `import type` as `type-only` (`tsPreCompilationDeps` is on). Three rules: `hooks/` reaches nothing under `ts/` but `ts/commands/review-view.ts`; that reach has `dependencyTypesNot: ["type-only"]` as an error; and `review-view.ts` imports nothing.
  - `verbatimModuleSyntax` already makes a type-only import explicit.
- **A bad shape no longer meets type guards; it meets the format check.** The mod's guards go. A view whose shape differs from the mod's is refused by its `format`, and the hash test above makes every edit of `review-view.ts` raise `format`.
- **Every change to the view's shape or look rewrites the expected `--json` of every `changes` case**, and the mod's fixture with it. That is the price of testing the pane's layout through `run`.
- **An adopted D2 file in a write is reviewed as its page's diagram** (tool-package.md, *The model*), by the owner rule of conventions-and-diagrams.md §5. Before this, `tree --write` on an adopted file reached the review as a bare "file changed".
- **A diagram D2 rejects is said:** `Not rendered: D2 rejects it`, with D2's problems at their lines. Before this, the said module wrote a bare `Not rendered: `.
- **A non-erased import fails loudly.** If the type-only import were ever kept at runtime, the mod's test copy (the manifest and `hooks/`, with no `ts/`) would fail to load in CI.
- architecture.md changes with the implementation: the `commands` row, the paragraph on `hooks/`, and *Testing*.
- The spec changes in tool-package.md (*The Change summary*: the review view, `--json`, the Review page) and in packaging-and-releases.md (§1 the mod, §5 the manual check, §6 CI).
- The glossary gains no term. The review view is a term of the code, like the said model, not of the domain.
