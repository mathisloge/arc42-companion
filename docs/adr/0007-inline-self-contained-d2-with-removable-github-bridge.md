<a id="adr-0007"></a>
# ADR-0007 D2 source stays inline and self-contained, with a removable GitHub bridge

| | |
|---|---|
| Status | accepted |

Every diagram a skill writes is D2 source inside the page: a ```` ```d2 ```` fence in Markdown, a `[d2,<diagram-id>]` block in AsciiDoc. That form renders unchanged in every site layer the plugin supports (Antora/Kroki, astro-d2, mkdocs-d2-plugin, remark-kroki). It is also the form a native renderer on GitHub would most likely read, so native rendering would need no migration. The shared style reaches a diagram without D2 imports, because Kroki blocks imports and Markdown tools resolve them from different places. In AsciiDoc, an `include::` is resolved before D2 sees the text. In Markdown, each fence carries its own copy of the style between `# arc42:style` markers. Until GitHub renders D2, setups without a site generator get a **Diagram bridge**: a committed SVG shown in place of the source, inside skill-owned markers. A check-only CI workflow compares a hash of the source and style. Removing the bridge means deleting the markers and the SVGs.

## Considered Options

- **Separate `.d2` files referenced from the page**: GitHub can show a committed SVG of them today, but every site generator then needs its own reference form, and native rendering would need a migration.
- **D2 imports (`...@diagram-style`) in Markdown fences**: rejected because astro-d2 resolves them relative to the page and mkdocs relative to its working directory, Kroki refuses them, and a client-side native renderer likely cannot resolve them at all.
- **CI renders and commits SVGs back**: rejected for bot commits on protected branches. A hash check does not depend on the D2 version, which re-rendering and diffing would.
- **No bridge**: on GitHub, readers of plain-file setups would see only D2 code.

## Consequences

- Each Markdown fence repeats about 20 lines of style. Skills refresh the block when they write the fence, and `arc42-check` reports a block that differs from `diagram-style.d2`.
- A local D2 is optional. Without one, a skill writes the fence and leaves the bridge stale for CI to catch.
