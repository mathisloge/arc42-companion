<a id="section-architecture-constraints"></a>
## Architecture Constraints

### Technical

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-02](#con-02) | An installed plugin is a clone of the repository, with no build step | **fixed** · Claude Code | [ADR-0003](../adr/0003-mit-plugin-cc-by-sa-reference-folder.md#adr-0003) |
| [CON-03](#con-03) | An installed plugin updates only when the version in `plugin.json` changes | **fixed** · Claude Code | [ADR-0014](../adr/0014-commitizen-releases-from-develop-and-main-in-lockstep.md#adr-0014) |
| [CON-04](#con-04) | The descriptions of all skills share a listing budget of 1 % of the context | **fixed** · Claude Code | [ADR-0021](../adr/0021-four-skills-cover-the-remaining-chapters.md#adr-0021) |
| [CON-05](#con-05) | GitHub shows a D2 block as source, not as a diagram | **fixed** · GitHub | [ADR-0007](../adr/0007-inline-self-contained-d2-with-removable-github-bridge.md#adr-0007) |
| [CON-06](#con-06) | Kroki refuses D2 imports | **fixed** · Kroki | [ADR-0007](../adr/0007-inline-self-contained-d2-with-removable-github-bridge.md#adr-0007) |

<a id="con-02"></a>**CON-02 An installed plugin is a clone of the repository, with no build step**

- **Background:** Claude Code installs a plugin from its git repository and runs nothing on it.
- **Consequence:** The skills' copies of the shared reference are committed, and the tool comes from npm because `build/` is not in the clone.

<a id="con-03"></a>**CON-03 An installed plugin updates only when the version in `plugin.json` changes**

- **Background:** Claude Code compares the version field, not the commits.
- **Consequence:** CI commits a new version into the files on every push to `develop` and `main`.

<a id="con-04"></a>**CON-04 The descriptions of all skills share a listing budget of 1 % of the context**

- **Background:** Claude Code drops the descriptions of the least-used skills first when the budget overflows.
- **Consequence:** The number of skills stays small, and every skill name has to work without its description.

<a id="con-05"></a>**CON-05 GitHub shows a D2 block as source, not as a diagram**

- **Background:** GitHub's file view renders no D2.
- **Consequence:** A unit read on GitHub needs the Diagram bridge, a committed SVG beside the source, to show its diagrams.

<a id="con-06"></a>**CON-06 Kroki refuses D2 imports**

- **Background:** Antora sites render D2 through Kroki, which blocks imports.
- **Consequence:** Each diagram carries its style: through an AsciiDoc include, or as a pasted block in Markdown.

### Legal and regulatory

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-01](#con-01) | Material adapted from arc42 and Q42 stays under CC BY-SA 4.0 with attribution | **fixed** · licence of arc42 and Q42 | [ADR-0003](../adr/0003-mit-plugin-cc-by-sa-reference-folder.md#adr-0003) |

<a id="con-01"></a>**CON-01 Material adapted from arc42 and Q42 stays under CC BY-SA 4.0 with attribution**

- **Background:** The arc42 template, docs.arc42.org and Q42 are published under CC BY-SA 4.0, a share-alike licence.
- **Consequence:** Adapted text sits apart in `shared/arc42-cc-by-sa/` and `data/q42/`, each with its own licence and attribution, and the MIT skill text must not paraphrase it.
