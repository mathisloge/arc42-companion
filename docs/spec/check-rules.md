# Check rules

The whole catalogue of **Check rules** that `arc42-check` runs, and how a run is scoped and reported.
Each rule is implemented once, in the tool package's `check` subcommand ([tool-package.md](tool-package.md)), and tested through the CLI with the rule's good and bad snippets as inputs. Forms the rules parse are in [documentation-structure.md](documentation-structure.md) and the skill files.

## Contents

1. [What the check is](#1-what-the-check-is)
2. [Scope of a run](#2-scope-of-a-run)
3. [Severities, exit code, report](#3-severities-exit-code-report)
4. [Suppressions](#4-suppressions)
5. [Not yet written and adopted chapters](#5-not-yet-written-and-adopted-chapters)
6. [Catalogue index](#6-catalogue-index)
7. [Rules](#7-rules): [SET](#set-setup-and-structure) · [BP](#bp-boilerplate-and-gaps) · [STK](#stk-stakeholders) · [CON](#con-architecture-constraints) · [VIEW](#view-view-chapters) · [SOL](#sol-solution-strategy) · [CPT](#cpt-cross-cutting-concepts) · [QG](#qg-quality-goals) · [QS](#qs-quality-scenarios) · [RSK](#rsk-risks-and-technical-debt) · [LNK](#lnk-links) · [STY](#sty-style-and-diagrams) · [GLO](#glo-glossary) · [CHK](#chk-the-check-itself)

## 1. What the check is

- **Read-only and script-only.** Every rule is something a script decides. Conditions that need judgement (buzzword expectations, product wishes written as expectations, a person entered instead of a role, a weak goal statement) are not rules; they belong to the Sharpen and update modes of `arc42-stakeholders` and `arc42-quality-goals`.
- The check never edits a file: not the quality tree, not a bridge hash, not the Setup record.
- Every **Finding** names the skill that owns its fix, as a hand-off. Every chapter has an owning skill (ADR 0021); the findings first owned by "user (chapter N)" moved to it with ids and severities unchanged.
- **None (report only)** marks an info rule that only reports; its findings stay out of the hand-off list.
- **Owner of the page** is decided by the section the finding sits in: 1.1 → `arc42-purpose`; 1.2 → `arc42-quality-goals`; 1.3 → `arc42-stakeholders`; 1.4, the style file, the entry stylesheet and the legend → `arc42-setup`; chapter 2 → `arc42-constraints`; chapters 3, 5, 6 and 7 → `arc42-views`; chapters 4 and 9 → `arc42-decisions`; chapter 8 → `arc42-concepts`; chapter 10 (including the quality tree) → `arc42-quality-scenarios`; chapter 11 → `arc42-risks`; chapter 12 → `arc42-glossary`; chapter 1 outside 1.1–1.4, and a page of no chapter → user; a file that is no page (the Setup record, a playbook, a custom ADR template file) → `arc42-setup`. Diagrams follow the same rule; there is no diagram skill (ADR 0021). One exception: findings about the link between a subsystem and its System documentation (CR-LNK-02, CR-LNK-03, CR-LNK-04) go to `arc42-setup`, because attaching is its job.
- **Staleness** is only referential: dangling ids, a stale tree or bridge hash, vanished chapter-map targets, deprecated D2 syntax, chapter 5 *Code* paths that no longer exist (CR-VIEW-08). No review dates; the only repository-drift rule is CR-VIEW-11, on demand with `--code`.
- **Pages as written.** The check reads every line of a page: it evaluates no AsciiDoc conditional (`ifdef::`, `ifndef::`, `ifeval::`) and reads no `include::`, so a line number is always the page's own. Field names, column headers and section titles are matched without case.
- Rule ids are stable and never reused. Removing or renaming one is a breaking change (ADR 0014).

## 2. Scope of a run

- **Units.** A run checks every unit (`arc42.yml`) under the working directory.
- **No Setup record.** The check runs the detection procedure read-only, reports CR-SET-01, and continues on the detected values. The check recognises a chapter by its English heading (Label), or by its number when the page is named for that chapter (`03-…`); a numbered heading on another page names no chapter. An **Antora candidate** is the exception: a detected unit whose folder or any ancestor folder, up to the folder the check runs on, holds an `antora.yml`. The nearest such `antora.yml` names the component root. The check reports only CR-SET-01 for it and runs no other rule on it, because the unit's pages, modules and partials are known only once `arc42-setup` records it; detected folders that share one component root (`modules/ROOT/pages` and `modules/adr/pages`) are one candidate. The report lists the candidate with the component root as its folder, `detected: true` and site `antora`.
- **Invalid Setup record.** When `arc42.yml` breaks its schema (CR-SET-02), the check continues on the detected values and skips CR-SET-03 for that unit.
- **Other units.** A cross-document rule resolves the other unit in this order:
  1. the same repository: a unit of this run whose folder is the pointer's path (when several match, the first found, units with a Setup record before detected ones);
  2. a local path in `arc42.local.yml` (`system_checkout`, on either Site; under Antora it comes after the local content sources of step 3 and stands in for the remote ones: [documentation-structure.md](documentation-structure.md#2-setup-record), Local record);
  3. a local Antora content source;
  4. a read-only shallow fetch of the pointer: a single-branch `git clone --depth 1` of the pointer's branch, with a 60 s timeout, into a temporary folder removed when the run ends.

  If none works, the rule is not decided for that target, and CR-LNK-08 reports it as unverified (info), never as a pass. A repository that cannot be cloned is unverified; a repository that has no such branch is CR-LNK-02. `--offline` skips step 4.
- **Down-links.** The system side does not crawl its subsystems. It checks down-links only as links (CR-LNK-01) and reports missing subsystems (CR-LNK-04) only for subsystems it can see. Shared element rules (CR-VIEW-01, CR-VIEW-02) run on the subsystem side, so each mismatch is reported once.
- **Code.** CR-BP-07, CR-VIEW-08 and CR-VIEW-11 read the files git tracks in the repository that holds the unit (the top folder `git rev-parse --show-toplevel` names for the unit folder; git only reads, never writes); outside a git repository, or without git, CR-VIEW-08, CR-VIEW-11 and CR-BP-07's repository half decide nothing. Code drift is checked on demand only: CR-VIEW-11 runs only with `check --code`. CR-VIEW-08 always runs, because a missing path is a dangling reference, like a broken link.
- **Diagrams.** Rules that read a D2 diagram's shapes, edges or keys (CR-STY-17 to CR-STY-27, the CR-VIEW rules, CR-CPT-03, CR-BP-06) read it through D2.js with the style its published form sees expanded ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Read as published), as CR-STY-08 does. They decide nothing while D2.js cannot load (CR-STY-15), nor for a diagram that includes a file other than the style file, nor for a diagram D2 rejects (CR-STY-08 reports it). While the unit's style file is not decided (STY, below), every file a diagram includes counts as other than the style file. A **board** is a diagram's root board: a rule counted "per board" counts per diagram. The lifelines of a sequence diagram are not edges. A **port** (`shape: port`) is no shape: no rule counts it, holds it to the rules for shapes or takes it for a block or a partner, unless the rule names ports. An edge that ends at a port is an edge of the shape the port sits on. A finding on an element that has no line of its own in the source sits at the diagram's first line. A diagram's chapter is the innermost chapter-map section that holds it. The quality tree (diagram id `quality-tree`) is generated and compared by CR-QS-06; CR-STY-17 to CR-STY-27 skip it.

## 3. Severities, exit code, report

| Severity | Means |
|---|---|
| error | the document contradicts itself or a decided rule |
| warning | something already started is incomplete or drifting |
| info | noted, not wrong; a gap not reached yet is never more than info (ADR 0013) |

Severity is fixed per rule: one id, one severity. Where a condition is reported at two severities, it is two rules.

**Heuristic** marks an info rule that a script decides by a threshold or a word list rather than by a form (ADR 0019). It is promoted to a warning only after the eval Fixtures show it is precise enough. Its thresholds and lists are named constants of the package, tuned on the Fixtures; the numbers below are the starting values. The stop words are one English list, used in every language. A unit is **English** when the primary subtag of its `language` is `en` (`en`, `en-GB`), as for CR-SET-08; the rules that ship English patterns only (CR-BP-02, CR-STY-25) run only then (CR-BP-10).

- **Exit code** 1 on any unsuppressed error among the reported findings, otherwise 0. `--unit` checks only the units it names and `--owner` narrows what is reported ([tool-package.md](tool-package.md#subcommands)), so a skill's run fails only on its own errors; an unfiltered run (CI) is unchanged.
- **Report in chat**, as text the skills use as printed (ADR 0026). Severities are coloured only when the report goes to a terminal.
  - **Unfiltered**, or with `--unit` only (`arc42-check`, CI logs): grouped unit → severity → rule; every finding with its `file:line`, its message and its owning skill. It ends with the **Hand-off block**: a line `Hand-off:`, then one line per owning skill that has findings or Open points, in the hand-off order of the chain ([README.md](README.md#hand-off-chain)), `<skill>: <n> findings, <m> Open points` (a zero count left out, the singular for one), with `user` last. Findings of the report-only rules (owner "None (report only)" in the catalogue, such as CR-CHK-01) are left out of the counts. CR-SET-01 is no such rule: its finding tells the user to run `arc42-setup` and counts under that owner. With nothing to hand off, the block is the line `Next: nothing to hand off.` The Open point counts are the list `todos` prints and CR-BP-09 counts.
  - **With `--owner`:** a header line `<unit> · <skill>: <n> findings (<e> errors)`, then the owner's findings grouped by file, in line order, each `<rule id>  <file>:<line>  <message>` with its `arc42:ignore` line as for every finding; then one line `Other owners: <skill> <n>, …` counting the other owners' findings on the same units in chain order. With no finding of its own, the run prints one line, `<unit> · <skill>: no findings (other owners: <skill> <n>, …)`, never nothing. Several units give one block each.
- **Unit-wide findings** (CR-SET-01, CR-SET-05, CR-SET-07, CR-BP-09, CR-BP-10, and CR-STY-33 on a unit with no `arc42.yml`) sit at the unit's chapter 1 heading (an Antora candidate's CR-SET-01 at `antora.yml:1` of its component root); without a chapter 1, CR-SET-07 sits at the heading of the first chapter it lists, and the others at the first chapter's heading. CR-VIEW-11 sits at the chapter 5 heading. A problem of the Setup record (including CR-SET-10) sits at its line in `arc42.yml`, or at `arc42.yml:1` when it has no line. CR-CHK-01 is reported for the unit, with no line.
- **`--json`** writes the same findings as JSON for graders and CI, and one entry per unit with its `folder` (relative to the working directory), `mode`, `site` (the Site kind) and `detected` (true when the check runs on detected values).

## 4. Suppressions

A suppression is an inline comment in the page, written by the user: `arc42:ignore <rule-id> <reason>`.

```markdown
<!-- arc42:ignore CR-STY-04 "simply" is part of a quoted error message -->
```

```asciidoc
// arc42:ignore CR-STY-04 "simply" is part of a quoted error message
```

In an adopted D2 file ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2)), the comment is a D2 line comment:

```d2
# arc42:ignore CR-STY-01 the class comes from the shared C4 theme of this site
```

- **Scope:** the section the comment sits in, from the comment to the next heading of the same or a higher level, plus the section's own heading line, so a finding on a section's heading (CR-SET-05, CR-SET-07, CR-STK-06, …) can be suppressed. A comment above the page's first heading covers the whole page. In an adopted D2 file, which has no sections, a comment covers the whole file; a comment on the page beside the macro does not reach into the file. It suppresses findings of that rule in that scope only. A finding on a page or in an adopted D2 file has a place to put its comment in. Findings outside both (a Setup record finding, CR-CHK-01, CR-CHK-02) have no comment; their `ignore` in the JSON is null.
- **The reason is mandatory.** A comment that names no rule id matches no finding.
- **Errors cannot be suppressed.**
- A comment naming an error rule, a comment without a reason, and a comment that matches no finding have no effect; CR-CHK-02 lists them.
- Suppressed findings are counted and listed by CR-CHK-01.
- The report prints a ready-to-paste `arc42:ignore` comment under every warning and info finding that sits on a page or in an adopted D2 file, in that file's comment form, with the reason left for the user. The check itself never writes it.

## 5. Not yet written and adopted chapters

- A content rule skips a chapter that is **Not yet written** ([documentation-structure.md](documentation-structure.md#9-not-yet-written)) when the rule's subject sits in that chapter. A rule about written content elsewhere still applies, even when its fix belongs in the unwritten chapter. Each rule below names the chapter it skips on. CR-SET-07 lists such chapters.
- A section marked **Not applicable** ([documentation-structure.md](documentation-structure.md#not-applicable)) is skipped as if it were Not yet written: every "skipped while … is Not yet written" below also holds while that section is Not applicable, and "Not yet written: passes" also passes. A Not applicable section with content beyond its reason line counts as written. CR-BP-04 checks the reason.
- The `check` report states unverified targets through CR-LNK-08, never as passes.
- A chapter that is written but not in plugin form yields one CR-SET-06 info finding, and the content rules that parse it skip it. A rule that skips on a chapter while it is Not yet written also skips while that chapter is not in plugin form.
- **What counts as content** (for Not yet written, Not applicable, CR-SET-09 and CR-BP-03): anything beyond headings, anchors, comments, a Markdown page's front matter (YAML between `---` lines or TOML between `+++` lines at the very start of the page; it holds no heading either), AsciiDoc attribute lines, the official template's `ifdef::arc42help[]` blocks, the visible `chapter.not-yet-written` line, a Not applicable section's reason line and, in a Subsystem documentation, the up-link stub. The check reads the up-link stub as a leading paragraph of at most two lines that links out of the unit, in every chapter but 1 and 3, which have none; chapter 5's up-link to its level-1 entry is not content either.
- **A section whose only content is Open points** (each marker with its visible line) counts as written and in plugin form: its form holds no Entry yet, so CR-SET-06 does not send it to Sharpen.
- **Prose.** Table header rows are not prose, for CR-BP-01, CR-BP-02 and CR-BP-03 alike. A "section" in a rule below is the innermost chapter-map section that holds the text.

## 6. Catalogue index

| Id | Severity | Rule | Owner |
|---|---|---|---|
| CR-SET-01 | warning | Unit has a Setup record | `arc42-setup` |
| CR-SET-02 | error | Setup record matches its schema | `arc42-setup` |
| CR-SET-03 | error | Every chapter-map target exists | `arc42-setup` |
| CR-SET-04 | error | Subsystem has chapters 1, 3, 5 | `arc42-setup` |
| CR-SET-05 | info | System / Single-repo documentation lacks chapters | `arc42-setup` |
| CR-SET-06 | info | Chapter not in plugin form | owning skill |
| CR-SET-07 | info | Chapters Not yet written, one line per unit | none (report only) |
| CR-SET-08 | info | Label written as English fallback in a non-English unit | owner of the page |
| CR-SET-09 | warning | Not-yet-written marker left on a chapter with content | owner of the page |
| CR-SET-10 | error | Custom ADR template file exists and holds the chapter 9 fields | `arc42-setup` |
| CR-BP-01 | warning | Template echo | owner of the page |
| CR-BP-02 | warning | Meta-sentence | owner of the page |
| CR-BP-03 | warning | Placeholder instead of a marker | owner of the page |
| CR-BP-04 | warning | Not applicable without an anchored reason | owner of the page |
| CR-BP-05 | info | Near-duplicate across sections (heuristic) | owner of the page |
| CR-BP-06 | info | Prose only restates a diagram edge (heuristic) | owner of the page |
| CR-BP-07 | info | Pasted config or repository file (heuristic) | owner of the page |
| CR-BP-08 | info | Structure dump of code identifiers (heuristic) | owner of the page |
| CR-BP-09 | info | Open points, counted per unit | none (report only) |
| CR-BP-10 | info | English-only rules not run | none (report only) |
| CR-STK-01 | error | Stakeholder ids unique and slug-form | `arc42-stakeholders` |
| CR-STK-02 | warning | Row has role, concerns, expectations | `arc42-stakeholders` |
| CR-STK-03 | warning | No email address in a row | `arc42-stakeholders` |
| CR-STK-04 | warning | No published influence/interest grid | `arc42-stakeholders` |
| CR-STK-05 | warning | Subsystem row references, not duplicates, a system role | `arc42-stakeholders` |
| CR-STK-06 | info | Major stakeholders not recorded | `arc42-stakeholders` |
| CR-CON-01 | error | CON ids unique and never reused | `arc42-constraints` |
| CR-CON-02 | warning | Constraint has its row and a complete detail block | `arc42-constraints` |
| CR-CON-03 | error | Every Shapes id exists | `arc42-constraints` |
| CR-VIEW-01 | error | Shared element matches its home | `arc42-views` |
| CR-VIEW-02 | warning | Shared element has no home yet | `arc42-views` |
| CR-VIEW-03 | warning | Level 1 shows the interfaces of chapter 3 | `arc42-views` |
| CR-VIEW-04 | warning | Runtime scenario actors are known keys | `arc42-views` |
| CR-VIEW-05 | warning | Every *Runs* link names a block | `arc42-views` |
| CR-VIEW-06 | warning | Every level-1 block runs on a node | `arc42-views` |
| CR-VIEW-07 | warning | Arrows agree with *Started by* | `arc42-views` |
| CR-VIEW-08 | warning | *Code* path exists | `arc42-views` |
| CR-VIEW-09 | warning | Refined block has *Why refined* | `arc42-views` |
| CR-VIEW-10 | warning | Runtime scenario has *Why kept* | `arc42-views` |
| CR-VIEW-11 | info | Top-level folder mapped to no block (`--code`) | `arc42-views` |
| CR-VIEW-12 | info | Diagram element without an Entry, or Entry without a shape | `arc42-views` |
| CR-VIEW-13 | info | Block without a Responsibility | `arc42-views` |
| CR-VIEW-14 | warning | Interface row is complete | `arc42-views` |
| CR-VIEW-15 | warning | Block links the interfaces it handles | `arc42-views` |
| CR-VIEW-16 | warning | `via` names a known interface | owner of the page |
| CR-SOL-01 | error | SA ids unique and never reused | `arc42-decisions` |
| CR-SOL-02 | error | Every *Serves* id exists | `arc42-decisions` |
| CR-SOL-03 | error | Subsystem *Serves* only goals in its 1.2 | `arc42-decisions` |
| CR-SOL-04 | error | Shown ADR status equals the ADR's Status | `arc42-decisions` |
| CR-SOL-05 | warning | Approach has *Serves* and *Details* into 5, 8 or 9 | `arc42-decisions` |
| CR-SOL-06 | warning | *Details* links no superseded, deprecated or rejected ADR | `arc42-decisions` |
| CR-SOL-07 | warning | *Serves* includes a linked ADR's Winning goal | `arc42-decisions` |
| CR-SOL-08 | info | Ranked goal served by no Approach | `arc42-decisions` |
| CR-SOL-09 | info | *Why* repeats ADR text (heuristic) | `arc42-decisions` |
| CR-CPT-01 | error | Concept anchors unique | `arc42-concepts` |
| CR-CPT-02 | warning | *Applies to* present and names known blocks | `arc42-concepts` |
| CR-CPT-03 | warning | Domain model labels are glossary terms | `arc42-concepts` |
| CR-CPT-04 | info | Concept applies to one block only | `arc42-concepts` |
| CR-QG-01 | error | No quality goals in a Subsystem documentation | `arc42-quality-goals` |
| CR-QG-02 | error | QG ids unique and never reused | `arc42-quality-goals` |
| CR-QG-03 | error | Ranks unique, every pair decided, no cycle | `arc42-quality-goals` |
| CR-QG-04 | warning | At most 5 ranked goals | `arc42-quality-goals` |
| CR-QG-05 | error | Every Serves id exists in 1.3 | `arc42-stakeholders` (a likely typo → `arc42-quality-goals`) |
| CR-QG-06 | warning | Every Major stakeholder served or has a reason | `arc42-quality-goals` |
| CR-QG-07 | warning | Headline measure and Floor, or `open` | `arc42-quality-goals` |
| CR-QG-08 | error | Known Q42 tags; own tags map one to one | `arc42-quality-goals` |
| CR-QG-09 | error | Subsystem 1.2 cites existing system goals | `arc42-quality-goals` |
| CR-QG-10 | error | ADR Winning goal cites an existing QG id | `arc42-decisions` |
| CR-QG-11 | info | Fewer than 3 ranked goals | `arc42-quality-goals` |
| CR-QG-12 | info | ADR without a Winning goal | `arc42-decisions` |
| CR-QS-01 | error | Scenario well-formed | `arc42-quality-scenarios` |
| CR-QS-02 | error | QS ids unique and never reused | `arc42-quality-scenarios` |
| CR-QS-03 | error | One Headline scenario per ranked goal, equal to 1.2 | `arc42-quality-scenarios` (number changes → `arc42-quality-goals`) |
| CR-QS-04 | warning | Every goal has a scenario | `arc42-quality-scenarios` |
| CR-QS-05 | warning | Every scenario in a fitness function with a failure path | `arc42-quality-scenarios` |
| CR-QS-06 | error | Quality tree equals the tool's output | `arc42-quality-scenarios` |
| CR-QS-07 | error | Subsystem scenarios only under goals in its 1.2 | `arc42-quality-scenarios` |
| CR-QS-08 | warning | `open` scenario under a rank 1–2 goal | `arc42-quality-scenarios` |
| CR-QS-09 | info | `open` scenario under any other goal | `arc42-quality-scenarios` |
| CR-QS-10 | warning | Title number differs from the Target | `arc42-quality-scenarios` |
| CR-RSK-01 | error | RISK ids unique and never reused | `arc42-risks` |
| CR-RSK-02 | error | Kind, Priority and Status hold allowed values | `arc42-risks` |
| CR-RSK-03 | warning | *Source* resolves, sits in chapter 3, 9, 10 (or 11 for a debt item) and is no superseded ADR | `arc42-risks` |
| CR-RSK-04 | warning | Items ordered by Priority, then id | `arc42-risks` |
| CR-RSK-05 | info | Open Headline scenario named by no risk item | `arc42-risks` |
| CR-LNK-01 | error | Cross-document links resolve | owner of the page |
| CR-LNK-02 | error | Subsystem's system pointer resolves | `arc42-setup` |
| CR-LNK-03 | error | Subsystem chapter 5 links up to a system level-1 entry | `arc42-setup` |
| CR-LNK-04 | warning | Visible subsystem listed in the system's level-1 list | `arc42-setup` |
| CR-LNK-05 | error | Deviation ADRs link an existing system item | `arc42-decisions` |
| CR-LNK-06 | warning | Subsystem glossary does not redefine a system term | `arc42-glossary` |
| CR-LNK-07 | error | *Superseded by* resolves and forms no cycle | `arc42-decisions` |
| CR-LNK-08 | info | Cross-document target unverified | owner of the page |
| CR-LNK-09 | error | A superseded ADR names its successor | `arc42-decisions` |
| CR-LNK-10 | error | *Work items* are links or known short references | owner of the page |
| CR-LNK-11 | error | AsciiDoc heading has one block anchor | owner of the page |
| CR-LNK-12 | warning | Chapter 9 links every ADR page | `arc42-decisions` |
| CR-LNK-13 | error | AsciiDoc cross references resolve on their page | owner of the page |
| CR-STY-01 | error | D2 uses only style-file classes | owner of the page |
| CR-STY-02 | error | Classes and legend entries match one to one | `arc42-setup` |
| CR-STY-03 | error | Subsystem style copy matches, or partial resolves | `arc42-setup` |
| CR-STY-04 | warning | Avoid-list words | owner of the page |
| CR-STY-05 | warning | Deprecated D2 syntax | owner of the page |
| CR-STY-06 | error | Diagram bridge hash current | owner of the page |
| CR-STY-07 | info | Non-D2 and unstyled D2 diagrams | none (report only) |
| CR-STY-08 | error | `d2 validate` passes | owner of the page |
| CR-STY-09 | error | Copied style block equals the effective style | owner of the page |
| CR-STY-10 | error | No interactive or unsupported D2 features | owner of the page |
| CR-STY-11 | error | No theme or config other than `layout-engine` | owner of the page |
| CR-STY-12 | error | Diagram ids unique in a unit | owner of the page |
| CR-STY-13 | warning | Every diagram `link` has a text link | owner of the page |
| CR-STY-14 | warning | One label per key in a unit | owner of the page |
| CR-STY-15 | info | D2 validation unavailable | none (report only) |
| CR-STY-16 | warning | Antora unit records no diagram style | `arc42-setup` |
| CR-STY-17 | error | No inline style | owner of the page |
| CR-STY-18 | warning | Every edge labelled, except at the ports of a boundary | owner of the page |
| CR-STY-19 | warning | No undirected or two-way edge | owner of the page |
| CR-STY-20 | warning | No duplicate edge | owner of the page |
| CR-STY-21 | warning | Every shape has a class and a label | owner of the page |
| CR-STY-22 | warning | No layout hack | owner of the page |
| CR-STY-23 | warning | At most one `key` edge per board | owner of the page |
| CR-STY-24 | warning | One class per key across views | owner of the page |
| CR-STY-25 | info | Generic edge label (heuristic) | owner of the page |
| CR-STY-26 | info | Orphan shape (heuristic) | owner of the page |
| CR-STY-27 | info | Too many elements on one board (heuristic) | owner of the page |
| CR-STY-28 | error | Value role agrees with its value | owner of the page |
| CR-STY-29 | warning | No presentation markup in Markdown | owner of the page |
| CR-STY-30 | info | Unknown `arc42-*` class | owner of the page |
| CR-STY-31 | info | `styled` but the stylesheet is not referenced | `arc42-setup` |
| CR-STY-32 | error | Subsystem stylesheet copy matches | `arc42-setup` |
| CR-STY-33 | warning | AsciiDoc unit has no style file | `arc42-setup` |
| CR-STY-34 | info | Subsystem records a diagram style it ignores | `arc42-setup` |
| CR-GLO-01 | error | One row per term | `arc42-glossary` |
| CR-GLO-02 | error | An avoided word is not a term | `arc42-glossary` |
| CR-GLO-03 | warning | Terms in alphabetical order | `arc42-glossary` |
| CR-CHK-01 | info | Suppressed findings, with reasons | none (report only) |
| CR-CHK-02 | info | Ignore comment without effect | none (report only) |


## 7. Rules

Snippets are Markdown unless marked; the AsciiDoc forms are in the files that define them. A *good* snippet produces no finding for the rule, a *bad* one produces exactly the finding named.

### SET: setup and structure

#### CR-SET-01 Unit has a Setup record
warning · `arc42-setup` · applies to every unit

When `arc42-check` detects an arc42 unit in a folder that holds no `arc42.yml`, `arc42-check` shall report CR-SET-01 as warning and continue on the detected values. The finding names the values the check assumed (mode `single-repo`, site `plain`, language `en`; [documentation-structure.md](documentation-structure.md#3-detection-procedure)) and tells the user to run `arc42-setup`, which records the real mode. For an Antora candidate (section 2, No Setup record) the finding sits at `antora.yml:1` of the component root instead, names the evidence (that `antora.yml` and every `*playbook*.yml` in the folder the check runs on), and says that the unit is not checked until `arc42-setup` records it; it names no assumed values, and it is the only finding for that unit.

- Good: `docs/system/arc42.yml` exists beside `docs/system/01-introduction-and-goals.md`.
- Bad: `docs/system/` holds `01-introduction-and-goals.md` and `03-context-and-scope.md`, and no `arc42.yml`.
- Bad: a root `antora.yml`, an `antora-playbook.yml` and chapters under `modules/ROOT/pages/`, no `arc42.yml` → one finding at `antora.yml:1`: "No arc42.yml; Antora site found (`antora.yml`, `antora-playbook.yml`): not checked until arc42-setup records the unit."

#### CR-SET-02 Setup record matches its schema
error · `arc42-setup`

When an `arc42.yml` does not validate against the Setup record schema, `arc42-check` shall report CR-SET-02 as error. The schema covers the optional `adr_template` (`default`, `nygard`, `madr`, or a relative path); CR-SET-10 checks the file a path names. A subsystem that inherits `adr_template` from a System documentation out of reach uses `default`, which is no Finding. `diagram_style` in a record with `site.kind: plain` breaks the schema. A missing `diagram_style` is no schema problem (CR-STY-16), nor is one in an Antora Subsystem documentation (CR-STY-34).

- Good: `mode: system`
- Bad: `mode: umbrella`

#### CR-SET-03 Every chapter-map target exists
error · `arc42-setup`

When a chapter-map entry names a page or an anchor that does not exist in the unit, or `adr_pages` names a folder that does not exist (plain), or a module or a folder inside a module that does not exist (Antora, `<module>` or `<module>/<folder>`), `arc42-check` shall report CR-SET-03 as error.

- Good: `"3": { page: 03-context-and-scope.md, anchor: section-context-and-scope }`, and the page holds `<a id="section-context-and-scope">`.
- Bad: the same entry after the page was renamed to `03-context.md`.

#### CR-SET-04 Subsystem has chapters 1, 3 and 5
error · `arc42-setup` · Not yet written: passes

When a Subsystem documentation's chapter map has chapter 1, 3 or 5 `absent`, or the mapped page is missing, `arc42-check` shall report CR-SET-04 as error. A missing optional chapter is never a finding. A unit running on detected values (CR-SET-01) is not checked.

- Good: `"5": { page: 05-building-block-view.md, anchor: section-building-block-view }` with the page holding only its heading, anchor and `arc42:not-yet-written` marker.
- Bad: `"5": absent` in a unit with `mode: subsystem`.

#### CR-SET-05 System and Single-repo documentation lacks chapters
info · `arc42-setup` (ADR 0013) · Not yet written: passes

When a unit with `mode: system` or `mode: single-repo` has any of chapters 1–12 `absent`, `arc42-check` shall report CR-SET-05 once for the unit as info, listing those chapters. A mapped page that no longer exists is CR-SET-03. A unit running on detected values (CR-SET-01) is not checked.

- Good: all twelve chapters mapped to existing pages.
- Bad: `"11": absent` with `mode: single-repo`.

#### CR-SET-06 Chapter not in plugin form
info · owning skill (the owner of the page for that chapter, whose Sharpen mode converts it)

When a chapter that a Check rule parses is neither Not yet written nor in its strict form (a section whose only content is Open points is in its form, section 5), `arc42-check` shall report CR-SET-06 once for that chapter as info, naming the owning skill, and skip that chapter's content rules. A chapter is recognised as in its strict form by the fixed elements its form is read from, matched on the unit's Labels: a table whose header cells are all Labels of the form with the required columns present, the form's field names, or the anchor of an Entry kind the chapter holds, read by the *Entry kinds* table ([documentation-structure.md](documentation-structure.md#6-ids)). A field name counts only in the field syntax its form writes it in ([documentation-structure.md](documentation-structure.md#12-forms), *Field syntax*), the same syntax the rules that parse the form read, so a chapter recognised as in its form is one they can read. Chapter 3 is recognised by the columns Partner, Input and Output, so its former form, without Started by, stays recognised (CR-VIEW-14). Recognising a form is not parsing it: what is wrong inside a recognised form is reported by the rules that parse it.

- Good: 1.3 is a table with the columns of the strict 1.3 form.
- Bad: 1.3 is a bullet list "Guest, Operator, Developer" (one finding: "not in plugin form → `arc42-stakeholders` Sharpen").
- Bad: chapter 10's scenarios write their fields as `Goal: QG-01` lines in a Markdown unit, not as a field table (one finding: "not in plugin form → `arc42-quality-scenarios` Sharpen").

#### CR-SET-07 Chapters Not yet written
info · none (report only)

When a unit has at least one Not yet written chapter, `arc42-check` shall report CR-SET-07 once for the unit as info, listing every chapter-map key that is Not yet written. The finding sits at the chapter 1 heading, or without a chapter 1 at the heading of the first chapter it lists (section 3).

- Good: no mapped chapter carries the `arc42:not-yet-written` marker (no finding).
- Bad: chapters 4, 6, 7 and 8 carry the marker and no content → "not yet written: 4, 6, 7, 8".

#### CR-SET-08 English Label fallback
info · owner of the page

When a unit is not English (its `language`'s primary subtag is not `en`, section 3) and a heading, field name or column header holds the English text of a Label whose key has no entry under `labels:` in the Setup record, `arc42-check` shall report CR-SET-08 as info, naming the Label key. Each English text is reported once per unit, at its first occurrence.

- Good: `language: de`, `labels: { scenario.environment: Umgebung }`, field name `Umgebung`.
- Bad: `language: de`, no `labels:` entry, field name `Environment`.

#### CR-SET-09 Marker left on a written chapter
warning · owner of the page (ADR 0013)

When a chapter page carries the `arc42:not-yet-written` marker and also holds content beyond its heading, anchors, comments and subsystem up-link stub, `arc42-check` shall report CR-SET-09 as warning and treat the chapter as written.

- Good: the marker removed when the first paragraph of chapter 4 was written.
- Bad: `<!-- arc42:not-yet-written -->` above two paragraphs of solution strategy.

#### CR-SET-10 Custom ADR template file exists and holds the chapter 9 fields
error · `arc42-setup` · applies only when the unit's effective `adr_template` is a path

When the custom ADR template file that `adr_template` names does not exist, or lacks a field of the strict chapter 9 ADR form (*Status*, *Superseded by*, *Date*, *Winning goal*, *Deviates from*; [documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)), `arc42-check` shall report CR-SET-10 as error, listing the missing fields. A path that does not end in `.md` or `.adoc` is reported as not a Markdown or AsciiDoc file, with no field list. A field counts when the file writes it as the form does: a row of a two-column table, or a `[horizontal]` list entry, whose name is the field's Label in the unit whose record holds the file (with that record's `labels:` override); an inherited file is matched on the System documentation's Labels. The path resolves in the folder of the record that names it. The finding sits at the `adr_template` line of that record. A subsystem with its own `adr_template` is checked like any unit. A subsystem that inherits a path is checked against the System documentation's file only when the System documentation is not a unit of this run (its own check reports it otherwise); that finding sits at the subsystem's `arc42.yml:1` and names the file by the path the System documentation's record gives. The rule is not decided while the System documentation is out of reach (CR-LNK-08). A unit running on detected values (CR-SET-01) is not checked.

- Good: `adr_template: adr-template.md`, and `adr-template.md` beside the 1.4 page holds the five fields, the body skeleton and the project's guidance.
- Bad: `adr_template: adr-template.md` and no such file; or the file holds Status and Winning goal only.

### BP: Boilerplate and gaps

ADR 0019. These rules report the forms of Boilerplate a script can recognise, and gaps written without their marker. A finding is fixed by deleting the sentence or asking for the missing fact, never by inserting a name to satisfy the script. Prose is read as for CR-STY-04: code, comments, link targets and chapter 12 term tables are not prose; table cells are. Sentences and words are split by Unicode rules; words are compared without case and without punctuation.

#### CR-BP-01 Template echo
warning · owner of the page · skipped where the section is Not yet written

When a sentence of a section's prose consists, apart from stop words, only of words of the section's heading Label, or shares a run of at least 8 words with that section's help text, `arc42-check` shall report CR-BP-01 as warning, quoting the sentence. The help text is the section's entry in `shared/arc42-cc-by-sa/<lang>/help.md` for the unit's `language` (`shared/companion/help-1.4.md` for 1.4), English where the package has none. The help text is compared as written and with its parenthesised asides removed, so a sentence copied from the help without them still matches. The rule runs in every language.

- Good: "The shop takes orders from customers and card payments through one provider."
- Bad: "Context and scope." under the heading *Context and Scope*; or a sentence copied from the help text: "Context and scope delimits your system from all its communication partners".

#### CR-BP-02 Meta-sentence
warning · owner of the page · English units only (CR-BP-10)

When a sentence of the prose matches the package's meta-sentence patterns, which describe the document instead of the system ("This chapter describes …", "This section gives an overview of …", "In the following, we …", "The purpose of this section is …"), `arc42-check` shall report CR-BP-02 as warning, quoting the sentence. A pattern matches only at the start of a sentence and needs a describing verb after the part it names, so "This section of the code base is owned by the Payment team." is prose about the system.

- Good: "Payment is separate because only it handles payment data."
- Bad: "This chapter describes the building blocks of the shop."

#### CR-BP-03 Placeholder instead of a marker
warning · owner of the page (ADR 0019)

When the prose holds `TODO`, `TBD`, `FIXME` or `N/A` as a whole word outside the visible line of an Open point, or a section of a chapter-map key has neither content (section 5; its sub-sections count) nor an `arc42:not-yet-written` or `arc42:not-applicable` marker, `arc42-check` shall report CR-BP-03 as warning. `TODO`, `TBD` and `FIXME` are matched in upper case only, `N/A` in any case. The finding names the marker to use: `arc42:todo` for an Open point ([documentation-structure.md](documentation-structure.md#open-point)), `arc42:not-applicable` for a decision to leave the section empty. A section without content is reported at its heading, a placeholder word at each occurrence.

- Good: `<!-- arc42:todo -->` then "Open point: which team owns the contract with the payment provider is not decided."
- Bad: "TODO: decide who owns the provider contract"; or `## Deployment View` with nothing under it and no marker; or a table cell `N/A`.

#### CR-BP-04 Not applicable without an anchored reason
warning · owner of the page (ADR 0019)

When an `arc42:not-applicable` marker is not followed by its visible line (the Label `chapter.not-applicable`, a colon and a reason), or the reason holds no anchor, `arc42-check` shall report CR-BP-04 as warning. An anchor is a link, an id of a form in [documentation-structure.md](documentation-structure.md#6-ids) (`CON-02`, `QG-01`, `ADR-03`, …), or a term of the unit's chapter 12. The visible line is the first non-blank line after the marker; a line that holds the Label and colon but no reason counts as no visible line. An id is any `<PREFIX>-<n>` with an upper-case prefix, so the `SYS-014` of an adopted chapter 9 counts. A term counts as a whole word of the unit's own chapter 12, compared without case. While that chapter is written but not in plugin form (CR-SET-06), a reason without a link or an id is not decided, because it may name a term.

- Good: "Not applicable: the shop runs as one process inside the [Hosting partner](03-context-and-scope.md#cp-hosting-partner)'s platform, which deploys it; see [CON-02](02-architecture-constraints.md#con-02)."
- Bad: "Not applicable: not relevant for this system."; or the marker with no visible line.

#### CR-BP-05 Near-duplicate across sections
info · owner of the page · heuristic

When a paragraph of at least 20 words in one section and a paragraph in another section of the same unit have a Jaccard similarity of at least 0.5 over their 5-word shingles (stop words kept), `arc42-check` shall report CR-BP-05 as info, at the later paragraph in chapter order, naming the first earlier one it repeats: one fact should have one home, linked from the other. A pair counts when either paragraph has 20 words. A list item and a table cell each count as a paragraph. A page of no chapter is a section of its own. Chapter order is chapter-map order, then page, then line; a page of no chapter comes last.

- Good: chapter 4 links `ADR-03`; only chapter 9 explains the provider's hosted page.
- Bad: the same paragraph about the hosted payment page in chapters 4 and 8.

#### CR-BP-06 Prose only restates a diagram edge
info · owner of the page · heuristic

When a sentence in the section of a D2 diagram consists, apart from stop words, only of words of one edge's source label, label (without the parenthesised technology that ends it) and target label, `arc42-check` shall report CR-BP-06 as info, quoting the sentence and the edge: the diagram already says it. A row of a table that writes out a diagram's edges by design is no sentence here: a chapter 3 interface row (one edge of the context diagram each), a 3.2 row (its Channel is what the technical context edges carry), a row of a chapter 5 *Interfaces* table and a chapter 7 node row ([documentation-structure.md](documentation-structure.md#12-forms)).

- Good: under the diagram, "Payment is separate because only it handles payment data."
- Good: the 3.2 row `Card payment | HTTPS, REST` under an edge `shop.if-card-payment -> payment-provider: "requests card payment (HTTPS, REST)"`.
- Bad: under `ordering -> payment: "requests payment"`, the sentence "Ordering requests payment from Payment."

#### CR-BP-07 Pasted config or repository file
info · owner of the page · heuristic

When a code block of a page has more than 10 lines and a configuration language tag (`yaml`, `yml`, `json`, `toml`, `xml`, `ini`, `properties`, `hcl`, `dockerfile`), or its text equals a file git tracks in the repository that holds the unit (LF-normalised, outer blank lines trimmed), `arc42-check` shall report CR-BP-07 as info: link the file instead. D2 blocks are not read. One finding per block, at its first line; a block equal to a tracked file names that file, its path relative to the unit folder. The repository is the one `git rev-parse --show-toplevel` names for the unit folder; outside a git repository only the configuration-language half is decided. Only tracked files of about the block's size are compared.

- Good: *Code*: [provider client](../../services/payment/src/provider-client.ts) and a 4-line snippet.
- Bad: the 40-line `docker-compose.yml` pasted into chapter 7.

#### CR-BP-08 Structure dump of code identifiers
info · owner of the page · heuristic

When a list (bulleted or numbered) or a single-column table (its header row left out) has at least 8 items and every item is only a code identifier or a path (a code span, or one token with `/`, `.`, `::` or camel case), with no other word, `arc42-check` shall report CR-BP-08 as info, at its first item: a listing the code can regenerate.

- Good: three blocks, each with its Responsibility and a *Code* path.
- Bad: a list of 14 package names under "Modules".

#### CR-BP-09 Open points, counted per unit
info · none (report only)

When a unit holds at least one Open point, `arc42-check` shall report CR-BP-09 once for the unit as info, with the count per chapter. The Open points are those `arc42-companion todos` lists ([tool-package.md](tool-package.md#subcommands)); each is counted under its chapter key, the innermost chapter-map section that holds it, in chapter-map order; Open points outside every mapped section are counted last as "no chapter".

- Good: no Open point (no finding).
- Bad: two `arc42:todo` markers in 1.2, two in chapter 4 and one scenario `open: …` in 10.2 → "5 Open points: 1.2 (2), 4 (2), 10.2 (1); see `arc42-companion todos`".

#### CR-BP-10 English-only rules not run
info · none (report only)

When a unit is not English (section 3), `arc42-check` shall report CR-BP-10 once for the unit as info, naming the rules it did not run because their patterns ship for English only: CR-BP-02 and CR-STY-25.

- Good: `language: en` (no finding).
- Bad: `language: de` → "not run for de: CR-BP-02, CR-STY-25".

### STK: stakeholders

#### CR-STK-01 Stakeholder ids unique and slug-form
error · `arc42-stakeholders` · skipped while 1.3 is Not yet written

When two rows of a unit's 1.3 share an id, or an id is not a lowercase kebab-case slug, `arc42-check` shall report CR-STK-01 as error.

- Good: `operator`, `security-officer`
- Bad: `Operator`, or `operator` twice

#### CR-STK-02 Row has role, concerns and expectations
warning · `arc42-stakeholders` · skipped while 1.3 is Not yet written

When a row of a 1.3 stakeholder table (in a subsystem: the Subsystem stakeholders table) has an empty Role, Concerns or Expectations cell, or a row of a subsystem's System stakeholders table has both Concerns here and Expectations here empty, `arc42-check` shall report CR-STK-02 as warning.

- Good: `| operator | Operator | Refilling … in minutes | Step-by-step service procedures … |`
- Bad: `| operator | Operator | | Service procedures |`

#### CR-STK-03 No email address in a row
warning · `arc42-stakeholders` · skipped while 1.3 is Not yet written

When a 1.3 row contains an email address, `arc42-check` shall report CR-STK-03 as warning.

- Good: Contact `@shop/ops-team`
- Bad: Contact `jane.doe@example.com`

#### CR-STK-04 No published influence/interest grid
warning · `arc42-stakeholders`

When a page of the unit holds a table or diagram with both an influence and an interest axis (Labels `stakeholders.influence` and `stakeholders.interest`), `arc42-check` shall report CR-STK-04 as warning. A table has the axes when its header cells hold both Labels; a diagram has them when its source block holds both words. An image is not read.

- Good: 1.3 with the strict columns only.
- Bad: `| Stakeholder | Influence | Interest |` anywhere in the unit.

#### CR-STK-05 Subsystem row references a system role
warning · `arc42-stakeholders` · skipped while the subsystem's 1.3 is Not yet written

When a row of a Subsystem documentation's Subsystem stakeholders table has an id that its System documentation's 1.3 defines, `arc42-check` shall report CR-STK-05 as warning ("reference it in System stakeholders instead").

- Good: System stakeholders row `| [operator](…/01-introduction-and-goals.md#sh-operator) | | Calibration steps for the Station's pumps |`
- Bad: Subsystem stakeholders row `| operator | Operator | … | … |`

#### CR-STK-06 Major stakeholders not recorded
info · `arc42-stakeholders` · skipped while 1.3 is Not yet written

When a unit's 1.3 has no Approval relevance column and no Major stakeholders line, `arc42-check` shall report CR-STK-06 as info, and CR-QG-06 is skipped for that unit. An Open point in the line's place ("Open point: Major stakeholders are not named yet.") is no Major stakeholders line. A Subsystem documentation is not checked: it records no Major stakeholders.

- Good: `Major stakeholders: [Operator](#sh-operator), [Guest](#sh-guest)` under the table; the older ``[`operator`](#sh-operator)`` reads the same.
- Bad: neither the column nor the line.

### CON: architecture constraints

#### CR-CON-01 CON ids unique and never reused
error · `arc42-constraints` · skipped while chapter 2 is Not yet written

When two constraints of a unit, counting the Lifted constraints list, share a CON id (compared by number), `arc42-check` shall report CR-CON-01 as error.

- Good: `CON-01`, `CON-02`, and `CON-03` in the Lifted constraints list
- Bad: `CON-02` in the Technical table and `CON-2` in the Lifted constraints list

#### CR-CON-02 Constraint has its row and a complete detail block
warning · `arc42-constraints` · skipped while chapter 2 is Not yet written

When a constraint's summary row has no detail block with the same id in its category, or a detail block has no row, or a row's Imposed by cell does not start with `fixed` or `negotiable`, or a detail block lacks a non-empty Background or Consequence field, `arc42-check` shall report CR-CON-02 as warning.

- Good: row `CON-01 | Runs on a Raspberry Pi 4 | fixed · Product owner | —` and its block with Background and Consequence
- Bad: row `CON-01 | Runs on a Raspberry Pi 4 | Product owner | —`, or a block without Consequence

#### CR-CON-03 Every Shapes id exists
error · `arc42-constraints` · skipped while chapter 2 is Not yet written

When a Shapes cell cites an ADR id that chapter 9 does not define, or a QG id that neither 1.2 nor chapter 10 defines, `arc42-check` shall report CR-CON-03 as error. A Shapes cell holding only `—` is valid.

- Good: `ADR-03, QG-02` with both defined
- Bad: `ADR-11` with chapter 9 ending at `ADR-08`

### VIEW: View chapters

Owned by `arc42-views`. The rules read the strict forms of chapters 3, 5, 6 and 7 ([documentation-structure.md](documentation-structure.md#12-forms)) and their diagrams (section 2). Terms used below:

- **Key:** an element's anchor without its prefix (`payment` for `bb-payment`), the same in every view and diagram of a unit.
- **Context diagram:** the first D2 diagram of chapter 3 above its 3.2 sub-heading. **3.2** is chapter 3's sub-heading titled with the Label `context.technical-context` and what follows it up to the next heading of its level or above; a **3.2 row** is a row of its Channel table; its partner is the partner of the interface its first cell links, or the partner that cell links itself. **Technical context diagram:** the first D2 diagram in 3.2. **Interface row:** a row of chapter 3's interface table. Its **interface key** is the key of the first `if-` anchor in its Interface cell, else of the first `if-` link; a row with neither is **unnamed**. Its **partner key** is the key of the first `cp-` anchor in its Partner cell, else of the first `cp-` or `bb-` link. Its **starter** is the partner when Started by equals the name in its Partner cell, and the system when it equals the first line of the subject's label (names compared as under *Home*); otherwise, and when both names are the same, the starter is not decided. **Level-1 diagram:** the first D2 diagram of chapter 5. **Subject:** the one shape with class `subject` in a diagram; a rule that needs a subject decides nothing for a diagram with none or several.
- **Level-1 block:** a chapter 5 entry with a `bb-` anchor at the shallowest heading level that holds a `bb-` entry in the chapter. A **refined block** is an entry followed, before the next entry of its own level, by entries one heading level deeper.
- **Home:** where a Shared element is defined in the System documentation ([documentation-structure.md](documentation-structure.md#shared-elements)). A **home link** is a link from another unit to a `bb-`, `cp-`, `if-` or `node-` anchor of its System documentation. The **home name** is the element's name there: the heading of a `bb-` entry, the name in the Partner, Interface or Node cell. Names are compared exactly, case included, after removing markup and collapsing runs of spaces; a label is compared by its first line. An alias anchor at the home resolves to its home, so a link to it names the element under its current home name.
- **Ports.** A port is a shape with `shape: port` directly inside the subject, a `boundary` or a block. Its key is the interface's anchor, `if-` included, unlike the key of a shape. A port **shows** an interface when its key is `if-<interface key>`.
- **The former form:** an interface table without the column Started by, or a level-1 *Interfaces* table with From and To. CR-VIEW-14 reports it once; CR-VIEW-03, CR-VIEW-07 and CR-VIEW-15 decide nothing from it.
- **Edges.** An undirected edge (`--`) counts for no direction, a two-way edge (`<->`) for both (CR-STY-19 reports both). An edge into a shape nested in the subject is an edge to the subject. A rule that needs a subject decides nothing without exactly one.

#### CR-VIEW-01 Shared element matches its home
error · `arc42-views` (ADR 0023) · skipped while the subsystem's chapter is Not yet written

When, in a Subsystem documentation, a home link in a View chapter has link text other than the home name, a shape or a port in the same chapter whose key is the home's key has a label other than the home name, an interface row that links a home names the other side in Started by than the home does (the subsystem's side at a chapter 3 home is the system; at a level-1 *Interfaces* home the side is read from Started by and With, and a home in the former form is not compared), the subsystem defines a `cp-`, `if-` or `node-` anchor whose key has a home of the same kind, or the subsystem's title (on a plain Site the level-1 heading of the unit's navigation page; under Antora the `title` in `antora.yml`) differs from the label of its level-1 entry in the System documentation, `arc42-check` shall report CR-VIEW-01 as error. A home link without text is not compared. A unit without a title (no navigation page, or an `antora.yml` without `title`) leaves the title part undecided. The homes are read from the System documentation's chapters while they are in plugin form: a home chapter not in plugin form leaves its elements undecided, and one that is Not yet written or absent holds no homes. Interface names after `via` on an edge are CR-VIEW-16's. A link to an old name's alias after a rename at the home is a mismatch: its text is the old name. The rule is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: subsystem chapter 3 row `[Payment provider](…/03-context-and-scope.md#cp-payment-provider)` and shape `payment-provider: "Payment provider"`; the system's row reads `Payment provider`.
- Bad: the subsystem's shape `payment-provider: "PSP"`, or `payment-provider: "payment provider"` (case differs); or its row `Card payment` started by `Payment provider`, while the home says `Shop`; or the subsystem's title `Payments` under the system's level-1 entry `Payment`.

#### CR-VIEW-02 Shared element has no home yet
warning · `arc42-views` (ADR 0023) · skipped while the subsystem's chapter 3 is Not yet written

When a Subsystem documentation's chapter 3 defines a `cp-` or `if-` anchor whose key has no home of the same kind in the System documentation, `arc42-check` shall report CR-VIEW-02 as warning: the system's chapter 3 should adopt the element, through the *from subsystems* round of `arc42-views`. The rule is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: the subsystem's row links `cp-fraud-scoring` in the system's chapter 3.
- Bad: the subsystem's row holds its own anchor `cp-fraud-scoring`, and the system's chapter 3 has no such partner.

#### CR-VIEW-03 Level 1 shows the interfaces of chapter 3
warning · `arc42-views` (ADR 0023) · skipped while chapter 3 or 5 is Not yet written; not decided from a table in the former form

The level-1 diagram is compared with the interface table, not with the context diagram, so an error in one diagram is no finding on the other. When the level-1 diagram has exactly one `boundary` shape and at least one interface row has an interface key, `arc42-check` shall report CR-VIEW-03 as warning:

- once per such row, at the row, for the first of these that holds:
  1. the boundary has no port that shows the interface (the message names a shape drawn for its partner outside the boundary, when there is one);
  2. the first line of that port's label differs from the name in the Interface cell;
  3. no edge joins the port and a shape inside the boundary;
- at the edge, when an edge between that port and a shape inside the boundary runs against the starter: from the port inwards when the system starts, or outwards to the port when the partner does;
- at the port, when a port of the boundary shows no row's interface and every row with an interface key has its port (else it is likely the missing one, misspelt);
- at the shape, when a shape outside the boundary has the partner key of rows that all have an interface key and all have their port: a partner behind a port is not drawn again.

A partner of an unnamed row, and every partner while no row has an interface key, is compared by its edges: when the level-1 diagram shows it, and no edge between it and a level-1 block (or a shape nested in one) runs from the starter of an unnamed row, the finding sits at that row; when an edge between them runs from a side that starts none of the partner's unnamed rows, it sits at the edge. A partner the level-1 diagram does not show is then not compared. An edge that needs a starter is not decided without one.

- Good: row `Card payment`, started by `Shop`, and `payment -> if-card-payment` inside the boundary. A second edge `ordering -> if-card-payment` is fine: several blocks may handle one interface.
- Bad: the same row and no port `if-card-payment` at level 1; or `if-card-payment -> payment`; or the shape `payment-provider` drawn outside the boundary.

#### CR-VIEW-04 Runtime scenario actors are known keys
warning · `arc42-views` · skipped while chapter 6 is Not yet written; not decided while chapter 3 or 5 is Not yet written or not in plugin form

When an actor of a runtime scenario's sequence diagram has a key that is neither a `cp-` or `bb-` anchor of the unit nor a shape key of its context diagram, `arc42-check` shall report CR-VIEW-04 as warning, naming the key, at the actor's line. The actors are the shapes D2 places as actors of the sequence diagram, by their own key; notes, spans and edge groups are not actors. A scenario's diagrams are those between its heading and the next heading of its level or above. The `cp-` and `bb-` anchors are read on every page of the unit, fixed or alias.

- Good: actors `customer`, `ordering`, `payment`, `payment-provider`, each defined in chapter 3 or 5.
- Bad: actor `psp`, defined nowhere.

#### CR-VIEW-05 Every *Runs* link names a block
warning · `arc42-views` · skipped while chapter 7 is Not yet written; applies while chapter 5 is Not yet written

When an entry of a chapter 7 *Runs* cell is not a link to a `bb-` anchor that exists in the unit (fixed or alias), `arc42-check` shall report CR-VIEW-05 as warning, once per entry. Entries are comma-separated. While chapter 5 is Not yet written, every entry is reported.

- Good: `[Ordering](05-building-block-view.md#bb-ordering)` and `bb-ordering` exists.
- Bad: `[Ordering](05-building-block-view.md#bb-order)`; or plain text `Ordering`.

#### CR-VIEW-06 Every level-1 block runs on a node
warning · `arc42-views` · skipped while chapter 7 or 5 is Not yet written

When a level-1 block is linked by no *Runs* cell of any environment, directly or through a block inside it, `arc42-check` shall report CR-VIEW-06 as warning, at the block's entry. A block is inside a level-1 block when its entry follows that level-1 entry, at a deeper level, before the next level-1 entry. A link counts by the fixed anchor or an alias.

- Good: `Shop cluster` runs `bb-ordering` and `bb-payment`, the only level-1 blocks.
- Bad: level-1 block `bb-audit` runs on no node.

#### CR-VIEW-07 Arrows agree with *Started by*
warning · `arc42-views` (ADR 0023) · each table skipped while its chapter is Not yet written; not decided from a table in the former form

**Chapter 3.** When exactly one subject exists in the context diagram, `arc42-check` shall report CR-VIEW-07 as warning, once per interface row, at the row, for the first of these that holds:

1. the row has an interface key and no port of the subject shows it;
2. the first line of that port's label differs from the name in the Interface cell, unless that cell is a home link (CR-VIEW-01);
3. the port does not have exactly one edge to a shape outside the subject (a two-way edge counts as two);
4. the other end of that edge is not the shape with the row's partner key;
5. the edge leaves the port and the partner is the starter, or it enters the port and the system is;
6. the row is unnamed, and no edge between the partner and the subject, outside any port, runs from the starter;

and in the diagram:

- at a port of the subject that shows no row's interface, when every row with an interface key has its port;
- at an edge between the subject itself and a partner whose rows all have an interface key and their port;
- at an edge between the subject itself and a partner with unnamed rows, when it runs from a side that starts none of them.

Conditions 3 and 4 are not decided while the context diagram has no shape with the partner key (CR-VIEW-12). Condition 5, and every direction of an unnamed row, are not decided without a starter.

**Chapter 5.** When a row of the level-1 *Interfaces* table links two level-1 blocks, and the level-1 diagram has no edge from the block in Started by (or a shape nested in it) to the block in With, `arc42-check` shall report CR-VIEW-07 as warning, at the row. Other edges between the two blocks are no finding. When a port of a block shows no row of that table, the finding sits at the port.

- Good: row `Payment provider | Card payment | Shop | payment results | card payment requests` and the one edge `shop.if-card-payment -> payment-provider`. Input needs no arrow of its own.
- Bad: the same row and `payment-provider -> shop.if-card-payment`; or two edges at the port; or the *Interfaces* row `Order payment | ordering | payment` and only `payment -> ordering`.

#### CR-VIEW-08 *Code* path exists
warning · `arc42-views` · skipped while chapter 5 is Not yet written

When a block's *Code* field names a path, relative to the root of the repository that holds the unit, that git does not track as a file or folder, `arc42-check` shall report CR-VIEW-08 as warning, naming the path. A *Code* value with whitespace in it (an Open point, a sentence) names no path. A link reads as its text. The repository and its tracked files are read as for CR-BP-07.

- Good: *Code* `services/ordering/`, and the repository tracks files below it.
- Bad: *Code* `services/orders/` after the folder was renamed.

#### CR-VIEW-09 Refined block has *Why refined*
warning · `arc42-views` · skipped while chapter 5 is Not yet written

When a refined block has no non-empty *Why refined* field, `arc42-check` shall report CR-VIEW-09 as warning, at the block's entry.

- Good: `Ordering` with *Why refined* "Order state changes come from three sources …" and its whitebox below.
- Bad: `Ordering` with entries one level deeper below it and no *Why refined*.

#### CR-VIEW-10 Runtime scenario has *Why kept*
warning · `arc42-views` · skipped while chapter 6 is Not yet written

When a runtime scenario (`RS-<n>` heading) has no non-empty *Why kept* field, `arc42-check` shall report CR-VIEW-10 as warning, at its heading.

- Good: `RS-01` with *Why kept* "Shows how QG-02 holds while the provider is slow (QS-03)."
- Bad: `RS-01` with its diagram and no *Why kept*.

#### CR-VIEW-11 Top-level folder mapped to no block
info · `arc42-views` · runs only with `check --code` · skipped while chapter 5 is Not yet written, and while no block of the unit has a *Code* field

When a top-level folder of the repository that holds the unit contains tracked files and no block's *Code* path equals it, lies inside it or contains it, `arc42-check` shall report CR-VIEW-11 as info, listing such folders once per unit. Folders starting with `.`, the folders of units, and the package's list of non-source folders (`docs`, `doc`, `test`, `tests`, `scripts`, `build`, `dist`, `vendor`, `third_party`, `node_modules`) are not listed. A folder holding a unit is skipped even when it is not a non-source folder. A block whose *Code* field holds an Open point still counts as a block with a *Code* field. The folders are listed in git's order.

- Good: *Code* `services/ordering/` and `services/payment/`; the only other top-level folders are `docs` and `.github`.
- Bad: a top-level folder `warehouse-sync/` that no *Code* path covers.

#### CR-VIEW-12 Diagram element without an Entry, or Entry without a shape
info · `arc42-views` · each chapter skipped while Not yet written

When a shape in a diagram of chapter 3, 5 or 7, other than one with class `subject` or `boundary`, has a key that is neither a `cp-`, `bb-` or `node-` anchor of the unit nor the key of a home link in that chapter, or a partner key of the interface table, a block entry or a node row has a key that no diagram of its chapter shows, or, when 3.2 holds a technical context diagram, a 3.2 row has a partner that this diagram does not show, or a shape of this diagram whose key is a partner key of the interface table has no 3.2 row, `arc42-check` shall report CR-VIEW-12 as info, naming the key, once per key. A shape is matched by its own key, wherever it is nested. Entries are read by their fixed anchors or by home links. Every part but the first decides nothing for a chapter holding a D2 diagram that D2.js did not compile. 3.2 without a technical context diagram, or marked Not applicable, is not compared. Chapter 6 is not read: its actors are CR-VIEW-04's.

- Good: the level-1 diagram shows `ordering` and `payment`, and both have entries.
- Good: 3.2 has the rows Storefront and Card payment, interfaces of Customer and Payment provider, and the technical context diagram shows `shop`, `customer` and `payment-provider`.
- Bad: the level-1 diagram shows `warehouse`, and chapter 5 has no `bb-warehouse` entry.
- Bad: the technical context diagram shows `warehouse`, a partner key, and 3.2 has no row for an interface of it; or 3.2 has the row Storefront and the technical context diagram shows no `customer`.

#### CR-VIEW-13 Block without a Responsibility
info · `arc42-views` (ADR 0013) · skipped while chapter 5 is Not yet written

When a chapter 5 block entry has no non-empty *Responsibility* field, `arc42-check` shall report CR-VIEW-13 as info, at the entry. An entry `arc42-setup` wrote on attach or for the shell (name, anchor and down-link only) is a gap not reached yet, and the check cannot tell it from others.

- Good: `Payment` with *Responsibility* "Takes card payments for orders and reports each result to Ordering."
- Bad: `Payment` with only its *Subsystem documentation* link.

#### CR-VIEW-14 Interface row is complete
warning · `arc42-views` · each table skipped while its chapter is Not yet written

When an interface table or a level-1 *Interfaces* table is in the former form, `arc42-check` shall report CR-VIEW-14 once for the table, at its header, and nothing per row. Otherwise it shall report CR-VIEW-14 as warning, once per row, naming what is wrong, when:

- Started by is empty or, in chapter 3, names neither the row's partner nor the subject;
- in a chapter 3 row whose Interface cell is no home link, Input or Output is empty, or both are `—`;
- in a chapter 3 row whose Interface cell is a home link, Input or Output is not empty: the data has one home;
- the Partner cell holds neither an anchor nor a link of a partner, a link to a `cp-` anchor of the unit has other text than the partner's name, or the row stands apart from the partner's other rows;
- the Interface cell is empty, or holds `—` while another row has an interface key or the partner's shape has the class `external`;
- in chapter 5, Started by or With links no `bb-` anchor of the unit.

A cell that holds an Open point is complete for this rule. With no subject in the context diagram, or several, Started by is only checked for being empty.

- Good: `Warehouse | Fulfilment | Shop | — | picking lists`.
- Bad: the same row with an empty Started by; or with an empty Input, which leaves open whether something comes back.

#### CR-VIEW-15 Block links the interfaces it handles
warning · `arc42-views` · skipped while chapter 3 or 5 is Not yet written; not decided from a table in the former form

When an edge of the level-1 diagram joins a port of the boundary that shows a chapter 3 interface and a level-1 block (or a shape nested in it), and that block's *Interfaces* field links no `if-` anchor of that interface, `arc42-check` shall report CR-VIEW-15 as warning, at the block's entry, once per interface. The field is the reader's way from level 1 to the partner in chapter 3.

- Good: `payment -> if-card-payment`, and Payment's *Interfaces* links `#if-card-payment`.
- Bad: the same edge, and Payment has no *Interfaces* field.

#### CR-VIEW-16 `via` names a known interface
warning · owner of the page (ADR 0023) · not decided while chapter 3 or 5 is Not yet written or not in plugin form

When the label of an edge or a message in a View chapter holds the word `via`, and the text after the last `via`, without the parenthesised technology that ends the label, is no interface name of the unit, `arc42-check` shall report CR-VIEW-16 as warning, naming the text. The interface names are those in the Interface cells of chapter 3 and of the level-1 *Interfaces* table, home links included. In an edge label, `via` is reserved for them ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2)).

- Good: `payment -> payment-provider: "requests card payment via Card payment (REST)"`, and chapter 3 names the interface Card payment.
- Bad: `"requests card payment via Card payments (REST)"`; or `"sends receipt via e-mail"`: the technology belongs in parentheses.

### SOL: solution strategy

Owned by `arc42-decisions` (ADR 0024). The rules read chapter 4 Approach blocks ([documentation-structure.md](documentation-structure.md#chapter-4-approach-strict)) and the chapter 9 ADRs they link. A *Serves* id is the QG or CON id a *Serves* link points at (`qg-<n>`, `con-<n>`).

#### CR-SOL-01 SA ids unique and never reused
error · `arc42-decisions` · skipped while chapter 4 is Not yet written

When two Approaches of a unit share an SA id (compared by number), `arc42-check` shall report CR-SOL-01 as error. The rule sees only the current document.

- Good: `SA-01`, `SA-02`, `SA-03`.
- Bad: `SA-02` and `SA-2`.

#### CR-SOL-02 Every *Serves* id exists
error · `arc42-decisions` · skipped while chapter 4 is Not yet written; applies while 1.2 or chapter 2 is Not yet written

When a *Serves* field cites a QG id that is not a ranked goal of the unit's 1.2, or a CON id that the unit's chapter 2 does not define (a lifted constraint is not defined), `arc42-check` shall report CR-SOL-02 as error. In a Subsystem documentation a CON id may also be defined in the System documentation's chapter 2 (not decided while it is out of reach, CR-LNK-08), and its QG ids are checked by CR-SOL-03 instead. The rule is not decided while 1.2 or chapter 2 is written but not in plugin form.

- Good: *Serves* `[Secure payment data](01-introduction-and-goals.md#qg-04)`, and 1.2 defines `QG-04`.
- Bad: *Serves* `[Scalability](01-introduction-and-goals.md#qg-09)`, and 1.2 ends at `QG-05`.

#### CR-SOL-03 Subsystem *Serves* only goals in its 1.2
error · `arc42-decisions` (ADR 0002) · skipped while the subsystem's chapter 4 is Not yet written; applies while its 1.2 is Not yet written

When an Approach of a Subsystem documentation serves a QG id that the subsystem's 1.2 does not list, `arc42-check` shall report CR-SOL-03 as error.

- Good: subsystem 1.2 lists `QG-01`, `QG-04`; *Serves* `QG-04`.
- Bad: *Serves* `QG-02`.

#### CR-SOL-04 Shown ADR status equals the ADR's Status
error · `arc42-decisions` · skipped while chapter 9 is Not yet written; a status after a *Details* link also while chapter 4 is Not yet written

When a *Details* link to an ADR is followed by a status word that differs from that ADR's Status, or by none while that Status is not `accepted`, or by one while it is `accepted`, `arc42-check` shall report CR-SOL-04 as error, naming both. An ADR without a *Status* field is not decided. The status word is plain text after the link, never a chip. The word is read through the field normaliser and compared without case; for `rejected`, the reason is not shown. On the chapter 9 page of a unit with an ADR folder ([documentation-structure.md](documentation-structure.md#adr-pages)), a status word after a link to an ADR page that differs from that ADR's Status is reported the same way; there the word is optional for every status, `accepted` included.

- Good: `[ADR-05](09-architecture-decisions.md#adr-05) proposed`, and `ADR-05` is `proposed`; on a chapter 9 index, `[ADR-05](adr/0005-….md#adr-05) accepted`, and `ADR-05` is `accepted`.
- Bad: the same, after `ADR-05` was accepted; on a chapter 9 index, `… accepted` after `ADR-05` was superseded.

#### CR-SOL-05 Approach has *Serves* and *Details* into 5, 8 or 9
warning · `arc42-decisions` · skipped while chapter 4 is Not yet written

When an Approach has no *Serves* link, no *Details* link, or a *Details* link to a page or anchor outside chapters 5, 8 and 9, `arc42-check` shall report CR-SOL-05 as warning, once per Approach at its heading, listing what is wrong. A *Details* link to a page or anchor that does not exist is left to CR-LNK-01; a link out of the unit is not decided.

- Good: *Serves* `QG-04` · *Details* `ADR-03`, `bb-payment`.
- Bad: no field line; or *Details* `[Context](03-context-and-scope.md#section-context-and-scope)`.

#### CR-SOL-06 *Details* links no superseded, deprecated or rejected ADR
warning · `arc42-decisions` · skipped while chapter 4 or 9 is Not yet written

When a *Details* link points at an ADR whose Status is `superseded`, `deprecated` or `rejected`, `arc42-check` shall report CR-SOL-06 as warning, naming the successor when *Superseded by* gives one.

- Good: *Details* `ADR-09`, which superseded `ADR-04`.
- Bad: *Details* `ADR-04 superseded`.

#### CR-SOL-07 *Serves* includes a linked ADR's Winning goal
warning · `arc42-decisions` · skipped while chapter 4 or 9 is Not yet written

When an ADR linked in *Details* has a *Winning goal* whose QG id the Approach's *Serves* does not cite, `arc42-check` shall report CR-SOL-07 as warning.

- Good: *Details* `ADR-03` (Winning goal `QG-04`), *Serves* `QG-04`.
- Bad: *Details* `ADR-03` (Winning goal `QG-04`), *Serves* `QG-02` only.

#### CR-SOL-08 Ranked goal served by no Approach
info · `arc42-decisions` (ADR 0013) · skipped while chapter 4 or 1.2 is Not yet written

When a ranked goal of 1.2 is cited by no Approach's *Serves*, `arc42-check` shall report CR-SOL-08 as info, once per such goal, at chapter 4's heading. A Subsystem documentation is not checked: it defines no goals.

- Good: every ranked goal is in some *Serves*.
- Bad: `QG-03` (rank 3) is in none.

#### CR-SOL-09 *Why* repeats ADR text
info · `arc42-decisions` · heuristic · skipped while chapter 4 or 9 is Not yet written

When an Approach's *Why* paragraph shares a run of at least 8 words with the body of an ADR its *Details* links (words compared as in CR-BP-01), `arc42-check` shall report CR-SOL-09 as info, once per Approach and ADR, at the *Why*: chapter 4 links the detail, it does not restate it.

- Good: *Why* "Card data goes from the customer's browser straight to the provider, so no shop component ever sees a card number."
- Bad: *Why* copies the ADR's Y-statement sentence.

### CPT: cross-cutting concepts

Owned by `arc42-concepts`. The rules read chapter 8 concept blocks ([documentation-structure.md](documentation-structure.md#chapter-8-concept-strict)).

#### CR-CPT-01 Concept anchors unique
error · `arc42-concepts` · skipped while chapter 8 is Not yet written

When two `concept-` anchors of a unit, counting alias anchors, are equal compared without case, `arc42-check` shall report CR-CPT-01 as error, at the second.

- Good: `concept-idempotent-payment-calls` and `concept-audit-logging`.
- Bad: two concepts with the anchor `concept-logging`; or a new concept whose anchor is another concept's alias.

#### CR-CPT-02 *Applies to* present and names known blocks
warning · `arc42-concepts` · skipped while chapter 8 is Not yet written; applies while chapter 5 is Not yet written, not decided while chapter 5 is not in plugin form

When a concept has no *Applies to* field, or the field holds an entry that is neither a link to a `bb-` anchor that exists in the unit nor the Label `concept.whole-system`, `arc42-check` shall report CR-CPT-02 as warning, listing the entries. Entries are the field's links plus its comma-separated texts. While chapter 5 is not in plugin form, only a missing field is decided.

- Good: *Applies to* `[Payment](05-building-block-view.md#bb-payment), [Ordering](05-building-block-view.md#bb-ordering)`; or `whole system`.
- Bad: no field line; or *Applies to* `backend services`.

#### CR-CPT-03 Domain model labels are glossary terms
warning · `arc42-concepts` · skipped while chapter 8 is Not yet written; applies while chapter 12 is Not yet written

When a shape in the diagram of the concept anchored `concept-domain-model` has a label that is no term of the unit's chapter 12 (for a subsystem, also of its System documentation's chapter 12), `arc42-check` shall report CR-CPT-03 as warning, naming the label. Labels are compared by their first line, as CR-LNK-06 compares terms. A term found only in the System documentation is not decided while it is out of reach (CR-LNK-08), and the rule decides nothing while chapter 12 is not in plugin form.

- Good: shapes `Order`, `Payment`, `Customer`, each a chapter 12 term.
- Bad: shape `OrderEntity`, which chapter 12 does not define.

#### CR-CPT-04 Concept applies to one block only
info · `arc42-concepts` · skipped while chapter 8 is Not yet written

When a concept's *Applies to* links exactly one block, `arc42-check` shall report CR-CPT-04 as info: a rule only one block follows may belong in that block's entry, or be a decision.

- Good: *Applies to* two blocks, or `whole system`.
- Bad: *Applies to* `[Payment](05-building-block-view.md#bb-payment)` only.

### QG: quality goals

#### CR-QG-01 No quality goals in a Subsystem documentation
error · `arc42-quality-goals` (ADR 0002)

When a unit with `mode: subsystem` holds a quality goal block or a further-goal block, `arc42-check` shall report CR-QG-01 as error.

- Good: subsystem 1.2 holds only the "helps meet" list.
- Bad: subsystem 1.2 holds a block `QG-07 Pump accuracy` with Rank and Statement.

#### CR-QG-02 QG ids unique and never reused
error · `arc42-quality-goals` · each of 1.2 and chapter 10 skipped while Not yet written

When two goals of a unit, counting ranked, further and withdrawn goals, share a QG id, `arc42-check` shall report CR-QG-02 as error. The rule sees only the current document ([documentation-structure.md](documentation-structure.md#6-ids)).

- Good: `QG-03` withdrawn with a reason, new goal `QG-07`.
- Bad: `QG-03` withdrawn and a new goal also `QG-03`.

#### CR-QG-03 Ranks unique, every pair decided, no cycle
error · `arc42-quality-goals` (ADR 0004) · skipped while 1.2 is Not yet written

When two ranked goals share a rank, a pair of ranked goals has no pairwise row with a Winner and a Guarantee, or the pairwise winners form a cycle or contradict the ranks, `arc42-check` shall report CR-QG-03 as error. A cycle and a contradiction of the ranks are separate findings.

- Good: ranks 1, 2, 3; rows `QG-01 / QG-02`, `QG-01 / QG-03`, `QG-02 / QG-03`, each with Winner and Guarantee, winners consistent with the ranks.
- Bad: `QG-02` and `QG-03` both rank 2, or row `QG-02 / QG-03` missing.

#### CR-QG-04 At most five ranked goals
warning · `arc42-quality-goals` (ADR 0013) · skipped while 1.2 is Not yet written

When a unit has more than 5 ranked goals, `arc42-check` shall report CR-QG-04 as warning.

- Good: 4 ranked goals.
- Bad: 6 ranked goals.

#### CR-QG-05 Every Serves id exists in 1.3
error · `arc42-stakeholders` (a likely typo → `arc42-quality-goals`) · skipped while 1.2 is Not yet written; applies while 1.3 is Not yet written

When a goal's Serves field cites a stakeholder id not defined in the unit's 1.3, including a temporary id left from a session, `arc42-check` shall report CR-QG-05 as error. The owner is set per finding. When 1.3 defines an id that equals the cited one apart from case, `-` and `_`, or one inserted, deleted or replaced character, the id is a likely typo: the owner is `arc42-quality-goals`, and the finding names that id ("did you mean `operator`?"). Otherwise 1.3 lacks the role, and the owner is `arc42-stakeholders`, which adds it. A Serves link cites the stakeholder its target names (`sh-<id>`), whatever its text: the role name, or the id with or without code font. A Serves entry without a link cites the id it names.

- Good: Serves `operator` and 1.3 defines `operator`.
- Bad: Serves `payment-auditor` and 1.3 has no such row → owner `arc42-stakeholders`.
- Bad: Serves `operater` and 1.3 defines `operator` → owner `arc42-quality-goals`, "did you mean `operator`?".

#### CR-QG-06 Every Major stakeholder served or has a reason
warning · `arc42-quality-goals` (ADR 0013) · skipped while 1.3 or 1.2 is Not yet written

When a Major stakeholder of the unit is cited in no ranked goal's Serves and has no reason line under the 1.2 overview, `arc42-check` shall report CR-QG-06 as warning. Major stakeholders are the rows with Approval relevance `High`, or, without that column, the ids the links on the Major stakeholders line of 1.3 target (`sh-<id>`, whatever the link text; an entry without a link names its id); with neither, the rule is skipped and CR-STK-06 reports why.

- Good: `security-officer` (Approval relevance High) is in Serves of `QG-02`.
- Bad: `security-officer` is High, cited by no goal, and no reason line names it.

#### CR-QG-07 Headline measure and Floor, or `open`
warning · `arc42-quality-goals` · skipped while 1.2 is Not yet written

When a ranked goal has no Headline measure in its overview row, or no Floor in its block, and the missing value is not written as `open`, `arc42-check` shall report CR-QG-07 as warning.

- Good: Headline measure `Time to the first search result, p95 at peak: ≤ 500 ms`, Floor `≤ 1 s`; or Floor `open`.
- Bad: Floor cell empty.

#### CR-QG-08 Known Q42 tags, own tags one to one
error · `arc42-quality-goals` (owns the fix even when the tag is on a scenario) · each of 1.2, chapter 10 and chapter 12 skipped while Not yet written

When a goal or scenario carries a tag that is neither a known Q42 tag nor an own tag in the System documentation's (or Single-repo documentation's) chapter 12 Q42 tags table, or that table maps one own tag to more than one Q42 tag or two own tags to the same Q42 tag, `arc42-check` shall report CR-QG-08 as error. A **known Q42 tag** is one of the nine dimensions or a name in the package's Q42 characteristic list; a synonym is known and yields no finding (`arc42-companion q42 --resolve` names its canonical tag). A table row whose Q42 tag is not a known Q42 tag is also CR-QG-08. A Subsystem documentation reads only its System documentation's table. An unknown tag is not decided while the System documentation is out of reach (CR-LNK-08) or its chapter 12 is not in plugin form.

- Good: `#safe`; or `#betriebssicher` with the table row `#betriebssicher → #safe`.
- Bad: `#fast`; or rows `#sicher → #safe` and `#sicher → #secure`.

#### CR-QG-09 Subsystem 1.2 cites existing system goals
error · `arc42-quality-goals` · skipped while the subsystem's 1.2 is Not yet written

When a Subsystem documentation's 1.2 lists a QG id that the System documentation does not define as a ranked or further goal, `arc42-check` shall report CR-QG-09 as error. The rule is not decided while the System documentation is out of reach (CR-LNK-08), or, for an id it does not define, while its 1.2 or chapter 10 is written but not in plugin form (CR-SET-06).

- Good: subsystem lists `QG-01`, and the system defines `QG-01`.
- Bad: subsystem lists `QG-09`, and the system's ids end at `QG-06`.

#### CR-QG-10 ADR Winning goal cites an existing QG id
error · `arc42-decisions` (ADR 0004) · skipped while chapter 9 is Not yet written; applies while the goals' chapter is Not yet written

When an ADR's *Winning goal* field cites a QG id that is not defined in the unit or, for a subsystem, in its System documentation, `arc42-check` shall report CR-QG-10 as error. A non-empty field that names no QG id is reported the same way. The rule is not decided while the System documentation is out of reach (CR-LNK-08), or while 1.2 or chapter 10 is written but not in plugin form (CR-SET-06).

- Good: `| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |`
- Bad: `| Winning goal | QG-12 |` with no `QG-12`.

#### CR-QG-11 Fewer than three ranked goals
info · `arc42-quality-goals` (ADR 0013) · skipped while 1.2 is Not yet written

When a unit has 1 or 2 ranked goals, `arc42-check` shall report CR-QG-11 as info.

- Good: 3 ranked goals.
- Bad: 2 ranked goals.

#### CR-QG-12 ADR without a Winning goal
info · `arc42-decisions` (ADR 0004) · skipped while chapter 9 is Not yet written

When an ADR's *Winning goal* field is empty or missing, `arc42-check` shall report CR-QG-12 as info. The finding sits at the field's line, or at the ADR's heading when the field is missing.

- Good: `| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |`
- Bad: `| Winning goal | |`

### QS: quality scenarios

#### CR-QS-01 Scenario well-formed
error · `arc42-quality-scenarios` (ADR 0010) · skipped while chapter 10 is Not yet written

When a non-withdrawn scenario lacks any of Source, Stimulus, Environment, Artifact, Response, Measure, Kind or State, has no Target and is not `open` with what it waits on, has other than exactly one Goal, has no Q42 tag, or has a Kind or State outside the allowed values, `arc42-check` shall report CR-QS-01 as error. One finding per scenario lists everything wrong with it and sits at its heading. Kind and State are compared without case; the Goal count is the number of distinct QG ids in the Goal field.

- Good: the scenario form of [skill-arc42-quality-scenarios.md](skill-arc42-quality-scenarios.md) with every field filled; or `Target` empty and `State` `open: waits on the pour limit (IF-01-R11)`.
- Bad: no `Environment` row; or `Target` empty and `State` `proposed`.

#### CR-QS-02 QS ids unique and never reused
error · `arc42-quality-scenarios` · skipped while chapter 10 is Not yet written

When two scenarios of a unit, counting withdrawn ones, share a QS id, `arc42-check` shall report CR-QS-02 as error. The rule sees only the current document.

- Good: `QS-12` withdrawn (tombstone), new scenario `QS-41`.
- Bad: `QS-12` withdrawn and a new scenario also `QS-12`.

#### CR-QS-03 One Headline scenario per ranked goal, equal to 1.2
error · `arc42-quality-scenarios`; a change of the numbers is handed to `arc42-quality-goals` · skipped while chapter 10 or 1.2 is Not yet written (CR-QS-04 covers goals without scenarios)

When a ranked goal has no or more than one non-withdrawn scenario marked Headline, or its Headline scenario's Target differs from the Target in the goal's overview row in 1.2, or its Floor differs from the Floor in the goal's block, `arc42-check` shall report CR-QS-03 as error. The 1.2 Target is the text after the last `: ` of the Headline measure cell. Values are compared without markup and with runs of spaces collapsed; a value 1.2 does not state is not compared (CR-QG-07 reports it).

- Good: 1.2 `≤ 500 ms` / Floor `≤ 1 s`; `QS-04` Headline `yes`, Target `≤ 500 ms`, Floor `≤ 1 s`.
- Bad: `QS-04` Target `≤ 400 ms`.

#### CR-QS-04 Every goal has a scenario
warning · `arc42-quality-scenarios` (ADR 0013) · skipped while 1.2 is Not yet written; applies while chapter 10 is Not yet written

When a ranked or further goal that is not withdrawn has no non-withdrawn scenario, `arc42-check` shall report CR-QS-04 as warning. A Subsystem documentation is not checked: it defines no goals. The finding sits at the goal's section in chapter 10, else at chapter 10's heading, else at the goal in 1.2.

- Good: `QG-03` has `QS-33`.
- Bad: `QG-03`'s section holds only the withdrawn `QS-12`.

#### CR-QS-05 Every scenario in a fitness function with a failure path
warning · `arc42-quality-scenarios` · skipped while chapter 10 is Not yet written

When a non-withdrawn scenario appears in no Fitness functions row of its goal's section, or a row's Failure path cell is empty, `arc42-check` shall report CR-QS-05 as warning. A scenario's goal is the one its Goal field names, else the goal section it sits in. A Fitness functions table is recognised by its header Labels.

- Good: `| HIL stop test | QS-01, QS-02 | Every release candidate | Misses Target: issue. Breaches Floor: release blocked. |`
- Bad: `QS-03` in no row; or the Failure path cell empty.

#### CR-QS-06 Quality tree equals the tool's output
error · `arc42-quality-scenarios` · skipped while chapter 10 is Not yet written

When the D2 source of 10.1 differs from the output of `arc42-companion tree` for the unit, `arc42-check` shall report CR-QS-06 as error. A 10.1 with no D2 block, and a chapter 10 with no 10.1 section, differ as well. A Subsystem documentation is not checked: it has no tree. The rule decides nothing while the unit's effective style is not decided (STY; CR-STY-16, CR-STY-33), because `tree` takes the tree's classes and its style line from that style and stops without it.

- Good: 10.1 regenerated after the last scenario edit.
- Good: an Antora unit with no `diagram_style` and a stale 10.1: no CR-QS-06, only CR-STY-16 (case `good-style-not-decided`).
- Bad: `QS-35` added to 10.2 and 10.1 not regenerated.

#### CR-QS-07 Subsystem scenarios only under goals in its 1.2
error · `arc42-quality-scenarios` · skipped while the subsystem's chapter 10 or 1.2 is Not yet written

When a scenario of a Subsystem documentation cites a Goal that the subsystem's 1.2 does not list, `arc42-check` shall report CR-QS-07 as error.

- Good: subsystem 1.2 lists `QG-01`, `QG-06`; scenario Goal `QG-06`.
- Bad: scenario Goal `QG-03`.

#### CR-QS-08 Open scenario under a rank 1–2 goal
warning · `arc42-quality-scenarios` · skipped while chapter 10 or 1.2 is Not yet written

When a scenario's State is `open` and its goal has rank 1 or 2, `arc42-check` shall report CR-QS-08 as warning, naming what it waits on. The message quotes the text after `open:` as written. In a Subsystem documentation the rank comes from the System documentation, and the rule is not decided while that is out of reach. A ranked goal without a rank is decided by neither CR-QS-08 nor CR-QS-09 (CR-QG-03 reports it).

- Good: no `open` scenario under QG ranks 1–2.
- Bad: `QS-03` (goal rank 1) `open: waits on IF-01-R11`.

#### CR-QS-09 Open scenario under any other goal
info · `arc42-quality-scenarios` · skipped while chapter 10 or 1.2 is Not yet written

When a scenario's State is `open` and its goal has rank 3 or lower or is a further goal, `arc42-check` shall report CR-QS-09 as info, naming what it waits on. Rank and message as for CR-QS-08.

- Good: no `open` scenario under those goals.
- Bad: `QS-32` (further goal QG-06) `open: waits on the CI runner upgrade`.

#### CR-QS-10 Title number differs from the Target
warning · `arc42-quality-scenarios` · skipped while chapter 10 is Not yet written

When a non-withdrawn scenario's title holds at least one value and no value in the title equals the scenario's Target, `arc42-check` shall report CR-QS-10 as warning, quoting the title's values and the Target. The finding sits at the scenario's heading. The comparison:

- **Target.** The Target cell, without markup and with runs of spaces collapsed, is read as an optional operator (`≤`, `<`, `≥`, `>`, `=`, `<=`, `>=`), a number and a unit (the rest of the cell, for example `ms` or `person-days`). A Target that is empty or does not read this way is not compared (CR-QS-01 reports a missing Target).
- **Values in the title.** A value is a number followed, after at most one space, by a unit: a unit of the unit table or the Target's own unit as written. A number with any other word after it ("50 stops") is not a value. A title without a value is not compared; AC-QS-08 judges it.
- **Operator ignored.** Titles say the operator in words ("within", "at most"), so only number and unit are compared.
- **Numbers** are compared as decimals, with `.` or `,` as the decimal mark: `1.0 s` equals `1 s`.
- **Units** are compared without case, after the unit table maps each spelling to one symbol: `ms` (millisecond, milliseconds), `s` (sec, second, seconds), `min` (minute, minutes), `h` (hour, hours), `d` (day, days), `%` (percent). Units are never converted into each other, so `1 s` in the title and a Target of `≤ 1000 ms` differ: title and Target use the same unit.

- Good: title "Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`", Target `≤ 200 ms`; or title "… within 1 second …", Target `≤ 1 s`.
- Bad: the same title with Target `≤ 150 ms`; or title "… within 500 ms …" (the Floor), Target `≤ 200 ms`.

### RSK: risks and technical debt

Owned by `arc42-risks`. The rules read chapter 11 risk items ([documentation-structure.md](documentation-structure.md#chapter-11-risk-item-strict)); closed-vocabulary values go through the field normaliser.

#### CR-RSK-01 RISK ids unique and never reused
error · `arc42-risks` · skipped while chapter 11 is Not yet written

When two risk items of a unit, counting `closed` ones, share a RISK id (compared by number), `arc42-check` shall report CR-RSK-01 as error. The rule sees only the current document.

- Good: `RISK-04` closed (tombstone), new item `RISK-09`.
- Bad: `RISK-04` closed and a new item also `RISK-04`.

#### CR-RSK-02 Kind, Priority and Status hold allowed values
error · `arc42-risks` · skipped while chapter 11 is Not yet written

When a risk item's *Kind* is missing or not `risk` or `debt`, its *Priority* is missing or not `high`, `medium` or `low`, or its *Status* is missing or not `open`, `mitigated`, `accepted`, `occurred` or `closed`, `arc42-check` shall report CR-RSK-02 as error, one finding per item listing every wrong field. Values are compared without case; the status is the text before the first `:`.

- Good: Kind `risk`, Priority `high`, Status `accepted: the provider's SLA covers it`.
- Bad: Priority `critical`; or no Status row.

#### CR-RSK-03 *Source* resolves and is no superseded ADR
warning · `arc42-risks` · skipped while chapter 11 is Not yet written; applies while the source's chapter is Not yet written

When a risk item's *Source* links an anchor that does not exist in the unit, links outside chapters 3, 9 and 10 (a debt item's *Source* may also link the risk item it grew from, a `risk-` anchor in chapter 11), or links an ADR whose Status is `superseded`, `arc42-check` shall report CR-RSK-03 as warning. A missing *Source* is no finding.

- Good: `Source | [Card payment](03-context-and-scope.md#if-card-payment)` and the anchor exists.
- Bad: `Source | [ADR-04](09-architecture-decisions.md#adr-04)` with `ADR-04` superseded by `ADR-09`.

#### CR-RSK-04 Items ordered by Priority, then id
warning · `arc42-risks` · skipped while chapter 11 is Not yet written

When the risk items of chapter 11 are not in this order, `arc42-check` shall report CR-RSK-04 as warning, once, at the first item out of place: items that are not `closed` by Priority (`high`, `medium`, `low`), then by id; then every `closed` item. Items with an invalid Priority (CR-RSK-02) are left out of the comparison. `closed` items are not sorted among themselves. The first item out of place is the first item whose place differs from the one that order gives it.

- Good: `RISK-02` high, `RISK-05` high, `RISK-01` medium, `RISK-03` closed.
- Bad: `RISK-01` medium before `RISK-02` high; or a `closed` item before an `open` one.

#### CR-RSK-05 Open Headline scenario named by no risk item
info · `arc42-risks` (ADR 0013) · skipped while chapter 11, chapter 10 or 1.2 is Not yet written

When a ranked goal's Headline scenario has State `open`, and no risk item that is not `closed` links that scenario (`qs-<n>`) or its goal (`qg-<n>`) anywhere in its block (fields, cause, *Consequence*, *Measure*), compared by number, `arc42-check` shall report CR-RSK-05 as info, at the scenario's heading. The document records no measured values, so a Headline scenario whose Target or Floor still waits is the one it can show is not yet met. A Subsystem documentation is not checked: it has no ranked goals.

- Good: `QS-03` (Headline of `QG-01`) is `open: waits on IF-01-R11`, and `RISK-02`'s *Source* links `qs-03`.
- Bad: the same scenario, and no risk item links `qs-03` or `qg-01`.

### LNK: links

#### CR-LNK-01 Cross-document links resolve
error · owner of the page (ADR 0001)

When a link from one unit to another names a *(document, page, anchor)* whose page or anchor does not exist, `arc42-check` shall report CR-LNK-01 as error. A link from one unit to another is a relative link into another unit's folder, a forge URL into the System documentation's folder, a forge URL in a level-1 entry (`bb-`), or an Antora `xref:` to another component; the check ignores every other link. Markdown links are inline links `[text](target)`; autolinks and reference-style links are not read. AsciiDoc links are `xref:`, `link:` and URL macros outside delimited blocks, comments and code spans. An anchor exists only when the page writes it explicitly. The subsystem's chapter 5 up-link is reported only by CR-LNK-03.

- Good: `xref:system::quality-goals.adoc#qg-01[]`, and the system page holds `[[qg-01]]`.
- Bad: `xref:system::quality-goals.adoc#qg-09[]` with no such anchor.

#### CR-LNK-02 Subsystem's system pointer resolves
error · `arc42-setup` (ADR 0009)

When a Subsystem documentation's system pointer, from `arc42.yml` in plain setups or from the Antora playbook's content source, does not lead to a unit with `mode: system`, `arc42-check` shall report CR-LNK-02 as error.

- Good: `system: { repo: …/shop-system, branch: main, path: docs/system }` and `docs/system/arc42.yml` there has `mode: system`.
- Bad: `path: docs/sytem`.

#### CR-LNK-03 Subsystem chapter 5 links up to a system level-1 entry
error · `arc42-setup` (attach) · applies to the up-link stub even while the subsystem's chapter 5 is Not yet written

When a Subsystem documentation's chapter 5 has no up-link, or its up-link does not resolve to a level-1 entry in the System documentation's chapter 5, `arc42-check` shall report CR-LNK-03 as error. The up-link is the first cross-document link of the subsystem's chapter 5.

- Good: `Level-1 entry in the System documentation: […](…/05-building-block-view.md#bb-payment)` and the system holds `bb-payment`.
- Bad: the link points at `#bb-payments`.

#### CR-LNK-04 Visible subsystem listed at level 1
warning · `arc42-setup` (attach) (ADR 0013) · Not yet written (the system's chapter 5): skipped; CR-SET-07 reports the gap

When a Subsystem documentation that the run can see points at a System documentation whose chapter 5 has no level-1 entry linking to that subsystem, `arc42-check` shall report CR-LNK-04 as warning. The finding sits at the up-link of the subsystem's own chapter 5, else at that chapter's heading, else, when the subsystem has no chapter 5, at its chapter 1 heading. The rule is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: system chapter 5 holds `bb-payment` with a Subsystem documentation link to the payment unit.
- Bad: the payment unit exists, and the system's chapter 5 has entries for other blocks only.

#### CR-LNK-05 Deviation ADRs link an existing system item
error · `arc42-decisions` · skipped while the subsystem's chapter 9 is Not yet written

When a Subsystem documentation's ADR has a *Deviates from* link that does not resolve to a page or anchor in the System documentation, `arc42-check` shall report CR-LNK-05 as error. Every cross-document link in the field is checked. A non-empty field with no link into the System documentation (plain text, a link within the unit, a link elsewhere) is reported the same way. The rule is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: `| Deviates from | [Logging concept](…/08-concepts.md#concept-logging) |` and the anchor exists.
- Bad: the anchor `#concept-loging`.

#### CR-LNK-06 Subsystem glossary does not redefine a system term
warning · `arc42-glossary` · skipped while the subsystem's chapter 12 is Not yet written

When a Subsystem documentation's chapter 12 defines a term that the System documentation's chapter 12 also defines, `arc42-check` shall report CR-LNK-06 as warning. Terms are compared without case, emphasis marks, anchor markup and repeated spaces. A table whose first two header cells are the Term and Definition Labels holds terms; an Avoid column is found by its Label anywhere after them, and other columns (translations, arc42 Tip 12-4) are not read. The rule is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: subsystem chapter 12 defines `Pump tube` only; the system defines `Pod`.
- Bad: both define `Pod`.

#### CR-LNK-07 *Superseded by* resolves and forms no cycle
error · `arc42-decisions` · skipped while chapter 9 is Not yet written

When an ADR's *Superseded by* field cites an ADR id that does not exist in the unit, or following *Superseded by* links returns to an ADR already visited, `arc42-check` shall report CR-LNK-07 as error. A non-empty field that names no ADR id is reported as citing none that exists. A cycle is reported once, at the *Superseded by* field of its first ADR in document order, with its path (`ADR-04 > ADR-09 > ADR-04`); an ADR that only leads into a cycle is not reported, and an ADR superseded by itself is a cycle of one.

- Good: `ADR-04` superseded by `ADR-09`, `ADR-09` accepted.
- Bad: `ADR-04` superseded by `ADR-09`, and `ADR-09` superseded by `ADR-04`.

#### CR-LNK-08 Cross-document target unverified
info · owner of the page (ADR 0001)

When a cross-document rule cannot reach the other unit by any step of the resolution order (section 2), `arc42-check` shall report CR-LNK-08 as info, naming the target, and shall not count the target as passed.

- Good: the payment unit resolved through `arc42.local.yml`.
- Bad: `--offline`, no local checkout → "unverified: https://github.com/example/payment".

#### CR-LNK-09 A superseded ADR names its successor
error · `arc42-decisions` · skipped while chapter 9 is Not yet written

When an ADR's Status is `superseded` and its *Superseded by* field is empty or missing, `arc42-check` shall report CR-LNK-09 as error. The status is the text before the first `:`, compared without case ([documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)); `rejected: <reason>` and the other statuses never need a successor. (The chapter 9 ADR form requires *Superseded by* when the status is `superseded`; CR-LNK-07 checks the id it names.) The finding sits at the field's line, or at the ADR's heading when the field is missing. A field whose text names no ADR id is left to CR-LNK-07.

- Good: `ADR-04` Status `superseded`, *Superseded by* `ADR-09`.
- Bad: `ADR-04` Status `superseded`, *Superseded by* empty.

#### CR-LNK-10 *Work items* are links or known short references
error · owner of the page (`arc42-decisions` for an ADR, `arc42-risks` for a risk item) · skipped while chapter 9 or 11, where the field sits, is Not yet written

When an entry of an ADR's or a risk item's *Work items* field is neither a link to an absolute `http` or `https` URL nor a short reference whose prefix the unit's effective `trackers` map names ([documentation-structure.md](documentation-structure.md#2-setup-record)), `arc42-check` shall report CR-LNK-10 as error, once per entry. Entries are separated by commas. A short reference is the prefix followed by a non-empty id without whitespace; prefixes are compared with case, and the longest matching prefix wins. A link entry is exactly one link: an entry that holds a link and further text is reported. The check never calls a tracker. For a Subsystem documentation, a prefix it does not name itself is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: `[POD-41](https://example.atlassian.net/browse/POD-41)`; or `SHOP-88` with `trackers: { "SHOP-": … }`
- Bad: `SHOP-88` with no `trackers` entry for `SHOP-`; or `example.atlassian.net/browse/POD-41` (no scheme).

#### CR-LNK-11 AsciiDoc heading has one block anchor
error · owner of the page

When an AsciiDoc heading, or any other block (such as a constraint's detail block), has more than one block anchor on the lines above it and on its own attribute line, `arc42-check` shall report CR-LNK-11 as error, at the heading or the block, naming every block anchor but the last: Asciidoctor renders only the last, so links to the others break. A block anchor is a line holding only `[[id]]` or `[[id,text]]`, or a block attribute line with an id, after the block style when it has one (`[#id]`, `[#id.role]`, `[horizontal#id.role]`); attribute lines without an id (`[.arc42-entry]`) may sit between the anchors and the heading. For a heading, the fix keeps the fixed anchor above the heading and moves each other id inline to the start of the title; for another block, it keeps one id on the block ([documentation-structure.md](documentation-structure.md#6-ids), Anchors). Inline anchors in the title are not block anchors. Markdown pages are not checked.

- Good: `[[concept-retries]]`, `[.arc42-entry]`, `=== [[concept-old]]Retries`.
- Bad: `[[concept-retries]]`, `[.arc42-entry]`, `[[concept-old]]`, `=== Retries` (only `concept-old` renders); or `[[section-quality-goals]]`, `[[QG]]`, `== Quality Goals`.

#### CR-LNK-12 Chapter 9 links every ADR page
warning · `arc42-decisions` · skipped while chapter 9 is Not yet written

When a unit has an ADR folder (`adr_pages`) and an ADR page ([documentation-structure.md](documentation-structure.md#adr-pages)) is not linked from the chapter 9 page, `arc42-check` shall report CR-LNK-12 as warning, at the ADR page's title, naming the page. A link counts with or without the `#adr-<n>` fragment. Readers find ADRs through the index; the check finds them through the folder, so an ADR missing from the index is still read.

- Good: `adr/0007-use-postgresql.md`, and chapter 9 lists `[ADR-0007 Use PostgreSQL](adr/0007-use-postgresql.md#adr-0007)`.
- Bad: `adr/0008-cache-prices.md` exists and chapter 9 does not link it.

#### CR-LNK-13 AsciiDoc cross references resolve on their page
error · owner of the page · AsciiDoc units only

Asciidoctor resolves a cross reference without a page part only within the document it renders. Under Antora every page is its own document; on a plain Site the forge renders each file on its own. A link to an anchor on another page therefore names the page ([documentation-structure.md](documentation-structure.md#7-links-between-units), Within a unit).

When an internal cross reference without a page part (`<<id>>`, `<<id,text>>`, `xref:id[]`, `xref:#id[]`) names an id that is not defined in the reference's document, `arc42-check` shall report CR-LNK-13 as error, at the reference.

- **What it reads.** Cross references outside delimited listing, literal, passthrough and comment blocks, outside comments, code spans, literal paragraphs (indented lines) and passthroughs (`+…+`, `pass:[…]`), as CR-LNK-01 reads links; table cells are read. An escaped reference (`\<<id>>`, `\xref:`) is text, not a reference. A reference whose id holds an attribute reference (`{…}`) is not read. A natural cross reference (`<<Section Title>>`: the id holds a space or an upper-case letter) is defined when it names an id of the document, or when a section title of the document, or a section's reference text (`reftext`), reads that text.
- **The documents** are the pages the Site renders that no page of the unit includes (under Antora a page in a module's `pages/` folder whose path has no part starting with `_` or `.`; on a plain Site every page file). A file included by a page is checked only as part of the documents that include it, also when Antora renders it on its own too: the check reads it as the including page shows it. A file no document includes and the Site does not render (a partial nobody includes) is not read.
- **The document** of a page is the page plus every file it includes (`include::`), transitively. A page that another page of the unit includes is read as part of the including page's document, so an adopted master document that includes every chapter gives no finding. Include targets resolve as Asciidoctor and Antora resolve them: a path relative to the including file, or under Antora a resource id (`partial$…`, `example$…`, `<module>:partial$…`). A document with an include the check cannot resolve (an attribute in the target, a missing file, a URL), a partial include (`tag=`, `tags=`, `lines=`) or an include inside a conditional (`ifdef::`, `ifndef::`, `ifeval::`) is not decided. Ids are read where references are read: an anchor inside a skipped region defines nothing.
- **Defined ids:** every block anchor (`[[id]]`, `[[id,text]]`, `[#id]`, `[#id.role]`, an id on any block attribute line), every inline anchor (`[[id]]` or `anchor:id[]` in text), the fixed anchor above a page title (although Antora does not render it, [documentation-structure.md](documentation-structure.md#8-scaffolding)), and the id Asciidoctor generates for a section heading without a written id (a block anchor, or an inline anchor ending its title; an inline anchor at its start is an alias and keeps the generated id) ([documentation-structure.md](documentation-structure.md#6-ids), *Auto-generated ids*).
- **The message.** When the id is defined on another page of the unit, the finding names that page and the fix in the Site's link form, keeping the reference's text: Antora `xref:glossary.adoc#term-cockpit[Cockpit]`, or `xref:<module>:<page>.adoc#…` when the page is in another module; a plain Site the relative `xref:12-glossary.adoc#term-cockpit[Cockpit]`. An id defined only in an included file names the page that includes it. When several pages define it, the first in path order is named. A reference without text gets the anchor's reference text (`[[id,text]]`), else the section title, else the id, as the fix's link text; a natural reference's fix names the section's id. When the id is defined nowhere in the unit, the finding says the anchor does not exist.

Markdown units are not read. In-unit references that name a page (`xref:page.adoc#id[]`, `<<page.adoc#id>>`) are not read either.

- Good: a glossary row on `glossary.adoc` writes `<<term-pod,Pod>>`, and `[[term-pod,Pod]]` is on the same page.
- Good: `index.adoc` includes every chapter file and links across them with `<<qg-01>>`.
- Bad: `<<term-cockpit,Cockpit>>` on `index.adoc`, with `[[term-cockpit]]` only on `glossary.adoc` → "Anchor `term-cockpit` is on `glossary.adoc`, not on this page: write `xref:glossary.adoc#term-cockpit[Cockpit]`."
- Bad: `<<no-such-id>>`, defined nowhere in the unit → "Anchor `no-such-id` does not exist."

### STY: style and diagrams

**The unit's style file** (ADR 0029). It is a recorded or fixed fact, never read from what the diagrams include ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)):
- **Plain setup:** `diagram-style.d2` at its location; in a Subsystem documentation, its copy there. A unit on detected values (CR-SET-01) is a plain unit, and this is its style file too.
- **Antora, System or Single-repo documentation:** the partial `modules/ROOT/partials/<name>` of its component, `<name>` being the Setup record's `diagram_style`.
- **Antora, Subsystem documentation:** the partial its System documentation's record names, in the system's component. Its own record's `diagram_style` is ignored (CR-STY-34).

**Not decided** is a state of the unit, whatever the check reports:
- under Antora, when the record of the System or Single-repo documentation has no `diagram_style` (an Antora candidate, which has no record, included);
- in an AsciiDoc unit, when the style file named above does not exist (`diagram_style: none` names no partial);
- in an Antora Subsystem documentation, when its system's style file is not decided or cannot be read.

CR-STY-16 and CR-STY-33 report the first two cases. The check reports them on every unit it runs rules on, a detected plain unit included. An Antora candidate gets only CR-SET-01 (section 2), and its style is not decided all the same. A Markdown unit is always decided: with no style file it has the default style, and the rules that compare with the style file decide nothing for it, CR-STY-09 alone excepted.

**The unit's effective style** is its style file; for a Markdown unit with none, the default style ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)). While the unit's style is not decided, it has no effective style. Then the rules that compare with the style file decide nothing, CR-STY-09 and CR-QS-06 among them. `tree`, `d2`, `d2 read-back`, `d2 preview` and the previews of `changes` behave as [tool-package.md](tool-package.md#package) (The unit's style, not decided) says. Nothing a tool writes changes whether the style is decided: only the Setup record and the style file decide it. CR-STY-09 compares a copied style block with the effective style.

#### CR-STY-01 D2 uses only style-file classes
error · owner of the page

When a D2 diagram of a unit uses a class that the unit's style file (or its system's) does not define, `arc42-check` shall report CR-STY-01 as error.

- Good: `shop: "Shop" { class: subject }`
- Bad: `shop: "Shop" { class: highlight }`

#### CR-STY-02 Classes and legend entries match one to one
error · `arc42-setup`

When a class of the style file has no legend entry or more than one, or a legend entry names no class of the style file, `arc42-check` shall report CR-STY-02 as error. A Subsystem documentation is not checked: its 1.4 links to the system's legend. A unit with no legend is not checked either. It has no legend when its 1.4, or the conventions page 1.4 links to, holds no legend table (a table whose headers are the Labels `diagram-guide.class` and `diagram-guide.meaning`), or when 1.4 is `absent`. The Diagram guide is optional, and an AsciiDoc unit has a style file without it (ADR 0029).

- Good: eight classes, eight legend rows with the same names.
- Good: an AsciiDoc unit whose user declined the Diagram guide: `diagram-style.d2` holds the default style, and 1.4 holds no legend table (case `good-asciidoc-no-legend`).
- Bad: class `node` with no legend row; or legend row `database` with no class.

#### CR-STY-03 Subsystem style copy matches, or partial resolves
error · `arc42-setup` (ADR 0006)

When, in a plain setup, a Subsystem documentation's `diagram-style.d2` differs from its system's file apart from the source header, or, under Antora, the target of its include of the system component's style partial (`include::system:ROOT:partial$diagram-style.d2[]`, the partial the System documentation's `diagram_style` names) does not exist, `arc42-check` shall report CR-STY-03 as error. A missing copy is no finding of this rule; in an AsciiDoc unit it is CR-STY-33.

- Good: copy identical below the header.
- Bad: copy has `stroke-width: 2` where the system file has `3`.

#### CR-STY-04 Avoid-list words
warning · owner of the page

When the prose of a unit contains a word listed in its Writing guide's avoid list, `arc42-check` shall report CR-STY-04 as warning, naming the replacement. A row whose word carries a trailing qualifier in parentheses (`should (in a requirement)`) is not checked: the check cannot tell where the qualifier applies, and the writing skills apply it ([conventions-and-diagrams.md](conventions-and-diagrams.md)). Every other listed word is found as a whole word in any case; code, comments, link targets and the avoid list itself are not prose, nor is the avoid table in any unit's 1.4 (a subsystem's own included).

The Avoid cells of chapter 12 term tables extend the avoid list, each word with its row's term as replacement: those of the unit's own chapter 12 and, in a Subsystem documentation, those of the System documentation's chapter 12 (not decided while it is out of reach, CR-LNK-08). An Avoid word that equals its own row's term apart from case (a **casing variant**, `ISOBus` for `ISOBUS`) is found with case; every other word in any case.

Each occurrence is reported once, for the longest listed word that matches there: with `trade fair` and `fair` listed, "trade fair" is one finding, for `trade fair`. A word that is a term of the unit's own chapter 12 is not reported from the System documentation's Avoid cells. Chapter 12 term tables are not prose.

- Good: "The Station stops every Pod."
- Good: "Only the active milestone should be worked on." with `should (in a requirement)` on the avoid list: a qualified row is not checked.
- Bad: "The Station simply stops every Pod." with `simply` on the avoid list.
- Bad: "The Station stops every module." with `module` in the Avoid cell of `Pod` → replacement `Pod`.
- Good: "The ECU speaks ISOBUS." with `ISOBus` in the Avoid cell of `ISOBUS`. Bad: "The ECU speaks ISOBus." (one finding, replacement `ISOBUS`).
- Bad: "We meet at the trade fair." with `trade fair, fair` in the Avoid cell of `Exhibition`: one finding, for `trade fair`.

#### CR-STY-05 Deprecated D2 syntax
warning · owner of the page (ADR 0008)

When a D2 diagram uses syntax that the target D2 version deprecates, `arc42-check` shall report CR-STY-05 as warning, naming the replacement. The package holds the list of deprecated syntax for the target version (what that D2 version warns about) and updates it when the target moves.

- Good: `layout: sequence`
- Bad: `shape: sequence-diagram`, which the target version deprecates and D2 1.0 removes: "use `layout: sequence`".

#### CR-STY-06 Diagram bridge hash current
error · owner of the page (ADR 0007)

When `diagram_bridge` is `true` and a bridged diagram's recorded hash differs from the hash of its source plus style, or its SVG is missing, or an SVG in the unit's `diagrams/` folder is referenced by no marker, `arc42-check` shall report CR-STY-06 as error. A marker with no `src=` hash, and markers that hold no D2 diagram, are reported as well. An orphan SVG is reported at `diagrams/<name>.svg` with no line, owned by `arc42-setup`. The conditions are those of `bridge verify` ([conventions-and-diagrams.md](conventions-and-diagrams.md#6-diagram-bridge)).

- Good: `src=` hash equals `arc42-companion bridge verify`'s hash, and `diagrams/context-shop.svg` exists.
- Bad: the fence was edited after the SVG was rendered.

#### CR-STY-07 Non-D2 and unstyled D2 diagrams
info · none (report only)

When a unit holds a diagram of another type than D2, an image diagram, a D2 diagram that uses no class from the style file, or a D2 block macro whose source file cannot be resolved, `arc42-check` shall report CR-STY-07 as info, once per diagram. A diagram of another type is any diagram Kroki renders other than D2 (PlantUML, Mermaid, Structurizr, C4-PlantUML, Graphviz, Ditaa, BPMN and the rest of Kroki's diagram types), written as an AsciiDoc block (`[plantuml]`), an AsciiDoc block macro (`structurizr::partial$workspace.dsl[svg]`) or a Markdown fence (```` ```mermaid ````). A D2 block macro reads its source file ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Adopted D2 files), and the D2 rules apply to that file as to an inline block.

- Good: every diagram is D2 with style classes, inline or in a file a `d2::` macro references.
- Bad: a ```` ```mermaid ```` block in chapter 6; or `structurizr::partial$workspace.dsl[svg,view-key=ContainerDiagram]`; or `d2::partial$missing.d2[svg]` whose file does not exist.

#### CR-STY-08 `d2 validate` passes
error · owner of the page

Where a local D2 is available, when `d2 validate` fails on a diagram's source with the style its published form sees expanded ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Read as published), `arc42-check` shall report CR-STY-08 as error with D2's message. A diagram that includes a file other than the style file is not validated.

- Good: `shop -> payment-provider: "card payment" { class: key }`
- Bad: `shop -> payment-provider: "card payment" { class: key` (unclosed map)

#### CR-STY-09 Copied style block equals the effective style
error · owner of the page (ADR 0007)

When the text between `# arc42:style begin` and `# arc42:style end` in a Markdown D2 fence or an adopted D2 file ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2), Adopted D2 files) differs from the unit's effective style (STY, above), or a Markdown D2 fence or an adopted D2 file uses a class of the effective style that it does not define in its own `classes` outside the block and has no style block, or an AsciiDoc D2 block uses a class of the style file that it does not define itself and does not include the style file, or an adopted D2 file is referenced by units whose effective styles differ, or a `# arc42:style begin` in a Markdown D2 fence or an adopted D2 file has no `# arc42:style end` after it, `arc42-check` shall report CR-STY-09 as error. It decides nothing while the effective style is not decided, except for a missing end marker. A missing end marker's finding sits at its `# arc42:style begin` line. A file or fence whose style block has no end marker gets only that finding. Any other finding on an adopted D2 file sits at its first line, or at the block's line that differs, once per file, owned by the owner of the first page that references it, units in report order, pages in chapter-map order.

- Good: the block equals `diagram-style.d2` line for line; or an adopted `partials/quality-tree.d2` carries the block of `diagram-style.d2`; or an adopted file defines every class it uses; or, in a Markdown unit with no style file, a fence carries the default style's block.
- Bad: the block still has `stroke-width: 2` after the style file changed it to `3`; or an adopted `partials/quality-tree.d2` uses `class: boundary` from the style file, defines no `boundary` itself and has no style block; or a fence's `# arc42:style begin` has no `# arc42:style end` after it.
- Bad (the record disagrees with the diagrams, ADR 0029): under Antora with `diagram_style: diagram-style.d2`, a block includes `partial$d2-style.d2` instead and uses `class: subject` → "Includes d2-style.d2, not the style file diagram-style.d2 that arc42.yml records." When the block includes another `.d2` partial, the message names it and the recorded one (case `bad-includes-other-partial`). In a plain unit the message ends at the style file's name (`… not the style file diagram-style.d2.`); in a Subsystem documentation it ends `… that the System documentation's arc42.yml records.`

#### CR-STY-10 No interactive or unsupported D2 features
error · owner of the page (ADR 0031)

When a diagram uses any of the following, `arc42-check` shall report CR-STY-10 as error ([conventions-and-diagrams.md](conventions-and-diagrams.md#5-writing-d2)):

- `tooltip`, `layers`, `scenarios`, `steps` or an animation setting;
- `layout: cycle`, or a connection that starts or ends at another connection;
- more than two `annotation`s, those on the messages of a sequence diagram included, reported once at the third;
- an `annotation` on the board itself (a caption), in a class or through a glob;
- an `annotation.shape` other than `circle`, `box`, `cross`, `arrow` or `trace`;
- an `annotation` without `annotation.shape` on a shape that holds other shapes, because D2 then draws a `brace`. In a sequence diagram that is only a message group that holds another group. A shape that holds only ports gets an allowed mark.

- Good: `payment-provider -> payment: "reports result" { annotation: "up to 10 min late" }`, in any view, when the page's text states the delay
- Bad: `shop: "Shop" { class: subject; tooltip: "the web shop" }`; or `annotation.shape: lasso`; or `shop: "Shop" { class: boundary; annotation: "one deployment unit"; ordering: "Ordering" { class: block } }`, which names no mark; or a third annotation.

#### CR-STY-11 No theme or config other than `layout-engine`
error · owner of the page

When a diagram sets any `vars.d2-config` key other than `layout-engine` outside the style, or sets a theme, `arc42-check` shall report CR-STY-11 as error.

- Good: `vars: { d2-config: { layout-engine: elk } }` after the style.
- Bad: `vars: { d2-config: { theme: 4 } }`

#### CR-STY-12 Diagram ids unique in a unit
error · owner of the page

When two diagrams of one unit carry the same diagram id (AsciiDoc `[d2,<id>]`, Markdown bridge marker `id=`), `arc42-check` shall report CR-STY-12 as error.

- Good: `[d2,context-shop]` and `[d2,deployment-shop]`.
- Bad: `[d2,context-shop]` in chapters 3 and 5.

#### CR-STY-13 Every diagram link has a text link
warning · owner of the page

When a diagram element has a `link` and no text link to the same target appears next to the diagram, `arc42-check` shall report CR-STY-13 as warning. "Next to the diagram" is the diagram's section; only prose links there, outside every diagram, count (Markdown `[…](…)`, AsciiDoc `xref:`, `link:` and URL macros).

- Good: `payment: "Payment" { class: block; link: "…/payment/…" }` and below the diagram "Drill down: [Payment](…/payment/…)".
- Bad: the same element with no text link.

#### CR-STY-14 One label per key in a unit
warning · owner of the page

When the same key carries different labels in two diagrams of one unit, `arc42-check` shall report CR-STY-14 as warning, naming both labels. A port is compared like a shape, by its key with `if-`. Keys are compared across diagrams only, by the element's own key: inside one diagram D2 scopes keys by container, so the same key under two containers (the quality tree's `subsystem-<name>` nodes under several goals) is no finding.

- Good: `payment: "Payment"` in chapters 3 and 5.
- Bad: `payment: "Payment"` in chapter 3 and `payment: "Payments service"` in chapter 5.

#### CR-STY-15 D2 validation unavailable
info · none (report only)

When the embedded D2.js cannot load, `arc42-check` shall report CR-STY-15 once per run as info, on the first unit checked that has a D2 diagram, and skip CR-STY-08 and every rule that reads diagrams through D2.js (section 2). A run with no D2 diagram reports nothing.

- Good: D2.js loads.
- Bad: D2.js fails to load → "D2 validation unavailable: D2.js could not load".


#### CR-STY-16 Antora unit records no diagram style
warning · `arc42-setup` (ADR 0029) · applies only under Antora, to a System or Single-repo documentation

When the Setup record of a System or Single-repo documentation under Antora has no `diagram_style`, `arc42-check` shall report CR-STY-16 once for the unit as warning, whatever its diagrams include, D2 diagrams or none. The finding sits at `arc42.yml:1`. Its message tells the user to run `arc42-setup`. When the unit's D2 diagrams include exactly one `.d2` partial, the message suggests that partial; otherwise it suggests none. It reports the state STY (above) calls not decided; it does not make it. A Subsystem documentation is not checked: it reads its system's record, and the system's own finding reports the gap; a `diagram_style` in its own record is CR-STY-34. An Antora candidate (section 2, No Setup record) gets only CR-SET-01, and its style is not decided all the same, so `tree` and `d2` stop on it too.

- Good: `diagram_style: diagram-style.d2` is recorded, and `modules/ROOT/partials/diagram-style.d2` exists (case `good-recorded`).
- Good: a Subsystem documentation's record has no `diagram_style`, and its System documentation records one (case `good-subsystem`).
- Good: an Antora candidate with no `arc42.yml` → only CR-SET-01 (case `good-antora-candidate`).
- Bad: every diagram includes `partial$d2-style.d2`, and no `diagram_style` → "No diagram style recorded; the diagrams include d2-style.d2: run arc42-setup to record it as diagram_style." (case `bad-no-record-one-partial`).
- Bad: diagrams include `partial$d2-style.d2` and `partial$shared-nodes.d2`, and no `diagram_style` → "No diagram style recorded: run arc42-setup to record diagram_style." (case `bad-no-record-several-partials`).
- Bad: no D2 diagram, and no `diagram_style` → the same finding (case `bad-no-record-no-diagrams`). So does a unit whose only D2 diagram is a quality tree that includes nothing (case `bad-no-record-tree-includes-nothing`). Before ADR 0029, writing that tree changed the decision; now `tree` stops until the style is recorded.

#### CR-STY-17 No inline style
error · owner of the page

When a shape, an edge (its arrowheads' `shape` and `style` included) or the root board of a diagram sets any `style.*` key, `shape` or `icon` outside the style file, `arc42-check` shall report CR-STY-17 as error: its look then has no legend entry. These are allowed: `shape: port`; `shape: page` on a note inside a sequence diagram; `shape: edge-group` on a group of messages inside a sequence diagram, in either spelling of the board; and an annotation's own `shape` (CR-STY-10). `layout: sequence`, `layout: hierarchical` and `layout: grid` are no style. The deprecated `shape: sequence-diagram` on a board is CR-STY-05's finding, not this rule's.

- Good: `payment-provider: "Payment provider" { class: external }`
- Bad: `payment-provider: "Payment provider" { class: external; style.fill: red }`

#### CR-STY-18 Every edge labelled, except at the ports of a boundary
warning · owner of the page

When an edge of a diagram has no label, or an edge between a port of a `boundary` shape and a shape inside it has one, `arc42-check` shall report CR-STY-18 as warning. At a boundary's port the label would cover the port's name, and the context diagram already says what crosses the interface.

- Good: `ordering -> payment: "requests payment (REST)"`
- Good: `payment -> if-card-payment: { class: key }` inside the level-1 boundary.
- Bad: `ordering -> payment`; or `payment -> if-card-payment: "requests card payment"` at level 1.

#### CR-STY-19 No undirected or two-way edge
warning · owner of the page

When an edge of a diagram is undirected (`--`) or two-way (`<->`), `arc42-check` shall report CR-STY-19 as warning: the legend's `flow` entry gives every arrow one direction.

- Good: `ordering -> payment: "requests payment"` and `payment -> ordering: "confirms payment"`
- Bad: `ordering <-> payment: "payment"`

#### CR-STY-20 No duplicate edge
warning · owner of the page

When one board holds two edges with the same source, target and label, `arc42-check` shall report CR-STY-20 as warning, at the second: D2 draws both. An end at a port is compared as that port, not as the shape it sits on.

- Good: `ordering -> payment: "requests payment"` once.
- Good: `if-storefront -> ordering` and `if-admin-console -> ordering` at level 1, both without a label.
- Bad: the same line twice on one board.

#### CR-STY-21 Every shape has a class and a label
warning · owner of the page

When a shape of a diagram that uses at least one class has no class, or has no label of its own (the rendered label equals the key), `arc42-check` shall report CR-STY-21 as warning. Inside a sequence diagram only the actors are held to it: spans, notes and edge groups need no class, and the sequence board itself is no element. A port needs no class, but it needs a label. Whether a diagram uses a class is read from its own source, the expanded style left out. A diagram that uses no class at all is CR-STY-07.

- Good: `payment: "Payment\ntakes card payments" { class: block }`
- Bad: `payment { class: block }`; or `payment: "Payment"` with no class in a diagram that uses classes.

#### CR-STY-22 No layout hack
warning · owner of the page

When a diagram positions or sizes a shape by hand (`top`, `left`, `width`, `height`, or `near` naming another shape), or uses a keyword that only TALA reads while its `layout-engine` is `elk` or `dagre`, `arc42-check` shall report CR-STY-22 as warning. The package holds the list of TALA-only keywords for the target D2 version. `d2 validate` reports neither.

- Good: `vars: { d2-config: { layout-engine: elk } }` and no positions.
- Bad: `payment: "Payment" { class: block; top: 120; left: 300 }`

#### CR-STY-23 At most one `key` edge per board
warning · owner of the page

When one board holds more than one edge with class `key`, `arc42-check` shall report CR-STY-23 as warning, once per board, at its second `key` edge: the legend defines `key` as the one connection the diagram is about.

- Good: one `key` edge, the others `flow`.
- Bad: three edges with `class: key`.

#### CR-STY-24 One class per key across views
warning · owner of the page

When one key carries different classes in diagrams of two View chapters (3, 5, 6, 7) of a unit, `arc42-check` shall report CR-STY-24 as warning, naming both classes and chapters. A key is a shape's own key, wherever it is nested, as for CR-STY-14. Each key's class set is compared with its first appearance in another View chapter, in chapter order. The classes `subject` and `boundary` are not compared: which element a diagram is about changes with its scope.

- Good: `payment-provider` is `external` in chapters 3, 5 and 6.
- Bad: `payment-provider` is `external` in chapter 3 and `block` in chapter 5.

#### CR-STY-25 Generic edge label
info · owner of the page · heuristic · English units only (CR-BP-10)

When an edge's whole label, without the parenthesised technology that ends it, is an entry of the package's generic-label list ("uses", "calls", "talks to", "data"), compared without case, `arc42-check` shall report CR-STY-25 as info.

- Good: `ordering -> payment: "requests card payment (REST)"`
- Bad: `ordering -> payment: "uses"`

#### CR-STY-26 Orphan shape
info · owner of the page · heuristic

When a shape of a chapter 3 or chapter 5 diagram (the diagram's chapter as in section 2) has no edge, at one of its ports either, and contains no shape (a container is never an orphan), `arc42-check` shall report CR-STY-26 as info: often an edge was forgotten.

- Good: every block of the level-1 diagram has at least one edge.
- Bad: `audit: "Audit log" { class: block }` with no edge.

#### CR-STY-27 Too many elements on one board
info · owner of the page · heuristic

When one board holds more than 25 shapes, or more than 40 shapes and edges together, `arc42-check` shall report CR-STY-27 as info, with both counts, at the diagram's first line. Shapes count containers, sequence spans and notes, but not ports. The remedy is a deeper diagram reached by `link`, never smaller labels.

- Good: a level-1 diagram with 9 shapes and 14 edges.
- Bad: a level-1 diagram with 31 shapes.

#### CR-STY-28 Value role agrees with its value
error · owner of the page · AsciiDoc only

When a chip role `[.arc42-<field>.<field>-<value>]#…#` names a `<value>` that differs from the normalised word it wraps, or a `<field>` other than the field it sits in, `arc42-check` shall report CR-STY-28 as error: the page would show the wrong chip. Values are compared without case after the field normaliser ([tool-package.md](tool-package.md#package)). Chip fields are listed in [documentation-structure.md](documentation-structure.md#13-presentation). The field a chip sits in is named, in class form, by the English text of its chip-field Label when the written field name is one (so `Zustand::` in a German unit is `state`), and otherwise by the written name in lower case. A chip without a `<field>-<value>` role, or whose value role belongs to another field, is not decided for its value. One finding per disagreement, at the field's line.

- Good: `Status:: [.arc42-status.status-rejected]#rejected#: a second hub adds a fault path`
- Bad: `Status:: [.arc42-status.status-accepted]#rejected#`; or `Priority:: [.arc42-status.status-high]#high#`

#### CR-STY-29 No presentation markup in Markdown
warning · owner of the page

When a Markdown page holds a `<span>` with a `class` attribute, an attribute list (`{: .x}`, `{.x}`), or an `arc42-` class anywhere, `arc42-check` shall report CR-STY-29 as warning, once per line: the forges show it as literal text or strip it, and a `styled` site derives the classes itself.

An attribute list counts only when it holds a class (`.x`, `class=`); `{#id}` alone is an anchor, not presentation markup.

- Good: `| Status | accepted |`
- Bad: `| Status | <span class="arc42-status status-accepted">accepted</span> |`

#### CR-STY-30 Unknown `arc42-*` class
info · owner of the page · AsciiDoc only

When an AsciiDoc role (in a `[.x]` shorthand or a `role=` attribute) starts with `arc42-` and is none of `arc42-entry`, `arc42-<kind>` for an Entry kind, `arc42-fields`, `arc42-fieldline`, `arc42-table`, `arc42-<kind>` for a table kind, `arc42-tag` or `arc42-<field>` for a chip field ([documentation-structure.md](documentation-structure.md#13-presentation)), `arc42-check` shall report CR-STY-30 as info, once per role and line: the stylesheet has no style for it.

- Good: `[#risk-01.arc42-entry.arc42-risk]`, `[horizontal#con-01.arc42-entry.arc42-constraint.arc42-fields]`, `[.arc42-table.arc42-stakeholder,cols="1,2,3,3,1",options="header"]`, ``[.arc42-tag]#`#safe`#``
- Bad: `[#risk-01.arc42-entry.arc42-hazard]`, `[.arc42-tabel.arc42-stakeholder]`

#### CR-STY-31 `styled` but the stylesheet is not referenced
info · `arc42-setup` · applies only with `site.presentation: styled` and a readable build file; not run for a Subsystem documentation under Antora

When a unit's `site.presentation` is `styled`, and its build file is readable and references no `arc42-entries.css`, `arc42-check` shall report CR-STY-31 as info at the `site.presentation` line. Readable build files are the Antora playbook named by `site.playbook` (its `ui.supplemental_files`) and the nearest `mkdocs.yml` from the unit folder up to the repository root, the top folder git names (its `extra_css` only). A `supplemental_files` entry that names a folder counts when `arc42-entries.css` lies below it. YAML tags the check does not know (MkDocs' `!!python/name:`, `!ENV`) are read as plain values; a build file that does not parse is unreadable. Other generators are not decided.

The rule is not run for a Subsystem documentation under Antora, whatever its playbook holds. The system's playbook publishes every unit and carries the stylesheet ([conventions-and-diagrams.md](conventions-and-diagrams.md#9-entry-stylesheet), Subsystems), so the rule checks it on the System documentation; a subsystem's own `site.playbook` may be a preview playbook, which lists no stylesheet by design.

- Good: `mkdocs.yml` lists `extra_css: [docs/arc42/arc42-entries.css]`.
- Good: a Subsystem documentation under Antora with `site.presentation: styled`, whose preview playbook lists no `arc42-entries.css` (case `good-antora-subsystem`).
- Bad: `site.presentation: styled` and `mkdocs.yml` without `arc42-entries.css`, also in a plain Subsystem documentation that builds its own site (case `bad-plain-subsystem`).

#### CR-STY-32 Subsystem stylesheet copy matches
error · `arc42-setup` (ADR 0025) · applies only to a Subsystem documentation that holds its own copy

When a Subsystem documentation holds `arc42-entries.css` or `arc42-entries.js` where its style file sits ([conventions-and-diagrams.md](conventions-and-diagrams.md#9-entry-stylesheet)), and the file differs from its System documentation's, or the System documentation holds no file of that name, `arc42-check` shall report CR-STY-32 as error, at the first line that differs (line 1 for a file the system lacks). Files are compared LF-normalised. Under Antora the files sit in the component's `modules/ROOT/partials`. The rule is not decided while the System documentation is out of reach (CR-LNK-08).

- Good: the subsystem's `arc42-entries.css` equals the system's.
- Bad: the subsystem's copy changed the `status-accepted` colour.

#### CR-STY-33 AsciiDoc unit has no style file
warning · `arc42-setup` (ADR 0029) · applies only to a unit with `format: asciidoc`

An AsciiDoc diagram takes its style only through `include::`, so an AsciiDoc unit without a style file publishes its diagrams unstyled ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file), Every AsciiDoc unit has a style file). When the style file of an AsciiDoc unit (STY, above) does not exist, `arc42-check` shall report CR-STY-33 once for the unit as warning, naming the missing file.
- **Plain setup:** the missing file is `diagram-style.d2` at its location, a Subsystem documentation's copy included. The finding sits at `arc42.yml:1`. A unit on detected values (CR-SET-01) is checked as a plain unit; its finding sits at its chapter 1 heading, as other unit-wide findings do (section 3).
- **Antora:** the missing file is `modules/ROOT/partials/<name>` of the unit's component, `<name>` being `diagram_style`. The finding sits at the `diagram_style` line. A recorded `none`, which earlier versions wrote for "no style file yet", names no partial and is reported with a message of its own that names the Revise step.

Its message tells the user to run `arc42-setup`, which writes the file (in a plain subsystem, the copy of its system's) and, under Antora, records it. It reports the state STY (above) calls not decided; it does not make it. Some units are not checked:
- an Antora unit with no `diagram_style`, which CR-STY-16 reports;
- an Antora Subsystem documentation, whose style file is its system's: CR-STY-03 resolves its include, and the system's own finding reports a missing partial (case `good-antora-subsystem`);
- an Antora candidate, which gets only CR-SET-01.

- Good: plain AsciiDoc, `docs/arc42/diagram-style.d2` beside the 1.4 page (case `good-plain`); or Antora, `diagram_style: diagram-style.d2` and `modules/ROOT/partials/diagram-style.d2` (case `good-antora`).
- Good: a Markdown unit with no `diagram-style.d2`: its fences paste the default style (case `good-markdown-no-style-file`).
- Bad: plain AsciiDoc with no `diagram-style.d2` → "No style file: docs/arc42/diagram-style.d2 does not exist; run arc42-setup to write it." (case `bad-plain`). So does a plain AsciiDoc Subsystem documentation without its copy (case `bad-plain-subsystem-no-copy`), and a detected plain AsciiDoc unit with no `arc42.yml`, at its chapter 1 heading beside CR-SET-01 (case `bad-detected-unit`).
- Bad: `diagram_style: d2-style.d2` and no such partial → "No style file: no partial d2-style.d2 in this component; run arc42-setup." (case `bad-antora-missing-partial`).
- Bad: `diagram_style: none` → "diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial." (case `bad-antora-none`).

#### CR-STY-34 Subsystem records a diagram style it ignores
info · `arc42-setup` (ADR 0029) · applies only under Antora, to a Subsystem documentation

When the Setup record of a Subsystem documentation under Antora holds `diagram_style`, `arc42-check` shall report CR-STY-34 as info at that line: the value is ignored, because a subsystem's style file is its system's (STY, above). Records written before ADR 0029 may hold it. The schema still accepts it, so the record stays valid; `arc42-setup` Revise removes the line.

- Good: a subsystem record with no `diagram_style` (case `good`).
- Bad: `mode: subsystem` with `diagram_style: d2-style.d2` → "diagram_style is ignored in a Subsystem documentation: its style file is the system's. Run arc42-setup Revise to remove it." (case `bad`).

### GLO: glossary

Owned by `arc42-glossary` ([skill-arc42-glossary.md](skill-arc42-glossary.md)). Both rules read chapter 12 term tables as CR-LNK-06 does and compare words as it compares terms.

#### CR-GLO-01 One row per term
error · `arc42-glossary` · skipped while chapter 12 is Not yet written

When a term is defined in more than one row of a unit's chapter 12, `arc42-check` shall report CR-GLO-01 as error, once per repeated row.

- Good: one row `Pod`.
- Bad: rows `Pod` and `pod`.

#### CR-GLO-02 An avoided word is not a term
error · `arc42-glossary` · skipped while chapter 12 is Not yet written

When a word listed in an Avoid cell of a unit's chapter 12 is also a term of that chapter, or is listed in the Avoid cells of two different terms, `arc42-check` shall report CR-GLO-02 as error. A word avoided for two terms is reported once, at the later row. A word listed twice in one Avoid cell is not reported. Words and terms are compared without case, except that a casing variant of the row's own term (`ISOBus` in the Avoid cell of `ISOBUS`) is not "also a term".

- Good: `Pod` avoids `module`; no term `Module`.
- Good: `ISOBUS` avoids `ISOBus`.
- Bad: `Pod` avoids `module`, and a row `Module` exists.

#### CR-GLO-03 Terms in alphabetical order
warning · `arc42-glossary` · skipped while chapter 12 is Not yet written

When the rows of a chapter 12 term table are not in alphabetical order of their terms (arc42 Tip 12-2), `arc42-check` shall report CR-GLO-03 as warning, once per table, at the first row whose term sorts before the term of the row above it. Terms are compared without case and without markup. The fix is `arc42-glossary` Sharpen, whose first write sorts the rows and changes no wording.

- Good: `Booking`, `Court`, `Schedule`, `Slot`.
- Bad: `Court`, `Slot`, `Booking`, `Schedule` (reported at `Booking`, which sorts before `Slot` above it).

### CHK: the check itself

#### CR-CHK-01 Suppressed findings
info · none (report only)

When a warning or info finding lies in the scope of an `arc42:ignore` comment for its rule that has a reason, `arc42-check` shall leave it out of its severity group and report CR-CHK-01 as info, counting suppressed findings and listing each with its reason.

- Good: no `arc42:ignore` comment.
- Bad: one comment for CR-STY-04 → "1 suppressed: CR-STY-04 at 08-concepts.md#concept-logging — "simply" is part of a quoted error message".

#### CR-CHK-02 Ignore comment without effect
info · none (report only)

When an `arc42:ignore` comment names an error rule, gives no reason, or matches no finding in its scope, `arc42-check` shall report CR-CHK-02 as info, saying which of the three applies.

- Good: every `arc42:ignore` comment suppresses a finding.
- Bad: `<!-- arc42:ignore CR-STY-04 -->` with no reason; or `<!-- arc42:ignore CR-QS-03 … -->` (an error rule).
