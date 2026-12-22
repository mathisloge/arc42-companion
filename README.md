# arc42-companion

[![npm](https://img.shields.io/npm/v/arc42-companion)](https://www.npmjs.com/package/arc42-companion)
[![licence](https://img.shields.io/npm/l/arc42-companion)](#credits--licences)

A Claude Code plugin that writes and maintains your [arc42](https://arc42.org) architecture documentation with you, chapter by chapter, as your system evolves. arc42 is a widely used template for software architecture documentation: twelve chapters, from goals and context to decisions, risks and a glossary.

**Pre-1.0:** skills, Check rules and the Setup record can still change between minor versions.

## What it does

- **You bring the ideas.** You describe your architecture, trade-offs and decisions in chat.
- **It writes them down** as arc42 chapters and D2 diagrams, in Markdown or AsciiDoc, in your documentation's own style and language.
- **It challenges.** It asks what a good reviewer would ask and pushes back on goals, scenarios and decisions that are vague, untestable or in conflict with what you already decided.
- **It keeps everything in sync.** Stakeholders, quality goals, scenarios, building blocks, decisions and glossary terms refer to each other by stable ids, and a deterministic check reports every inconsistency.

It never writes without showing you the change first, and it never commits.

## Example

The booking site of a tennis club already has three ranked quality goals and three architecture decisions. Its maintainer asks for a new top goal:

> **You:** We need a new top goal: fast pages on mobile. Make it QG-04, rank 1.
>
> **arc42-quality-goals:** Chapter 9 has three accepted ADRs, so a new goal has to pass a short challenge round before I write anything.
>
> 1. **Fit.** `QG-03` Ease of booking is about "a first-time member books a court from a phone", and the QG-02/QG-03 pair already promises "the schedule opens within 3 s on a 4G phone." I'd propose a scenario under `QG-03` instead of a new goal.
> 2. **Constraint.** I don't think it's a fixed constraint or a project goal.
> 3. **Replay.** At rank 1 it would reopen ADR-02 (server-rendered pages) and ADR-03 (charge after the slot is secured).
> 4. **Trigger.** Who asked for this, and what changed since the ranking was set?
>
> Rank 1 means speed beats `QG-01` Booking correctness when the two conflict. For example, a cached schedule could show a slot as free when it has just been taken. Is that really what you want?
>
> **You:** Nobody asked. I tried the site on a slow train last week. OK, a scenario.
>
> **arc42-quality-goals:** Agreed, it becomes a scenario under QG-03 and not a new goal. Nothing in 1.2 changes. I'm handing the scenario to `arc42-quality-scenarios`: *on a slow mobile connection, a member opens the day schedule within 2 s (p75), and every booking tap answers within 1 s.*

The quality goals it keeps in chapter 1.2 look like this:

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | QG-01 Booking correctness | A court is never booked twice for the same slot, and a member is charged exactly once for a booking. | Double-booked slots per 10,000 bookings: 0 |
| 2 | QG-02 Availability | Members can see and book courts whenever the courts are open. | Availability between 06:00 and 23:00, per month: ≥ 99.5 % |
| 3 | QG-03 Ease of booking | A first-time member books a court from a phone without help. | Time from opening the page to a confirmed booking, median of first-time members: ≤ 60 s |

## Quickstart

You need [Claude Code](https://claude.com/claude-code) and Node 24 or later.

1. Install the plugin in Claude Code:

   ```text
   /plugin marketplace add mathisloge/arc42-companion
   /plugin install arc42-companion@arc42-companion
   ```

2. Open Claude Code in your repository and type:

   ```text
   /arc42-setup
   ```

   It proposes the folder, the format (Markdown or AsciiDoc) and the language from what it finds in the repository. You confirm or correct each one.

3. It scaffolds one page per chapter, each marked *Not yet written* until you get to it:

   ```text
   docs/arc42/
   ├── arc42.yml                        # the Setup record: format, language, chapter map
   ├── README.md                        # navigation
   ├── 01-introduction-and-goals.md
   ├── 02-architecture-constraints.md
   ├── …
   └── 12-glossary.md
   ```

4. Write the first section. Say *"let's write the purpose"*. `arc42-purpose` asks why the system exists and what success looks like, then writes section 1.1.

Each skill ends by naming the next useful one, so you can keep going from there.

Already have arc42 documentation? `/arc42-setup` adopts it instead: it maps your existing pages to chapters and shows every change before it writes.

## Skills

Listed in the order a new documentation usually takes. You can start any skill at any time.

| Skill | Chapter | Use it to |
|---|---|---|
| `arc42-setup` | all | start or adopt the documentation and scaffold its chapters |
| `arc42-purpose` | 1.1 | settle why the system exists, what success looks like, its functions and non-goals |
| `arc42-stakeholders` | 1.3 | find the people with a stake in the system and what they expect |
| `arc42-constraints` | 2 | record the fixed restrictions imposed from outside the team |
| `arc42-glossary` | 12 | define the domain terms, and the words to avoid; it joins in whenever a term comes up |
| `arc42-quality-goals` | 1.2 | find and rank the three to five quality goals |
| `arc42-quality-scenarios` | 10 | make each quality goal testable with measurable scenarios |
| `arc42-views` | 3, 5, 6, 7 | settle and draw the context, building blocks, runtime scenarios and deployment |
| `arc42-concepts` | 8 | write the rules several building blocks follow, with their why and limits |
| `arc42-decisions` | 9, 4 | write the decisions you really made as ADRs, and the solution strategy |
| `arc42-risks` | 11 | collect risks and technical debt, each with its cause, consequence and measure |
| `arc42-check` | all | run the consistency check and hand each finding to the skill that fixes it |

You don't need to name a skill: describe what you want, and the matching skill starts. Only `/arc42-setup` and `/arc42-check` are typed.

## FAQ

**What if Node 24 is missing?** The skills still interview and write, and they tell you which checks did not run. The checks need the `arc42-companion` command-line tool, which the skills start through `npx` at the plugin's own version.

**Does it work for documentation that isn't in English?** Yes, on a best-effort basis. The skills write in your documentation's language and keep its headings. Headings it has no translation for are proposed for you to confirm.

**Where do I review a write?** In the chat, always: every write message shows what changed, grouped by entry. Outside VS Code, a large write (a changed diagram, an added, removed or moved section, or 10 or more change lines) also opens a Review page in your browser with cards and the diagrams. In VS Code, each file opens in a diff view, and with Claude Code 2.1.323 or later the plugin's review pane opens beside the chat: the same cards and diagrams, with **Yes, stage it** and **No, undo it** buttons. The pane is a mod: it runs JavaScript on your machine, without a sandbox, and Claude Code ignores it on older versions.

**AsciiDoc? Antora?** Both. Each unit is Markdown or AsciiDoc, as plain files or an Antora site, and the skills never convert one into the other.

**My system is spread over several repositories.** Set up a System documentation in one repository and a Subsystem documentation in each of the others. `/arc42-setup` links them together.

**Is this an official arc42 project?** No. arc42-companion is an independent project, not affiliated with or endorsed by the arc42 authors.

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
