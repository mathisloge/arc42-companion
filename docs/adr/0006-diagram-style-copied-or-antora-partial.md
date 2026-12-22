<a id="adr-0006"></a>
# ADR-0006 The diagram style is copied into each Subsystem documentation, or included as a partial under Antora

| | |
|---|---|
| Status | accepted |

A system has one D2 style file, owned by its System documentation beside chapter 1.4 Documentation conventions. A Subsystem documentation gets it in one of two ways: in plain-link setups it keeps a verbatim copy with a header naming its source, and `arc42-check` reports drift; under Antora it includes the system component's partial (`include::system:ROOT:partial$…[]`), and `arc42-check` only verifies that the target exists. Prose is never copied or included: the subsystem's 1.4 links to the system's. Subsystems add no D2 classes or writing rules of their own; a missing class is added to the system's style and the copies refreshed.

This is not an exception to ADR 0001. That ADR keeps each *fact* in one documentation unit. A style file holds no facts: it only decides how diagrams look, and D2 can import only local files.

## Considered Options

- **Link only, no shared style file in subsystems**: rejected because D2 needs the classes locally to render, so subsystem diagrams would drift from the system's look.
- **Copy everywhere, Antora included**: rejected because Antora already resolves partials across components in one build, and a copy there is redundant work and drift for nothing.
- **Include everywhere**: rejected because plain-link setups have no build that resolves an include across repositories.
- **Local classes in subsystems**: rejected for v1 because the point of the Diagram guide is that every diagram of the system reads the same.

## Consequences

- `arc42-check` needs to know the setup: compare copies in plain-link setups, resolve partial targets under Antora.
- Changing the system's style means refreshing every subsystem copy in plain-link setups.
