<a id="adr-0012"></a>
# ADR-0012 All deterministic tooling lives in one Python package, pinned to the plugin version

| | |
|---|---|
| Status | superseded |
| Superseded by | [ADR-0015](0015-tool-package-in-typescript-on-node.md#adr-0015) |

**Superseded by ADR 0015** for the language and runtime (TypeScript on Node, run with `npx`); the single pinned package, its name, its version and its role stand.

The skills carry only instructions and reference material. Every step a script decides runs in one installable Python package (`arc42-companion`, the plugin's own name, ADR 0014; Typer CLI, Pydantic models): `check`, `tree` (the chapter 10 quality tree), `d2` (expand style, fmt, validate, render the Diagram bridge, update its hash) and `bridge verify`. It is released from this repository with the **same version as the plugin**. Every skill calls the exact version through one run command written once in the shared reference: `uvx arc42-companion@<version>` from PyPI, or `uvx --from git+https://github.com/mathisloge/arc42-companion@v<version> arc42-companion` while the repository is private. We chose this because the check has to parse user-written YAML (`antora.yml`, playbooks), which the Python standard library cannot. The check, the tree script, the D2 helper and the eval graders also share the same parsers and models, and keeping one copy per skill would let them drift apart.

## Considered Options

- **Scripts copied into each skill** (the earlier plan): rejected. They need a YAML parser that isn't in the standard library, and four tools copied into up to five skills means the same parsers in many places.
- **Hand-rolled YAML subset parser**: rejected because it breaks on real Antora playbooks.
- **Node with a bundled YAML library**: rejected because it adds a second runtime next to the Python that `uvx d2lang` already assumes.
- **Independent package versioning with a compatible range**: rejected because skill text and CLI behaviour could drift apart. The exact lockstep mirrors pinning the latest D2 (ADR 0008).
- **A vendored copy inside the plugin**: rejected because it means two ways to run the same code, and a copy that can go stale.

## Consequences

- Skills are no longer fully self-contained: SKILL.md stays portable text, but the tool-backed steps need the package at runtime. The fallback order is `uvx`, then `pipx run`, then an `arc42-companion` on PATH with the matching version. Without any of these, a skill still writes its content, says what was not validated, and gives one install line. `arc42-check` stops entirely, because it has nothing to do without the tool.
- The Setup record's JSON Schema is generated from the Pydantic models and shipped for editor validation.
- The Harbor structural graders import the same package and filter the rule catalogue to the rules each skill owns, so each structural rule has one implementation.
- The package is published to PyPI through Trusted Publishing once the repository is public; until then the git form of the run command is used, and switching is a one-line change in the shared reference (ADR 0014).
