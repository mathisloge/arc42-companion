<a id="adr-0015"></a>
# ADR-0015 The tool package is TypeScript on Node, run with npx

| | |
|---|---|
| Status | accepted |

Supersedes ADR 0012's choice of language; everything else in ADR 0012 stands: one tool package for every deterministic step, the plugin's own name, the same version as the plugin, called through one pinned run command written once in the shared reference.

The `arc42-companion` tool package is written in strict TypeScript, runs on Node 24 or later, is developed with pnpm and published to npm. Skills call it as `npx --yes arc42-companion@X.Y.Z <subcommand>`. AsciiDoc is read with Asciidoctor.js (with a raw-line scan for comments, anchor lines and `xref:`, which its tree drops), Markdown with Sätteri (mdast with GFM), YAML with `yaml`, and the Setup record's JSON Schema is generated from its zod schema. D2 is validated, formatted and rendered with D2.js, which embeds the target D2 version, so no local `d2` is needed. We switched because Python has no usable AsciiDoc parser (research on archived issue #51) and a hand-written subset parser would keep finding new edge cases in real AsciiDoc documents; the switch happened before the tool had users, and a gate (archived issue #56) proved the new readers reproduce every line number of the old parser on all 1,105 test and Fixture pages.

## Considered Options

- **Stay on Python with a custom AsciiDoc subset parser**: rejected because every AsciiDoc construct outside the subset becomes a parser bug in the check, and the main adopted documentation is AsciiDoc on Antora.
- **Python calling Asciidoctor (Ruby) or Asciidoctor.js in a subprocess**: rejected because it needs a second runtime on the user's machine anyway, plus glue between two languages.
- **npm as the development package manager**: works equally; pnpm was chosen for its strict dependency layout. Users run the published package with `npx` either way.

## Consequences

- Users need Node 24 or later instead of uv. The fallback order is `npx`, then `pnpm dlx`, then an `arc42-companion` on `PATH` whose `--version` equals the pinned version.
- The Harbor structural graders call the CLI with `--json` instead of importing the package, so each rule still has one implementation and the CLI stays the only test seam.
- Asciidoctor.js 4.x is young and miscounts lines around conditionals; the AsciiDoc reader comments conditional directive lines out before parsing (as the old parser did), and a regression page pins that behaviour.
- Markdown was first read with remark's parser, micromark. Reading took most of the time of every subcommand, and Sätteri, a native parser that gives the same mdast tree with positions, reads the pages of `docs/` about 20 times faster with the same result on every Markdown page of this repository. It is young (0.x, one npm maintainer) and ships a binary per platform, so its version is pinned exactly, and only `parse` in the Markdown reader and the documentation site's `markdown.mjs` call it.
- The target D2 version is the one embedded in the pinned D2.js (ADR 0008 amended); "no D2 available" becomes "D2.js could not load".
- The language-neutral rule test data (`tests/rules/<rule-id>/good*`, `bad*`) carries over unchanged and is the acceptance test of the port.
- Node 24 is the minimum: Node 22 leaves maintenance on 2027-04-30, around the first release, while Node 24 is supported until 2028-04-30 (Node release schedule). No dependency needs more than Node 22.12.
