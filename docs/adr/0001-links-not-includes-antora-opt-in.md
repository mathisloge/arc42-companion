<a id="adr-0001"></a>
# ADR-0001 Documentation units reference each other by links only; Antora is an opt-in for AsciiDoc

| | |
|---|---|
| Status | accepted |

A system documented across several repositories is held together by links, never by includes. Every cross-document reference is stored as *(document, page, anchor)* and rendered for the setup in use: a relative link within a repo, an absolute forge URL on the default branch across repos, or an `xref:` in Antora. Plain links are the default because they read on GitHub and need no build. Antora is supported as an opt-in layout for AsciiDoc systems only; Markdown systems get plain links, and any Markdown site generator is left to the user. One system uses one format across all its documentation units.

## Considered Options

- **Include-down** (the System documentation pulls subsystem partials, as anoff/antora-arc42 does): rejected because a subsystem then has no standalone document, and each fact would no longer live in exactly one documentation unit.
- **Includes across documents** (`include::system::partial$…[]`): rejected for the same single-source reason, and because they don't resolve on GitHub.
- **Requiring AsciiDoc for multi-repo systems**: rejected because Markdown users would be locked out of the System/Subsystem split for the sake of a site generator they may not want.
- **Supporting a Markdown generator too** (e.g. Starlight): rejected for v1 because no Markdown tool handles several repos well (MkDocs multirepo is inactive; Docusaurus and Starlight need local paths or community loaders), and no tool serves both formats.

## Consequences

- Without a site build, nothing but the plugin checks cross-repo links, so `arc42-check` verifies every cross-document *(document, page, anchor)* target in every setup.
- Links point at the latest version; documentation units are not pinned to each other in v1.
- **Amendment (Site seam design):** one system also uses one **Site** across all its documentation units: plain or Antora, never both. A link is written in the syntax of the system's Site, so in a mixed system one side could not read the other's links (a plain System documentation cannot follow a subsystem's `xref:`). A Check rule that reports a mismatch is a spec change of its own.
