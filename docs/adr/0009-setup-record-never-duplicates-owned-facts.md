<a id="adr-0009"></a>
# ADR-0009 One Setup record per documentation unit, never duplicating a fact another file owns

| | |
|---|---|
| Status | accepted |

Each documentation unit has one committed `arc42.yml` in its folder, the **Setup record**. Any skill that runs detection writes it once the user has confirmed every detected value, and every later skill reads it instead of asking again. Machine-specific values, such as a local checkout of the System documentation, go into an `arc42.local.yml` beside it that git ignores. The record holds only what no other file of the unit owns: mode, format, site, language, the chapter map, user-supplied Labels and the Diagram bridge switch, plus the system pointer in plain-link setups. Under Antora it names the playbook and reads the component name from `antora.yml` and the system pointer from the playbook's content source.

## Considered Options

- **Re-detect on every run**: rejected because every skill would ask again, and detection can come out differently from one run to the next. In the reference case, page names and headings don't map one to one onto arc42 chapters.
- **AsciiDoc attributes or Markdown front matter inside the document**: rejected because it works differently in each format, and in a multi-page document no single page is the obvious place for it.
- **A self-contained record that also copies Antora's facts**: rejected because two files holding the same component name or source URL drift apart, and then nothing says which one is right.

## Consequences

- Users commit a plugin-specific file into their documentation folder. The file carries a `version`, so later schema changes can be migrated.
- In Antora mode the skills have to read `antora.yml` and the playbook. `arc42-check` resolves the system pointer from whichever file holds it.
- A stale chapter-map entry, for example after a page is renamed, is detected again on its own and confirmed by the user. Skills never re-detect the whole record silently.
