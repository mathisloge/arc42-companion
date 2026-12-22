<a id="adr-0003"></a>
# ADR-0003 The plugin is MIT; material derived from arc42 and Q42 lives apart under CC BY-SA 4.0

| | |
|---|---|
| Status | accepted |

Q42, the arc42 templates and docs.arc42.org are CC BY-SA 4.0, and anything we adapt from them must stay CC BY-SA. We license the plugin's own skill text, scripts and build step under MIT. All arc42/Q42-derived material is written once in `shared/arc42-cc-by-sa/` (own LICENSE and ATTRIBUTION.md) and copied into each skill's `references/arc42/` with its LICENSE and ATTRIBUTION.md beside it, so a skill stays self-contained and correctly licensed when it is copied out on its own.

## Considered Options

- **Whole plugin under CC BY-SA 4.0**: simplest, but CC licences fit code (scripts, build step, manifests) badly and would bind every contribution to share-alike.
- **Link only, bundle nothing**: avoids the licence split, but the quality skills need the Q42 dimensions and scenario format offline.

## Consequences

- SKILL.md bodies must not paraphrase arc42 or Q42 text; doing so would quietly turn MIT skill text into a CC BY-SA adaptation. They point to `references/arc42/` instead.
- Copies are committed (plugins install from git with no build step) and a CI check fails when a copy drifts from the source. Upstream refreshes are manual, pinned by commit or date in ATTRIBUTION.md.
- The user's generated documents are theirs: they carry no arc42 credit.
- **Amendment (v1 spec review):** the full Q42 characteristic list (names, dimension tags, URLs, synonyms; no definitions) lives as CC BY-SA data inside the `arc42-companion` tool package (ADR 0012, now TypeScript per ADR 0015), with its own LICENSE and ATTRIBUTION.md, instead of in every skill. The check needs it there anyway, and one copy cannot drift. Skills read it through the `arc42-companion q42` subcommand, not through an MCP server, because Harbor evals load only skills (ADR 0005) and a skill that depends on a plugin-bundled MCP server is no longer portable. The package's licence metadata (the SPDX expression in `package.json`) is `MIT AND CC-BY-SA-4.0`.
