<a id="adr-0010"></a>
# ADR-0010 Quality scenarios use the SEI six parts, with a requirement title and a split measure

| | |
|---|---|
| Status | accepted |

Every quality scenario is stored in the SEI six parts (Source, Stimulus, Environment, Artifact, Response, Measure), and its title is the requirement sentence of a Q42 Tier 1 scenario. The measure is split into **Measure** (what is measured, the unit, the statistic, the sample), **Target** and an optional **Floor**, the same terms chapter 1.2 uses. Each scenario also carries its goal, its Q42 tags, a Kind (usage, change or failure) and a state (open, proposed, agreed, withdrawn). In AsciiDoc a scenario is a description list, and in Markdown it is a two-column table.

## Considered Options

- **Q42 Tier 1 as the default** (requirement + acceptance criteria), as the research on good quality goals recommended: rejected because stimulus, environment and response blend into prose, so no script can check that each one is there (the SEI well-formedness rule), and change scenarios lose their shape. Tier 1 survives as the title, so a reader who skims the titles still gets the short form.
- **Q42 Tier 2** (context, trigger, acceptance): rejected because it mixes the response and the measure into one cell. It maps one to one onto the six parts, so nothing is lost by not using it.
- **One SEI table per goal** (forge123d style): rejected because ten columns are too wide in both formats for real scenarios, and a table row has no room for a title or an anchor.
- **A single Value field** (the reference setup): rejected because 32 of its 34 scenarios had `Value: none` and so could not fail.

## Consequences

- Scenarios look longer than arc42's short form, but every part can be checked, so `arc42-check` can test well-formedness without judgement.
- The six field names, Target, Floor, Kind and the states are **Labels**, so they change with the document's language.
- Planguage's Past level is not used. A scenario without a Floor treats its Target as a hard limit.
