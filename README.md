# arc42-companion

[![npm](https://img.shields.io/npm/v/arc42-companion)](https://www.npmjs.com/package/arc42-companion)
[![licence](https://img.shields.io/npm/l/arc42-companion)](#credits--licences)

A Claude Code plugin that writes and maintains your [arc42](https://arc42.org) architecture documentation with you, chapter by chapter, as your system evolves. arc42 is a widely used template for software architecture documentation: twelve chapters, from goals and context to decisions, risks and a glossary.

**Pre-1.0:** skills, Check rules and the Setup record can still change between minor versions.

## Documentation

The documentation is at **<https://mathisloge.github.io/arc42-companion/>**: what the plugin does, a worked example, all skills and the FAQ. It also shows a real result, the architecture documentation of arc42-companion itself.

## Quickstart

You need [Claude Code](https://claude.com/claude-code) and Node 24 or later.

1. Install the plugin in Claude Code:

   ```text
   /plugin marketplace add mathisloge/arc42-companion
   /plugin install arc42-companion@arc42-companion
   ```

2. Open Claude Code in your repository, type `/arc42-setup` and confirm or correct what it proposes.
3. Say *"let's write the purpose"*. `arc42-purpose` asks why the system exists and what success looks like, then writes section 1.1.

## Contributing

Bug reports and ideas are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Report a vulnerability privately as [SECURITY.md](SECURITY.md) describes. Release notes are on the [releases page](https://github.com/mathisloge/arc42-companion/releases).

## Acknowledgements

Thanks to [slashwhy](https://slashwhy.de) for letting me work on arc42-companion during my working hours, and for supporting its development and maintenance.

## Credits & licences

The plugin itself (skill text, the `arc42-companion` tool, the build step and the manifests) is MIT, see [LICENSE](LICENSE).

Material adapted from arc42 and Q42 is CC BY-SA 4.0 and lives apart in `shared/arc42-cc-by-sa/`, with its own `LICENSE` and an `ATTRIBUTION.md` that pins every upstream source. The build step copies it into each skill's `references/arc42/`, so a skill stays correctly licensed when it is copied out on its own. It is adapted from:

- [arc42](https://arc42.org), the template for architecture documentation, by Gernot Starke, Peter Hruschka and contributors of the arc42 community, and its online manual at [docs.arc42.org](https://docs.arc42.org).
- [Q42](https://quality.arc42.org), the quality model of arc42.

The Q42 characteristic list that `arc42-companion q42` and the check read (names, dimension tags, page URLs and synonyms, no definitions) is CC BY-SA 4.0 data inside the package, in `data/q42/`, with its own `LICENSE` and `ATTRIBUTION.md`.

`arc42-companion d2 preview` rasterises diagrams with [Source Sans 3](https://github.com/adobe-fonts/source-sans) (regular and bold) by Adobe, under the SIL Open Font License 1.1. The package ships both fonts unchanged, from Adobe's `source-sans` npm package, in `build/fonts/` with their licence as `OFL.txt`. The package's licence is `MIT AND CC-BY-SA-4.0 AND OFL-1.1`.

The excerpt of `writing-for-agents` in `shared/companion/writing-for-agents/` and the term practice in `shared/companion/domain-modeling/` (adapted from the `domain-modeling` skill) are from [mattpocock/skills](https://github.com/mattpocock/skills) by Matt Pocock, MIT; each folder holds its notice.

No ISO 25010, Bass or IEEE text is bundled. Documents the skills write belong to you and carry no arc42 credit.

arc42-companion is an independent project, not affiliated with or endorsed by the arc42 authors.
