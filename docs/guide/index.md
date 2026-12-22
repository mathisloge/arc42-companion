# arc42-companion

A Claude Code plugin that writes and maintains your [arc42](https://arc42.org) architecture documentation with you, chapter by chapter, as your system evolves. arc42 is a widely used template for software architecture documentation: twelve chapters, from goals and context to decisions, risks and a glossary.

## What it does

- **You bring the ideas.** You describe your architecture, trade-offs and decisions in chat.
- **It writes them down** as arc42 chapters and D2 diagrams, in Markdown or AsciiDoc, in your documentation's own style and language.
- **It challenges.** It asks what a good reviewer would ask and pushes back on goals, scenarios and decisions that are vague, untestable or in conflict with what you already decided.
- **It keeps everything in sync.** Stakeholders, quality goals, scenarios, building blocks, decisions and glossary terms refer to each other by stable ids, and a deterministic check reports every inconsistency.

It never writes without showing you the change first, and it never commits.

To see it at work, read the [example](example.md). For a real result, read the [architecture documentation of arc42-companion itself](../architecture/README.md), which is written with the plugin.

## Requirements

You need [Claude Code](https://claude.com/claude-code) and Node 24 or later. The [FAQ](faq.md#what-if-node-24-is-missing) says what still works without Node.

The plugin is pre-1.0: skills, Check rules and the Setup record can still change between minor versions. The Setup record is the file `arc42.yml` in your documentation's folder: it states the format, language and layout you confirmed once, and every skill reads it instead of asking again. A Check rule is one condition the check tests, such as "every quality goal a scenario names exists".

## Installation

Install the plugin in Claude Code:

```text
/plugin marketplace add mathisloge/arc42-companion
/plugin install arc42-companion@arc42-companion
```

## First steps

1. Open Claude Code in your repository and type:

    ```text
    /arc42-setup
    ```

    It proposes the folder, the format (Markdown or AsciiDoc) and the language from what it finds in the repository. You confirm or correct each one.

2. It scaffolds one page per chapter, each marked *Not yet written* until you get to it:

    ```text
    docs/arc42/
    ├── arc42.yml                        # the Setup record: format, language, chapter map
    ├── README.md                        # navigation
    ├── 01-introduction-and-goals.md
    ├── 02-architecture-constraints.md
    ├── …
    └── 12-glossary.md
    ```

3. Write the first section. Say *"let's write the purpose"*. `arc42-purpose` asks why the system exists and what success looks like, then writes section 1.1.

Each skill ends by naming the next useful one, so you can keep going from there. [Skills](skills.md) lists them all.

Already have arc42 documentation? `/arc42-setup` adopts it instead: it maps your existing pages to chapters and shows every change before it writes.
