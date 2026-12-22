<a id="adr-0025"></a>
# ADR-0025 Presentation is a Site setting; the source never changes

| | |
|---|---|
| Status | accepted |

Entries are blocks with fields: ADRs, Approaches, concepts, quality scenarios, risk items and View chapter Entries. A published site can show them as cards, with a field grid and chips for status, kind and priority. The forge's file view (GitHub, GitLab) strips all styling. Most documentation is read as a published site (GitHub or GitLab Pages, Antora, MkDocs, Docusaurus, Jekyll, an Asciidoctor build). Some teams read it in the forge view, or publish through a site another team owns ([entry presentation research](https://github.com/mathisloge/arc42-companion/blob/research/entry-presentation-per-site/docs/research/entry-presentation-per-site.md)).

**The Setup record gets `site.presentation: plain | styled`**, framed by where the documentation is read:

- **`styled`:** the documentation is published. `arc42-setup` detects the generator from files it already reads or finds (the Antora playbook, `mkdocs.yml`, `docusaurus.config.*`, `_config.yml`, an Asciidoctor build) and installs one stylesheet into that generator's own hook, showing the diff first. The generator is not recorded, because its config file owns that fact (ADR 0009).
- **`plain`:** the documentation is read in the forge view, or the site belongs to another team. Nothing is installed.
- **Default:** `styled` when a generator is detected, `plain` otherwise.

**The source is the same in both modes.** Switching changes only the record and the installed files, never an Entry.

- **AsciiDoc** always carries semantic roles:
  - the Entry on its heading line (`[#adr-07.arc42-entry.arc42-adr]`);
  - the field list (`[horizontal.arc42-fields]`, and `[.arc42-fieldline]` for one-line field rows);
  - closed-vocabulary values as chips holding only the word (`[.arc42-status.status-accepted]#accepted#`), with a reason outside the chip.

  The forges strip roles cleanly.
- **Markdown** carries no presentation markup, because no class syntax is portable: GitHub shows attribute lists as literal text, and Docusaurus reads HTML as JSX. On a published site, one small script shipped with the stylesheet adds the classes from the anchor prefix, the field Label and the literal value. Without JavaScript the page shows plain tables.
- **The vocabularies become classes as they are**, never translated. The CSS scopes value classes by Entry kind.
- **The existing forms adopt the same roles:** ADR Status, and the quality scenario's Kind, State and Headline.

**One stylesheet per system** (`arc42-entries.css`, plus `arc42-entries.js` for Markdown sites), owned by the System documentation, like the D2 style file (ADR 0006).
- A Subsystem documentation that builds its own site keeps an exact copy, and the check reports drift.
- When another team owns the site's build file, `arc42-setup` writes the entries to add as a hand-off.
- The user owns the stylesheet after setup, like the Writing guide. Colour is never the only cue: the word always stays, and both light and dark themes are covered.

**Parsing and checks.**
- The tool reads every closed-vocabulary field through one normaliser that strips role wrappers, `<span>` tags and a leading emoji, but never words.
- The anchor scan treats a role line between an anchor and its heading as transparent.
- New CR-STY rules:

  | Rule | Severity |
  |---|---|
  | A value role that disagrees with its value | error |
  | Presentation markup written in Markdown | warning |
  | An unknown `arc42-*` class | info |
  | `styled` without the stylesheet referenced, where the build file is readable (Antora playbook, `mkdocs.yml`) | info |

## Considered Options

- **An `emoji` mode that writes emoji into values**: rejected. Switching rewrites every Entry, emoji add noise for screen readers, and they break the parser's readers.
- **Always installing the stylesheet, with no setting**: rejected because it forces files into sites that don't want them, and sites owned by another team can't take them.
- **Styling by structure only (id-prefix and positional selectors, no roles)**: rejected because positional selectors break when optional rows are left out, and chips in AsciiDoc would need JavaScript too.
- **A build plugin per generator instead of one script for Markdown**: deferred. One script fits v1; a plugin can replace it later without changing the source.

## Consequences

- Presentation is decided once per system and changes without touching any Entry.
- The parser fix is needed even for `plain` units, because people hand-edit documents.
- The stylesheet is a second user-owned file beside the D2 style, with its own drift check for subsystem copies.
