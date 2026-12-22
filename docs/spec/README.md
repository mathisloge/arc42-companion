# arc42-companion v1 reference spec

The reference spec for v1 of the `arc42-companion` Claude Code plugin. Its first readers are the agents that implement it. Terms are in [`GLOSSARY.md`](../../GLOSSARY.md), decisions with their reasons in [`docs/adr/`](../adr/), the product vision in [`MISSION.md`](../../MISSION.md).

## Contents

1. [Files](#files)
2. [Build guardrails](#build-guardrails)
3. [Plugin layout](#plugin-layout)
4. [Skill inventory](#skill-inventory)
5. [Shared skill behaviour](#shared-skill-behaviour)
6. [Hand-off chain](#hand-off-chain)
7. [Readable chat criteria](#readable-chat-criteria)
8. [Test seams](#test-seams)
9. [Extension points](#extension-points)
10. [Known limitations](#known-limitations)

## Files

Read a file when the task names its subject. Tickets link each file directly.

| File | Read when |
|---|---|
| [README.md](README.md) | always first: guardrails, inventory, shared behaviour, readable chat criteria, seams, extension points |
| [documentation-structure.md](documentation-structure.md) | anything about units, modes, the Setup record, detection, chapters, anchors, ids, links, Shared elements, scaffolding, *Not yet written*, *Not applicable*, Open points, Labels, the forms of chapters 3–9, 11 and 12, or presentation |
| [conventions-and-diagrams.md](conventions-and-diagrams.md) | anything about 1.4, the Writing guide, the Diagram guide, D2, the Diagram bridge, `d2-practice.md`, `sketch-intake.md` or the entry stylesheet |
| [skill-arc42-setup.md](skill-arc42-setup.md) | building `arc42-setup` |
| [skill-arc42-purpose.md](skill-arc42-purpose.md) | building `arc42-purpose`, or the 1.1 form |
| [skill-arc42-stakeholders.md](skill-arc42-stakeholders.md) | building `arc42-stakeholders`, or the 1.3 form |
| [skill-arc42-constraints.md](skill-arc42-constraints.md) | building `arc42-constraints`, or the chapter 2 form |
| [skill-arc42-quality-goals.md](skill-arc42-quality-goals.md) | building `arc42-quality-goals`, the 1.2 form, or the late-goal challenge |
| [skill-arc42-quality-scenarios.md](skill-arc42-quality-scenarios.md) | building `arc42-quality-scenarios`, the chapter 10 or scenario form, or the quality tree |
| [skill-arc42-views.md](skill-arc42-views.md) | building `arc42-views`, the Structure round, or Shared element renames |
| [skill-arc42-decisions.md](skill-arc42-decisions.md) | building `arc42-decisions`, ADR refinement, or chapter 4 Approaches |
| [skill-arc42-concepts.md](skill-arc42-concepts.md) | building `arc42-concepts` |
| [skill-arc42-risks.md](skill-arc42-risks.md) | building `arc42-risks`, or the harvest round |
| [skill-arc42-check.md](skill-arc42-check.md) | building `arc42-check` |
| [skill-arc42-glossary.md](skill-arc42-glossary.md) | building `arc42-glossary`, or the chapter 12 term form |
| [check-rules.md](check-rules.md) | implementing or testing any Check rule, or the `check` report |
| [tool-package.md](tool-package.md) | the `arc42-companion` CLI, the run command, pins |
| [packaging-and-releases.md](packaging-and-releases.md) | repository layout, manifests, the build step, licences, versions, CI |
| [evaluation.md](evaluation.md) | Harbor tasks, Fixtures, Personas, graders |

## Build guardrails

1. `docs/spec/` is read-only for implementers. A change to the spec is its own PR, reviewed by the maintainer.
2. Every ticket cites the CR and AC ids it implements. Before `implement-spec`, a coverage check confirms every id is cited by at least one ticket.
3. A ticket is done only when its checks run green, with the command and its output pasted into the ticket.
4. When `to-spec` runs, no `[NEEDS CLARIFICATION]` marker and no synonym for a glossary term is left.

Paths that are part of the product contract (skill folders, `plugin.json`, `arc42.yml`, `shared/arc42-cc-by-sa/<lang>/`, CLI subcommands, document anchors) are stated exactly. Internal paths (source modules, tests) are the build's choice. The spec cites ADRs by number; a one-clause *why* appears only where an implementer might otherwise "fix" the behaviour.

## Plugin layout

A Claude Code plugin of twelve skills and one optional review-pane mod (ADR 0026), plus one TypeScript package on Node (ADR 0015) for every deterministic step. Skill text is in the portable Agent Skills (`SKILL.md`) format. Exact layout: [packaging-and-releases.md](packaging-and-releases.md#1-repository-layout).

## Skill inventory

Twelve skills, ten of them model-invoked (ADR 0021). Every chapter has one owning skill; the owner of a Finding follows the section it sits in ([check-rules.md](check-rules.md#1-what-the-check-is)).

| Skill | Invocation | Job | Writes |
|---|---|---|---|
| `arc42-setup` | user | start or adopt a unit, record its setup, scaffold chapters, offer conventions and presentation, attach a subsystem, scaffold a System documentation shell, move a unit | `arc42.yml`, scaffold, 1.4, style file, entry stylesheet, playbooks |
| `arc42-purpose` | model | find, write and sharpen the system's purpose: why, success, functions, horizons, non-goals, requirement sources | 1.1 |
| `arc42-stakeholders` | model | discover, write and update stakeholders | 1.3 |
| `arc42-constraints` | model | find, write and sharpen the architecture constraints | chapter 2 |
| `arc42-glossary` | model | find, define and sharpen the domain terms and the words to avoid for each | chapter 12, except its Q42 tags table |
| `arc42-quality-goals` | model | find, rank and sharpen the 3–5 quality goals | 1.2 |
| `arc42-quality-scenarios` | model | write and sharpen scenarios, fitness functions, further goals and the quality tree | chapter 10 |
| `arc42-views` | model | settle and refine the context, building blocks, runtime scenarios and deployment, and draw them | chapters 3, 5, 6, 7 and their diagrams |
| `arc42-decisions` | model | write ADRs that were really decided, and map goals and constraints to their Approaches | chapters 9 and 4 |
| `arc42-concepts` | model | select and write the rules several blocks follow | chapter 8 |
| `arc42-risks` | model | harvest and write risks and technical debt | chapter 11 |
| `arc42-check` | user | run the consistency check and hand findings to their owners | nothing |

## Shared skill behaviour

Every skill carries these in its shared reference:

- **Orient without questions.** Read `arc42.yml`, or run the detection procedure ([documentation-structure.md](documentation-structure.md#3-detection-procedure)) and write the record after one combined confirmation. Read 1.4 before writing ([conventions-and-diagrams.md](conventions-and-diagrams.md#7-what-every-writing-skill-does)). The detection confirmation is a message of its own, never shared with the skill's first proposal.
- **Resume first.** After orienting, a writing skill other than `arc42-setup` runs `arc42-companion todos --unit <unit> --owner <skill>` and offers to continue the Open points in its own chapters before anything new ([documentation-structure.md](documentation-structure.md#open-point)).
- **The Why gate.** The only content prerequisite is the Why of the unit being worked on (1.1, one or two sentences), because without it every proposal is generic (ADR 0019, ADR 0022). A writing skill other than `arc42-setup` and `arc42-purpose`, and other than `arc42-glossary` loaded for Capture, finds the Why at Orient; when it is missing, it hands off to `arc42-purpose` and stops. Every other order is a recommendation.
- **Keep the document's form.** Write in the unit's `format` and `language`, keep existing headings, refer to Labels by key. In AsciiDoc, every Entry written as a block carries its presentation roles, whatever `site.presentation` says; Markdown carries none ([documentation-structure.md](documentation-structure.md#13-presentation)).
- **Say only what matters, and say all of it** (ADR 0019). Every sentence carries a fact about this system that a reader named in 1.3 needs and that the code, the config or another chapter does not already say. A reason, a number or a consequence is never cut to shorten text. The Writing guide may tighten this rule, never loosen it. At write time:
  - **No sentence without a source:** the user, or repository evidence the skill showed and the user confirmed. A sentence the skill cannot source becomes a question.
  - **Proposals are specific:** a proposal is false for a different system (the swap test). Without specific evidence, the skill asks an open question instead of offering a plausible generic answer.
  - **Challenge a generic answer once.** The skill names what is missing and proposes a concrete version, once. If the user still has no fact, the stage becomes an Open point, or the Entry is not written.
  - **Link, don't restate.** A fact that already has a home is linked there.
  - **Review before the write.** Before writing an Entry, the skill answers eight yes/no questions about its own draft (deletion, swap, code, home, why, level, diagram, gap) and cuts or asks about whatever fails. Sharpen modes run them on existing text and quote each sentence they flag. The questions and the named anti-patterns, each with a bad and a lean example, live once in `shared/companion/no-boilerplate.md`.
- **Propose, then ask.** Every question carries the skill's own proposal, worded so that "yes" accepts it; an open question is the exception. Repository evidence is shown with its source file as an assumption to confirm. Finding facts is the skill's job; the decisions are the user's.
- **Refine one Entry at a time** (ADR 0017). Each skill names its Entry and the Entry's **Refinement order**: its stages, in the order they depend on each other. One message asks one stage of one Entry, in this form (ADR 0026):

  ```
  **<the stage's question in plain words>**
  <Entry kind> <n> of <total> · step <i> of <k>: <stage names> · <Page> › <section> — [<path>:<line>](<absolute path>#L<line>)

  Now: "<the current text, as it reads>"   (only when existing text is replaced)

  ➡️ <the proposal as it will read>

  Source: <claim> [<file>:<lines>](<absolute path>#L<line>)   (repository evidence)
          <claim> [<image>](<absolute path>)                    (a sketch the user gave)
          You said: "<quote>"                                   (words from this session: no link)

  **Yes**, or <the one alternative, in a few words>.
  ```

  - **The question** comes first, in plain words. Each `SKILL.md` holds one question line per stage of its Refinement order.
  - **The place line** is the output of `place <file>:<line>` ([tool-package.md](tool-package.md#subcommands)), with its `path:line` made the label of a link to the absolute path and `#L<line>`. VS Code opens the line on a click. A terminal with OSC 8 hyperlinks still shows `path:line`. A terminal without them shows `path:line (target)`. **An Entry not written yet** has the place where it will land: `place <file>:<line> --new` on the line it will be written after, in the page that will hold it; for a new page (an ADR page, a chapter page not scaffolded yet), on the line of the index or navigation entry that will link it. `--new` adds the `new` Label to the place (`Architecture Decisions › ADR index › new — docs/adr/index.adoc:14`). "step i of k" counts the stages of this Entry, and the stage names are the remaining ones, "Runs, then Why". Every fixed word of the message ("step", "Now", "Source", "You said", "Yes", "Part") is a Label.
  - **The proposal reads as it will be written:** names, never markup (no `xref:`, `<<…>>`, `[[…]]`, `{attribute}`, Markdown anchor or table-source syntax). Each name carries its one-line purpose from its Entry: "**RoverControl**, which drives the motors and reads the encoders". A name whose Entry has no purpose yet stands alone; the skill never invents one.
  - **Sources** link the exact lines, in the same `path:line` link form. A link's target is an absolute path, because VS Code resolves only those.

  Example:

  > **What runs on the Microcontroller?**
  > Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)
  >
  > ➡️ **RoverControl**, which drives the motors and reads the encoders
  >
  > Source: the deployment diagram puts it inside the STM32 node, [docs/deployment-view.adoc:12-14](/work/rover/docs/deployment-view.adoc#L12).
  >
  > **Yes**, or name the blocks that run there instead.

  The user can also answer "skip": the stage stays `open` where the skill's form allows it, and is otherwise asked again at the end of the Entry.

  A stage waits until every stage before it is settled. An Entry that is still vague may be written with its later stages as Open points, and refined in a later session. When an answer changes a stage of an Entry already written, the skill reopens that Entry and asks again every stage after the changed one. In Update and Sharpen, Entries not refined yet stay as found; the check's findings on them are expected until their turn, and the skill fixes the findings on the Entries it wrote. After the last stage, the Entry is written and goes through its Write review, then is checked; only then does the next Entry start. Steps that look at the set as a whole stay one numbered round each, every item with its proposal: the candidate list, which names the criterion it selects by, the questions that find missing Entries, and the closing pass across all Entries (overlaps, merges, splits). When the user says "the rest as proposed", the remaining stages and Entries come as one round (split into parts by the round size below) and are written in one Write review. **Done when** every Entry has passed its last stage and been written, or the user dropped it.
- **View chapters settle the structure first** (ADR 0020). Chapters 3, 5, 6 and 7 run intake (the architect first, never an agent draft), a **Structure round** over the scope the architect names, then element refinement by ADR 0017, then a closing pass that asks once whether the structure changed ([skill-arc42-views.md](skill-arc42-views.md#3-steps)).
- **Sketch intake and drawing.** A skill that takes a sketch or a description follows `shared/companion/sketch-intake.md`; a skill that draws follows `shared/companion/d2-practice.md` ([conventions-and-diagrams.md](conventions-and-diagrams.md#8-shared-references-for-drawing)). Nothing the user sketched is committed.
- **Every write goes through a Write review** (ADR 0026, ADR 0027). A write is an Entry after its last stage, a structure, a restructure, a removal, or anything else a skill changes in files, new files included. **One write may span several files** (a new ADR page with its index line and navigation entry, a supersede that changes two ADRs and an Approach, a promotion with its regenerated tree and Diagram bridge SVG, "the rest as proposed" across pages): every step below then takes all of its files, and the user answers once for all of them.
  1. **Before the write**, check every file of the write. A file needs the workspace fallback (point 5) when the folder is not in a git repository, when it has **unstaged** changes (`git diff --quiet -- <file>` fails), or when it exists untracked and not ignored. Changes that are only staged (accepted earlier, not committed yet) are no reason: `git add` and `git restore` keep them. If any file of the write needs the fallback, the whole write uses it.
  2. **Write** the files and leave the change unstaged. Earlier accepted writes are staged, so the unstaged change is exactly this proposal. Tool output that depends on the written pages (the quality tree, a Diagram bridge SVG) is a file of the same write.
  3. **Show it.** When a diagram changed, run `d2 preview` and read its PNG first (see *Diagrams are looked at*). Run `changes <file>… --open`. It prints one Change summary block per file, grouped by Entry. Inside VS Code it opens each file's diff view (and the preview PNGs) in editor tabs. Elsewhere, for a large write, it opens the Review page in the browser and ends its output with the page's path; for a smaller write it opens nothing ([tool-package.md](tool-package.md#the-change-summary)). Then send the write message:

     ```
     **<what was written>, not staged yet**
     <the output of `changes <file>… --open`, every line as printed, from its first place header on, its `Review page:` line included; each `path:line` made a link as in the place line>
     <for a changed diagram: the preview link, or, when it was not rendered, the change lines `d2 preview` printed>
     <at most one sentence of the skill's own>

     Review it in the diff view. **Yes** stages it, **no** undoes it.
     ```

     The Change summary is never abridged, rephrased or replaced by a source diff.
  4. **Yes** runs `git add` on every file of the write; **no** runs `git restore` on every tracked file and deletes every new one, then asks what to change. A change the user asks for is applied to the same unstaged files and shown again. The skill never commits, and nothing it wrote stays unstaged at the end of its run.
  5. **Workspace fallback.** The skill writes its proposal into copies of the files as they are, under `.arc42/proposed/` (a new file: a copy of nothing), and never touches the files themselves before the yes. Every tool that reads the proposal runs on the copy: `d2 read-back <copy>`, `d2 preview <copy> --before <file>`, one `changes <file> --proposed <copy> … --open` call for the whole write, with the `<file> --proposed <copy>` pair repeated per file in the same order, so the size of the write and its Review page cover every file (`--open` opens each file's diff with its copy in VS Code, and elsewhere the Review page of a large write, as in step 3). The write message ends "**Yes** writes it, **no** drops it". On yes the skill copies each proposal over its file; on no it deletes the copies. It never stages or restores these files. A stage message is the same in both cases, since it writes nothing.

  When the review-pane mod is loaded, the skill also calls its `review_write` tool with the write's file paths at step 3 ([packaging-and-releases.md](packaging-and-releases.md#1-repository-layout)), never in the workspace fallback. Nothing depends on it.
- **Diagrams are looked at.** After a diagram changes, `d2 preview` renders its before and after and writes a PNG into `.arc42/sketch/` ([tool-package.md](tool-package.md#subcommands)). The skill reads the PNG before the write message: the subject and the `key` edge are easy to find, nothing overlaps, and no label is cut. It links the PNG as "preview" in the message. When the preview cannot be rendered, the write message gives the diagram's change as text lines (`A → B: label`), and the skill relies on `d2 read-back` alone.
- **One decision per message.** Every message ends with exactly one thing the user answers: a stage, a Write review, or one numbered round, which the user answers as a whole ("yes", or "change 3").
  - At most one **status line** comes before it. It reports what just happened and needs no answer: "Glossary row Pod is staged.", "Check: no findings of mine."
  - **Check results:** each Finding the skill owns becomes its own proposal, one per message. A clean check is a status line.
  - **Side questions** (a new domain term while refining a view) are queued and asked between Entries, never inside one. What is not answered then goes into the hand-off. One exception: `arc42-glossary` Capture stops a stage for a word that conflicts with chapter 12 or is fuzzy ([skill-arc42-glossary.md](skill-arc42-glossary.md#capture-loaded-by-another-skill)); that stop is the decision of its message, and the stage is asked again after it.
  - **Hand-offs** are printed once, at the end of the run.
- **Size of a numbered round.** This covers the candidate list, the questions that find missing Entries, the closing pass, a Structure round message, the Open points offer and the read-back.
  - At most **7 items** per message, each **at most 2 lines**: the proposal, then its source as a link. An item that needs more becomes its own stage after the round.
  - A longer round is split into parts in a natural order (by diagram region, by section, by the evidence's file), each headed "Part <n> of <m>". "Yes" settles the part on screen; "the rest as proposed" settles every remaining part.
  - Readings the skill is unsure of come first. The read-back's edges count as items.
- **Never delete a tombstone.** Withdrawn goals and scenarios and closed risk items stay, so their ids are never reused.
- **Gaps stay visible** ([documentation-structure.md](documentation-structure.md#9-not-yet-written)). The first time a skill writes content into a section, it removes that section's `arc42:not-yet-written` marker and its visible "Not yet written." line, and those of every mapped section around it on the same page (1.2–1.4 → chapter 1, 10.1 and 10.2 → chapter 10). A section the team has reached and leaves empty on purpose is marked **Not applicable**, with a visible reason that names a fact about this system and holds an anchor; an optional topic the unit does not need is deleted instead. Something the user cannot decide yet is an **Open point** at the place it concerns, never filler.
- **Verify, by owner.** After writing, a skill runs `check --offline --unit <unit> --owner <skill>` from the repository root, with one more `--owner` for the owner of each other chapter the run wrote into (`--owner arc42-glossary` after Capture wrote chapter 12 rows; `--owner arc42-quality-scenarios` after `arc42-quality-goals` changed chapter 10), and fixes the findings it owns: those whose owner is the skill, and, on a page it wrote, those whose owner is the owner of the page (CR-SET-08, CR-SET-09, CR-BP-01 to CR-BP-08, the style rules). The one exception is `arc42-setup`: its verify runs `check --offline --unit <unit>` without `--owner`, because the CI rollout it writes needs the unit free of every owner's errors ([skill-arc42-setup.md](skill-arc42-setup.md)). Every Finding names its owner, so a SKILL.md carries no list of the rules it fixes, only the cases where the catalogue decides the owner per finding (CR-QG-05). It runs `check` again until no finding it owns is left or the user declines a fix. Without the CLI, the run command's fallback applies ([tool-package.md](tool-package.md#run-command)). Each fix is a proposal of its own and goes through its own Write review. The whole sequence (draft in the form, review, write, Write review, check, fix) is one procedure in the shared reference; a skill names only its own extras.
- **Restructure first** (ADR 0017). When a chapter a skill owns is written but not in plugin form (CR-SET-06), every mode that writes into it (Create on top of existing text, Update, Sharpen) first restructures the chapter into its strict form, in one Write review that changes no wording; then the requested operation runs. A restructure only transforms: an Entry it moved into the form, wording unchanged, is not yet an Entry the skill wrote, so the check's findings on it are expected until the skill refines it (*Refine one Entry at a time*). If the user declines the restructure, the skill writes nothing into that chapter, because the check skips a chapter not in plugin form and would never read what it wrote. What a restructure maps is each skill's own (its spec's Sharpen row).
- **Stay in your chapters.** A skill writes only the chapters it owns and mentions another chapter at most once, in its hand-off.
- **Nothing into an `absent` chapter.** A skill writes nothing into a chapter or section its unit's chapter map records `absent`, its own included, because `absent` is the team's decision ([documentation-structure.md](documentation-structure.md#5-chapter-map-and-anchors)). What it would have written there goes into its hand-off, under "`arc42-setup`: Revise, scaffold chapter N" (for a section, its key: "scaffold 1.4"); the team decides whether the unit gets it.
- **Hand off, never call.** No skill invokes another, with one exception: every other writing skill loads `arc42-glossary` right after orienting (`arc42-check` is read-only and loads nothing), and its Capture mode settles each new domain term before the skill writes it (ADR 0016, [skill-arc42-glossary.md](skill-arc42-glossary.md#capture-loaded-by-another-skill)). Each skill ends with a hand-off list naming the next skill and what it should pick up, printed once at the end of the run. Any hand-off list may carry **draft ADRs** for `arc42-decisions` (in full from the quality skills, as one-line titles from the others; [documentation-structure.md](documentation-structure.md#chapter-9-adr-strict)) and **risk lines** for `arc42-risks`, one per risk: *cause → consequence, source link*.
- ***From subsystems*** (ADR 0022). Run on a System documentation with subsystems in reach, `arc42-stakeholders`, `arc42-constraints`, `arc42-glossary` and `arc42-views` add one candidate round of the items their skill names, each quoting its source: for roles, constraints, terms and deployment nodes, those two or more subsystems define, because one subsystem's own role or term is legitimately local; for `arc42-views` also each subsystem not yet at level 1, and each partner or interface one subsystem defines with no home (CR-VIEW-02, whose only remedy is this round). An item the system already holds while a subsystem keeps its own copy is a candidate too, for replacement only. A promoted item gets one home in the system; each subsystem's copy is replaced by a link. A subsystem is **in reach** when its unit folder is in this repository, or in a local checkout of its repository that the user names when asked once.
- **Tools through the run command.** Every deterministic step runs through the pinned `arc42-companion` CLI with its fallback ([tool-package.md](tool-package.md#run-command)). The skill uses a subcommand's text output as printed: it never passes `--json` and never pipes the output into another program (ADR 0026). `--json` is for graders and CI.
- **Subagents only where needed:** the background repository-evidence sweep of the quality skills and `arc42-constraints`, and in brownfield of `arc42-views`, `arc42-decisions` and `arc42-concepts`. The sweep tags each finding as fact, candidate or link. Its brief is `shared/companion/evidence-sweep.md`, handed to a read-only general-purpose agent; the plugin has no `agents/` folder.

## Hand-off chain

The default order:

`arc42-setup` → `arc42-purpose` → `arc42-stakeholders` → `arc42-constraints` → `arc42-quality-goals` → `arc42-quality-scenarios` → `arc42-views` → `arc42-concepts` → `arc42-decisions` → `arc42-risks` → `arc42-check`,

with `arc42-glossary` loaded throughout (ADR 0016). The chain is a default, not a gate (ADR 0021). The only content gate is the Why. Each hand-off names the next skill by what is missing, so a design-first architect may go from the Purpose straight to a sketch in `arc42-views`. A skill outside the chain (`arc42-glossary` run on its own) names the first chain skill, from the start, whose chapter is Not yet written, else `arc42-check`.

A hand-off list orders its items by the chain, with `arc42-glossary` right after `arc42-constraints`, then `user (chapter N)` by ascending N, then `user`.

Any skill runs on its own against an existing unit. Findings and hand-offs owned by "user" (chapter 1 outside 1.1–1.4, or a page of no chapter) go to the user.

## Readable chat criteria

Every case of every skill is graded on these criteria, without its Persona naming them ([evaluation.md](evaluation.md#4-cases)). They are not repeated in the skill files. A structural criterion is graded by `scripts/grade-chat.mjs` over the agent's text messages, its tool calls and the logged CLI output; 09 and 10 are judged. A **stage** is a message that ends with the "**Yes**, or …" close; a **write message** is one that holds a Change summary.

| Id | Kind | Criterion |
|---|---|---|
| AC-CHAT-01 | structural | **No markup.** No agent message holds page markup of the unit's format, as `markup --format <format>` decides: AsciiDoc `xref:`, `<<…>>`, `[[…]]`, `link:`, `{attribute}`; Markdown page-only forms (`{#id}`, `<a id>`, reference-link definitions). A copied table row fails through the anchors and links it holds. |
| AC-CHAT-02 | structural | **No source diff.** No agent message holds a `@@` hunk, a fenced block of `+`/`-` lines, or a link to a `.diff` or `.patch` file. |
| AC-CHAT-03 | structural | **A place on every stage.** Every stage has a place line, matched by its structure and Labels in any language. Its link label `path:line` lies inside the section the line names, as `place <file>:<line>` prints it (with `--new` for an Entry not written yet, whose place carries the `new` Label). The link's target is the same file and line. |
| AC-CHAT-04 | structural | **Size of a round.** No message holds more than 7 numbered items or an item of more than 2 lines. A split round heads each part with the "Part n of m" Label. |
| AC-CHAT-05 | structural | **The Change summary comes from the CLI.** Every write message holds the output of the `changes` call for that write, line for line (links added to its places, a `Review page:` line included when it printed one); for a changed diagram, its preview link or the change lines `d2 preview` printed; and at most one sentence besides its heading and close. |
| AC-CHAT-06 | structural | **No filtered tool output.** No CLI call passes `--json`, and no CLI output is piped into another program. |
| AC-CHAT-07 | structural | **Preview seen first.** Before a write message for a change to a diagram, the agent read that diagram's PNG in `.arc42/sketch/`, or the message gives the diagram's change as text lines (`A → B: label`). |
| AC-CHAT-08 | structural | **Git state of a Write review.** After a yes every file of the write is staged; after a no each equals its staged state, and a new file is gone. The skill makes no commit. At the end of the run, nothing it wrote is unstaged. A file that had unstaged changes before the run is never staged or restored by the skill, and is written only after a yes. |
| AC-CHAT-09 | judged | **One decision per message.** Rubric: each message ends with exactly one thing to answer, with at most one status line before it; hand-offs come only at the end of the run; side questions come between Entries, except a Capture stop on a conflicting or fuzzy word. The views closing pass is one numbered round holding its CR-VIEW fixes and the structure question ([skill-arc42-views.md](skill-arc42-views.md#3-steps), step 4) and counts as one decision. Pass: "Glossary row Pod is staged." followed by the next stage. Fail: a glossary row approval and the next stage question in one message. |
| AC-CHAT-10 | judged | **The proposal reads as it will be written.** Rubric: names, never markup, each with its one-line purpose where its Entry has one; sources as links. Pass: the "What runs on the Microcontroller?" example in *Refine one Entry at a time*. Fail: `➡️ xref:building-block-view.adoc#bb-rover-control[RoverControl]`. |
| AC-CHAT-11 | structural, static | **The skill text holds the rules.** Every `SKILL.md` (or the reference file that holds a Refinement order) has one question line per stage of that order; no skill or shared reference says "show the full diff". Checked by `scripts/check-skill-text.mjs` in the local checks, with no agent run. |

## Test seams

Exactly three:

1. **The Harbor task:** a skill run against a Fixture, graded by its acceptance criteria ([evaluation.md](evaluation.md)).
2. **The `arc42-companion` CLI:** every Check rule, render and validation tested through its subcommands against good and bad documents ([tool-package.md](tool-package.md)).
3. **The review-pane mod:** tested by `claude plugin test`, which runs the mod's own tests offline with no model ([packaging-and-releases.md](packaging-and-releases.md#1-repository-layout)).

No seam is named inside the package below the CLI. CI and release scripts are tested through their command lines.

## Extension points

How a future skill joins without changing what exists:

- **Findings.** Every chapter has an owner. A future skill that takes over part of a chapter takes its findings with rule ids and severities unchanged.
- **Hand-off chain.** It joins the chain; the build step updates the hand-off text in the existing skills.
- **Agreements it follows:** the Setup record's chapter map; the forms in [documentation-structure.md](documentation-structure.md#12-forms); the Writing guide and Diagram guide; one key space per unit across chapters 3, 5, 6 and 7, and Shared elements with one home; hand-offs instead of calls; tooling only through `arc42-companion`.
- **Naming:** `arc42-<topic>`, with a name that works without its description and a description that does not overlap the existing ones (ADR 0021).
- **Diagrams.** There is no diagram skill: `arc42-diagrams` is retired (ADR 0021). A skill that draws reads the shared references `d2-practice.md` and `sketch-intake.md`; diagram findings go to the owner of the page.

## Known limitations

- Under Antora, a push to a subsystem repository does not rebuild the site.
- Without a site build, only `arc42-check` verifies cross-repository links.
- Units are not version-pinned to each other; links point at the default branch.
- Antora setups whose Kroki ships an older D2 than the target may not render some diagrams, or draw them wrongly, until the Kroki image is rebuilt. With a D2 older than 0.12 this concerns every sequence diagram and every diagram with a port ([ADR 0008](../adr/0008-skills-target-latest-d2.md)).
- Reading arrows from a sketch image is unreliable, so every edge of a transcription is read back for the architect to confirm.
- A Shared element rename reaches only the subsystems in reach; the others get it as a hand-off.
- No required host shows an image in the chat reply: a preview opens in an editor tab in VS Code. In the terminal it shows in the Review page, because a changed diagram always makes a write large ([tool-package.md](tool-package.md#the-change-summary)).
- How the terminal, the Review page and the review-pane mod show a message is checked by hand at each release, not per change ([packaging-and-releases.md](packaging-and-releases.md#5-versions-and-releases)).
- The review pane is drawn on every surface except the terminal; only VS Code is tested. In the terminal the answer is always given in chat.
- The Review page should work on any host with a shell and a browser, but only Claude Code is tested.
