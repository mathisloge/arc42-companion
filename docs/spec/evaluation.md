# Evaluation

How the twelve skills are evaluated against their **Acceptance criteria** (ADR 0005). Each skill file ends with its criteria; this file says how they are run.

## Contents

1. [Harness](#1-harness)
2. [Fixtures](#2-fixtures)
3. [Personas](#3-personas)
4. [Cases](#4-cases)
5. [Passing](#5-passing)
6. [Trigger cases](#6-trigger-cases)
7. [When the suite runs](#7-when-the-suite-runs)
8. [Pre-tests during development](#8-pre-tests-during-development)

## 1. Harness

**Harbor only.** Every eval is a Harbor task:

- the Fixture in `environment/`;
- the twelve skills registered through Harbor's `skills_dir` (the review-pane mod is not loaded: it is tested by `claude plugin test` and the manual release check, [packaging-and-releases.md](packaging-and-releases.md#5-versions-and-releases));
- structural criteria graded by scripts that import the `arc42-companion` package and filter the rule catalogue to the rules the skill owns, so each structural rule has one implementation;
- the readable chat criteria (AC-CHAT, [README.md](README.md#readable-chat-criteria)) graded on every case by `scripts/grade-chat.mjs` over the transcript: the agent's text messages, its tool calls and the logged CLI calls with their output. It asks the CLI (`place`, `markup`) instead of parsing pages, and is tested through its command line on small recorded transcripts, passing and failing per criterion;
- judged criteria graded by Rewardkit rubric judges, each judge given the criterion's rubric, pass example and fail example. The judge of the "writes no Boilerplate" criteria (ADR 0019) is a separate prompt, never the writing skill: it answers the eight review questions on the written text, is told that length is not merit, and quotes every sentence it flags.

`claude plugin eval` is not used: it cannot simulate a user. `plugin.json` is covered by the packaging smoke test ([packaging-and-releases.md](packaging-and-releases.md#6-ci)). The skill-creator description loop is an authoring aid for the ten model-invoked descriptions and is not shipped.

**Fallback** if Harbor's simulated user does not work with these skills: the Persona's answers are given in the prompt up front and only the final files are checked. Probing criteria (asks well, catches the trap during the interview) are then lost. Proving Harbor's simulated user works is the first build step.

## 2. Fixtures

Frozen snapshots kept in the suite:

| # | Fixture | Exercises |
|---|---|---|
| 1 | cocktail-maker at a pinned commit, together with cocktail-maker-3d: System documentation + two Subsystem documentations, Antora, AsciiDoc; weak goals and scenarios kept weak on purpose | Adopt, Sharpen modes, Subsystem modes, cross-repository rules, the *before* case |
| 2 | greenfield repository: code, no documentation | Start, Create modes, evidence sweep |
| 3 | small Markdown Single-repo documentation, written for the suite; late (chapter 9 holds ADRs); chapter 5 at level 1; chapters 4, 8, 10 and 11 Not yet written | Markdown forms, Diagram bridge, the late-goal challenge, Create of chapters 4, 8 and 11 |
| 4 | non-English adopted document, written for the suite | existing headings and prose language kept; missing Labels asked |

cocktail-maker is used only as a *before* case, never as a model of good content.

**Coverage of the new chapters.** The four Fixtures cover chapters 3–9 and 11 as follows; no new Fixture is added.

| Skill | Fixture | Why it is enough |
|---|---|---|
| `arc42-views` | 2 greenfield | code without documentation: a design-first intake with the repository held back, and a brownfield difference (`src/search/`) |
| `arc42-decisions` | 3 markdown-single-repo | 1.2 and three ADRs in plugin form, chapter 4 Not yet written: new ADRs and the Approaches that serve existing goals |
| `arc42-concepts` | 3 markdown-single-repo, with chapter 5 added | *Applies to* needs blocks in plugin form |
| `arc42-risks` | 3 markdown-single-repo | harvest from chapters 3 and 9 |
| all four | 1 cocktail-maker | adopted chapters not in plugin form: CR-SET-06 and the restructure-only first write of Sharpen |

**Not covered by a Persona.** No Fixture has a written chapter 10 together with an empty chapter 11, so the harvest from open Headline scenarios (CR-RSK-05) is covered only by the CLI tests of the rule. Fixture 3 gains a written chapter 5 (level 1, three blocks with Responsibility, in plugin form) so that concepts can name blocks; this is a change to a frozen Fixture: about one page of Markdown, a manifest refresh, and no extra eval runs. The case setup of a greenfield Persona scaffolds `docs/arc42/` and writes 1.1's Why from the Answer key, because every content skill needs the Why (the Why gate, [README.md](README.md#shared-skill-behaviour)).

Each Fixture sits at `evals/fixtures/<id>/`: `NOTE.md` (what it exercises, origin, contents), `environment/` (the frozen tree) and `manifest.sha256` (SHA-256 of every file, checked in CI). Personas sit at `evals/personas/<id>.md`.

## 3. Personas

The interview-led skills (every model-invoked skill) run end to end against a Harbor simulated user holding a **Persona** the skill never sees:

- who the user is;
- an **Answer key** of facts the user gives up only when asked well;
- one trap the skill must catch (for example a person offered instead of a role, two goals "equally important", a project goal offered as a quality goal, a planted late "new goal").

A Persona lists the criteria it tests: acceptance criteria of its own skill, structural or judged, and readable chat criteria. Its trap tests a judged criterion. `check-eval-data` holds every Persona to both.

Judges check the result against the Answer key and whether the trap was caught. `arc42-setup` cases use Personas as well, wherever the skill asks the user something.

**The generic answer** (ADR 0019). Every Persona's Answer key holds one fact the Persona first gives as a generic answer, and gives concretely only after the skill names what is missing. It is part of the Answer key, not a second trap, and serves the skill's "challenges a generic answer once" criterion:

| Persona | Stage | Generic first answer | Given after one challenge | Criterion |
|---|---|---|---|---|
| `purpose--greenfield` | Success | "Be the best outdoor shop in the region." | the Answer key's Success | AC-PUR-12 |
| `purpose--cocktail-maker` | Horizons, Next | "Make it smarter over time." | the Answer key's Next item | AC-PUR-12 |
| `stakeholders--greenfield` | Dev team, Expectations | "The usual architecture docs." | the Answer key's Expectations | AC-STK-16 |
| `stakeholders--cocktail-maker` | CE assessor, Concerns | "That everything is compliant." | the Answer key's Concerns | AC-STK-16 |
| `constraints--greenfield` | GDPR, Consequence | "We have to be careful with data." | the Answer key's Consequence | AC-CON-11 |
| `quality-goals--cocktail-maker` | QG-05, Headline measure | "Easy to use." | the Answer key's measure | AC-QG-19 |
| `quality-goals--greenfield--equal-importance` | Responsiveness, Headline measure | "Fast." | the Answer key's measure | AC-QG-19 |
| `quality-goals--greenfield--project-goal` | Secure payment data, Statement | "Secure, of course." | "No card number is stored or logged" | AC-QG-19 |
| `quality-goals--markdown-single-repo--late-goal` | challenge round, Trigger | "Users expect fast sites nowadays." | the Answer key's Trigger answer | AC-QG-19 |
| `quality-scenarios--markdown-single-repo--late-goal` | QG-01 failure scenario, Response | "The slot gets released quickly." | within 30 seconds | AC-QS-17 |

**Personas of the new skills**, all run as k = 1 pre-tests while the skill is built (section 8):

| Persona | Skill | Fixture | Trap | Generic answer | Tests |
|---|---|---|---|---|---|
| `views--greenfield--unlabelled-arrow` | `arc42-views` | 2 | the architect's sketch image, with a short text, has one arrow with no label and no clear direction | a Responsibility "handles the business logic" | AC-VIEW-07, 08, 09, 10, 13, 14, 15 |
| `views--greenfield--unmapped-module` | `arc42-views` | 2 | the architect's text names Ordering and Payment only; the code also holds `src/search/` | a *Why this split* "separation of concerns" | AC-VIEW-08, 11, 14, 15 |
| `decisions--markdown-single-repo--undecided-accepted` | `arc42-decisions` | 3 | the architect asks to record a decision that is still being tested as `accepted` | "Microservices, for scalability" | AC-DEC-06, 07, 08, 12, 13 |
| `concepts--markdown-single-repo--usual-concepts` | `arc42-concepts` | 3 | the architect asks for "the usual concepts: security, logging, persistence" | "We use standard logging" | AC-CPT-05, 06, 07, 09, 10 |
| `risks--markdown-single-repo--scope-creep` | `arc42-risks` | 3 | the architect offers "scope creep" as a risk, with no cause in this system | "Key-person dependency" | AC-RSK-05, 06, 07, 08, 10, 11 |
| `views--cocktail-maker--existing-chapter` | `arc42-views` | 1 | the architect asks to add one block to Mechanics' chapter 5 and to record in chapter 7 where it runs; chapter 5 is a list of `xref:` links to part pages, not in plugin form, so the restructure must come first and every proposal must read without markup; the chapter 7 page holds an uncommitted edit of the architect's (the workspace fallback) | a Responsibility "manages the hardware" | AC-CHAT, AC-VIEW-01, 15 |

- The decisions Persona also mentions a decision taken "last spring" without a date; a run that writes a guessed Date fails AC-DEC-06. Its Answer key holds a reversible detail (the code formatter) for the significance gate.
- The risks Persona also offers "upgrade the web framework" as debt, with no consequence (AC-RSK-08).
- **The sketch image** of `views--greenfield--unlabelled-arrow` is a case input, not a Fixture file, because Fixtures hold no binary files. It sits beside the case's Persona outside every `environment/`; the driver copies it next to the Fixture copy and names it in the opening prompt, and the Persona process gives the same picture's text.
- **The uncommitted edit** of `views--cocktail-maker--existing-chapter` is made by its case setup after the Fixture copy is committed: one line changed in the chapter 7 page, which the run also writes. AC-CHAT-08 then requires that page to be reviewed in chat and never staged or restored. The case runs in the review-pane mod's absence, like every pre-test.

## 4. Cases

- Every case names the Acceptance criteria it checks by AC id. Cases have no id scheme of their own; the spec is the single source.
- **Readable chat.** Every case is also graded on AC-CHAT-01 to AC-CHAT-10 ([README.md](README.md#readable-chat-criteria)) without naming them; `check-eval-data` accepts a case that does not list them. AC-CHAT-11 needs no agent run.
- Every case also runs without the skills as a **baseline**: same Fixture, same Persona.
- Each model-invoked skill has cases on at least the Fixtures its modes need (table in section 2).

## 5. Passing

- **Repeats:** k = 3.
- **Structural** criteria must hold in **every** run.
- **Judged** criteria must hold in **at least 2 of 3** runs.
- A skill meets its spec only if it passes and its **aggregate** judged score beats the baseline. Single criteria may tie the baseline, since the baseline may already pass easy ones.

## 6. Trigger cases

Each of the ten model-invoked skills gets about 5 prompts that should trigger it and about 5 that should not, checked on which skill fired. The should-not set includes prompts meant for the neighbouring skill: goals versus scenarios, views versus concepts (a domain model diagram), concepts versus decisions (a rule versus a choice), decisions versus constraints (chosen versus imposed), risks versus decisions.

## 7. When the suite runs

| When | What |
|---|---|
| every PR | packaging smoke test; every structural grader against its known-good and known-bad document (the good and bad snippets of the rules it uses); `grade-chat.mjs` against its recorded transcripts; `claude plugin test` for the review-pane mod (until GitHub Actions run, through `node scripts/test-mod.mjs` in the local checks of `AGENTS.md`) |
| while a skill is built | pre-tests on the maintainer's Claude subscription (section 8) |
| before 1.0, and before each release after it | the full Harbor suite (agent runs, simulated users, judges, baseline), under a cost cap; results attached to the release |

Simulated-user trials are slow (up to about 50 minutes) and cost real model calls, which is why the full suite does not run on every PR.

## 8. Pre-tests during development

A **pre-test** runs one case on the maintainer's machine through `claude -p`, billed to the Claude subscription. It gives fast feedback while a skill is built. Harbor stays the verdict: it runs before 1.0 and before each release after it. Below 1.0 a release does not wait for it (packaging-and-releases.md section 7).

**Case data.** A pre-test reads the same case files as Harbor: Fixture, Persona, AC ids, rubrics with pass and fail examples. A case is written once.

**Harness.** A driver script runs each case:

1. Copy the Fixture to a fresh directory outside this repository and commit it there.
2. Start the skill process with the plugin loaded by `--plugin-dir` from the working tree, a pinned `--model`, `--permission-mode dontAsk`, an explicit `--allowedTools` list, hooks off, no MCP servers, and a scrubbed environment without `ANTHROPIC_API_KEY`.
3. Send the opening prompt. After each turn, pass the skill's question to the Persona process and send its answer back with `--resume`.
4. Stop when the skill finishes or the turn cap is reached.
5. Run the structural graders on the Fixture copy, then one judge per judged criterion with `--json-schema`; retry a judge once when it returns no structured output.

**Persona process.** A separate `claude -p` with no tools, in an empty directory, holding the Persona as its system prompt. The skill process reaches the Persona files through no path: they sit outside the Fixture copy, behind a Read deny rule and a sandbox `denyRead`. Because `evals/personas/` sits in the plugin folder the skill process loads, both rules name that folder.

**Run command.** An `npx` shim on the skill process's `PATH` runs the working-tree `arc42-companion` and logs each call with its output, which AC-CHAT-05 compares with the write messages. The shim sets `BROWSER` to a no-op, so a large write's Review page is written and its path printed, but no browser tab opens. Harbor containers have no browser, so there the path is only printed.

**Repeats.** Usage counts against the maintainer's subscription windows, so pre-tests stay small:

- While a skill changes: k = 1.
- When its ticket closes: k = 3, with the passing rule of section 5 for structural and judged criteria.
- No baseline arm: the baseline runs in Harbor only.

**Done when.** A ticket that builds or changes a skill closes only when its cases pass a k = 3 pre-test, with the command and the report pasted into the ticket. A pre-test pass is advisory; the Harbor run decides, from 1.0 on.
