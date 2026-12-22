<a id="adr-0008"></a>
# ADR-0008 Skills write the latest D2, and renderers are upgraded to match

| | |
|---|---|
| Status | accepted |

The plugin pins one target D2 version in a shared reference, currently 0.12.0. A plugin release moves it forward, 1.0 included. Skills write only that version's syntax and never fall back to older syntax for an older renderer. This holds although the newest Kroki release, which Antora setups render with, ships an older D2. The remedy is upgrading the renderer. Kroki's image builds D2 from source with a `D2_VERSION` build argument, so a Kroki image built with the target version keeps Kroki's hardening. `arc42-setup` reads the renderer's version (`d2 --version`, or Kroki `/health`) and names that remedy when the renderer is older than the target.

## Considered Options

- **Write for the oldest renderer in the chain (D2 0.9.0 via Kroki)**: rejected because it would hold every setup back to Kroki's release pace and, with 1.0 renames announced, lead to a second migration later.
- **Each documentation unit records its renderer's version and skills adapt**: rejected because every skill would have to know which features each D2 version has.
- **Newer Antora on Asciidoctor.js 4 with asciidoctor-kroki 2.x**: no help, since every asciidoctor-kroki version sends diagrams to a Kroki server, whose D2 decides the version.

## Consequences

- When the target moves, `arc42-check` warns on syntax that D2 now deprecates and names the replacement. A skill rewrites it the next time it touches that diagram. Nothing is rewritten in bulk.
- Antora users who can't run their own Kroki image may find that some diagrams don't render.
- **Amendment (ADR 0015):** the tool package validates, formats and renders D2 with D2.js, so the target version is the D2 version embedded in the pinned D2.js. A renderer the user runs (Kroki under Antora, a site generator) can still be older; `arc42-setup` keeps naming the remedy for it.
- **Amendment (2026-12-22, D2 0.12.0):** the target moves from 0.10.1 to 0.12.0. The package replaces the deprecated `@terrastruct/d2@0.3.0` with `@d2lang/d2@0.5.0`, which embeds that version. Skills write `layout: sequence`, and `arc42-check` warns on `shape: sequence-diagram`, which D2 1.0 removes. An older renderer does more than look outdated here: D2 0.10.0 and 0.10.1 accept `layout: sequence` and draw a wrong diagram, and 0.10.1 rejects `shape: port`. Public Kroki ran 0.10.0 on 2026-12-22, so sequence diagrams and diagrams with ports do not render correctly there until it upgrades.
