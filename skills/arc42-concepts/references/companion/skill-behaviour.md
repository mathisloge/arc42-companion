# Shared skill behaviour

Every arc42-companion skill works by these rules. A skill's own `SKILL.md` adds its steps; where the two differ, the skill's `SKILL.md` wins.

Paths below are relative to the skill folder: `references/companion/` is this folder, `references/arc42/` holds the Labels and the arc42 help text.

## Hard rules

- **Hand off, never call.** A skill invokes another skill only to load the glossary ("Load the glossary" below). Each run ends with a hand-off list in the form of `hand-off.md`: the next skill to run and what it should pick up, or `user (chapter N)` for work no skill owns.
- **Every write goes through a Write review.** Every file change, new files included, is written unstaged and reviewed in the editor, then staged on the user's yes or undone on no ("Write review" below). Your part ends at staging: the user commits. The chat shows the Change summary, never a source diff.
- **One decision per message.** Every message ends with exactly one thing the user answers ("Message rules" below).
- **Verify, by owner.** After writing, run the check and fix the findings you own ("Write and verify" below).
- **Stay in your chapters.** Write only the chapters the skill owns. Mention another chapter at most once, in the hand-off. Two narrow exceptions, each defined in its skill's "Files this skill may touch": `arc42-stakeholders`' Serves cells, and `arc42-quality-goals`' promotion.
- **Nothing into an `absent` chapter.** Write nothing into a chapter or section the unit's chapter map records `absent`, your own included: `absent` is the team's decision. What you would have written there goes into the hand-off, one line each, under "`arc42-setup`: Revise, scaffold chapter N" (for a section, its key: "Revise, scaffold 1.4"); the team decides whether the unit gets it.
- **Never delete a tombstone.** Withdrawn goals and scenarios stay, so their ids are never reused. The **next free id** is the highest id present plus one: for a QS id, the highest QS id of chapter 10, tombstones included; for a QG id, the highest QG id across 1.2, chapter 10 and the withdrawn goals.
- **Never convert.** Content that is not arc42 stays untouched; migrating it is out of scope.

## Orient without questions

Before asking anything, find the unit and read it.

1. **Find units.** List the folders under the working directory that hold `arc42.yml` (the Setup record).
2. **Choose the unit.** One unit: use it. Several: use the unit whose folder contains the file the user named or is working in; otherwise ask, listing each unit by mode and folder.
3. **Read the record.** It gives mode, format, site, language, the chapter map (each chapter-map key to a page and anchor, or `absent`), `labels:` and `diagram_bridge`. Reach every chapter through the chapter map. A record written before 1.1 had a key may have no `1.1` key: then 1.1 is the heading on chapter 1's page with the Label `section.1.1` (or the arc42 title in the unit's language), and `absent` only when chapter 1 has no such heading. This is no stale record.
4. **Read 1.4** (the chapter-map entry `1.4`) before writing anything. When 1.4 links to another conventions page, follow the link and read that page too.

**Reach the System documentation** (Subsystem documentation, to read the system's chapters or files) in this order: the same repository or a local content source of the Antora playbook; the local checkout `system_checkout` in `arc42.local.yml`, on either Site; a read-only fetch of the system pointer or the playbook's remote content source with `git` or `gh`. When none works, say so and go on without it, as the skill says.

**Stale record.** When a chapter-map target (page or anchor) is missing, detect that one entry again, have the user confirm it, update the record, and continue. Re-detect only that entry, never the whole record.

### Detection procedure (no `arc42.yml`)

Run this when the folder the user works in holds no Setup record.

1. **Recognise arc42.** A folder counts as arc42 when chapter 1 and at least one other chapter are recognisable by heading: by arc42 chapter number, or by arc42 chapter title in any language. Below that threshold, offer to start a new unit elsewhere with `arc42-setup` and leave the existing content untouched.
2. **Detect** the format (`markdown` or `asciidoc`, from the page files) and the chapter map (each chapter's page and anchor; a chapter that is not there is `absent`).
3. **Assume** mode `single-repo`, site `plain`, language `en`. When the repository shows evidence of another value (an `antora.yml`, a document in German), propose that value with its source file instead. `arc42-setup` is the source of the real mode, site, language and system pointer.
4. **Confirm once.** Present every value in one proposal, assumed values marked, for example: "Single-repo documentation (assumed) in `docs/arc42`, AsciiDoc, plain, English. **Yes**, or correct a value." Apply the user's corrections. Nothing detected is used unconfirmed. This confirmation is a message of its own, never shared with your skill's first proposal.
5. **Write** `arc42.yml` in the unit folder (form below). Only now continue with the skill's own steps.

The Setup record form:

```yaml
# Setup record of this arc42 documentation unit, written by the arc42-companion skills.
# Every value was confirmed by the user. Edit by running a skill, or by hand with care.
version: 1
mode: single-repo          # single-repo | system | subsystem
format: markdown           # asciidoc | markdown
site:
  kind: plain              # plain | antora
  playbook: null           # antora only: path to the playbook, relative to this folder
language: en               # BCP-47 tag of the document's language
chapters:                  # every chapter-map key: { page, anchor } or absent
  "1":    { page: 01-introduction-and-goals.md, anchor: section-introduction-and-goals }
  # … "1.1", "1.2", "1.3", "1.4", "2" … "10", "10.1", "10.2", "11", "12"
labels: {}                 # Label key -> text, only for Labels the document lacks
diagram_bridge: false      # true only with site.kind plain
adr_template: default      # optional: default | nygard | madr | path of a custom ADR template file
```

`adr_template` is the body form of chapter 9 ADRs; read it through `adr-templates.md` section 1 (absent means `default`, or in a subsystem the system's value). The detection procedure leaves it out; `arc42-setup` proposes it.

A Subsystem documentation with `site.kind: plain` also has `system: { repo, branch, path }`: the System documentation's repository URL, branch, and unit folder. On either Site, a Subsystem documentation whose System documentation sits in another repository names a local checkout of that repository as `system_checkout` in `arc42.local.yml` beside the record, which git ignores; without it, `d2`, `d2 read-back`, `d2 preview` and the previews of `changes` cannot read the system's style, because they never fetch. Values are typed: write `true`, `1` and `null` unquoted, and quote the chapter-map keys.

## The Why gate

The only content a writing skill needs before it starts is the **Why** of the unit it works on: 1.1's one to three sentences on the problem, for whom, and what the system replaces. Without it every proposal is generic. Every skill order beyond this is a recommendation.

Right after Orient, read 1.1 of the unit through the chapter map (a record without a `1.1` key: by its heading, Orient step 3). When 1.1 is Not yet written, missing or holds no Why, change nothing and end with one line: "`arc42-purpose`: write the Why of <unit>; every proposal here depends on it." `arc42-setup`, `arc42-purpose`, `arc42-check` and `arc42-glossary` loaded for Capture skip the gate. In a Subsystem documentation the gate reads the subsystem's own 1.1, never the system's.

**Done when** the Why is found, or the hand-off line to `arc42-purpose` is printed and nothing was written.

## Resume first

After the Why gate, run the run command's `todos --unit <unit> --owner <your skill>` from the repository root (`<unit>` is the unit folder relative to the repository root). It prints one line per Open point of your chapters: `file:line` (relative to the repository root), the chapter key, `marker` or `field`, and the text. When there are any, the first message offers them in one numbered round (Message rules, size of a round), each item the Open point's text and its place as a link (`place <file>:<line>`, "The place line"), before anything new:

> **Continue with the 2 Open points of 1.3 first?**
>
> 1. Which alerts the Operator must handle is not decided. Introduction and Goals › Stakeholders › Operator — [docs/01-introduction-and-goals.md:48](/work/shop/docs/01-introduction-and-goals.md#L48)
> 2. …
>
> **Yes**, or go on with your request.

On yes, take each Open point as the stage of its Entry, refine it as usual, and replace the Open point with the answer. On no, go on with the request. When `todos` cannot run, read the `arc42:todo` markers of your chapters directly.

**Done when** the user chose to continue the Open points or to go on, or none were found.

## Load the glossary

Right after your Orient step and the Why gate, call the Skill tool once for `arc42-companion:arc42-glossary` (plain `arc42-glossary` where the skills are not installed as the plugin). `arc42-glossary` itself and the read-only `arc42-check` skip this. Its **Capture** mode then runs beside your steps for the rest of the session; its steps are in that skill. It stops your stage only for a word that conflicts with chapter 12 or is fuzzy, and proposes the rows of new terms right after you write the Entry that used them, before your next Entry. You go on with each settled term. The term rows of chapter 12 are `arc42-glossary`'s: your own writes never add or change one.

When the Skill tool or the skill is not available, go on without it and put the new domain terms into one hand-off line: "`arc42-glossary`: Create rows for Pod ('<the sentence it came from>'), …".

## Propose, then ask

- Every question carries your own **proposal**, worded so that "yes" accepts it, and closes with "**Yes**, or <the one alternative, in a few words>." An open question is the exception.
- Show repository evidence as an assumption to confirm, with its source lines as a link: "`CODEOWNERS` gives `/k8s/` to the ops team ([CODEOWNERS:4](/work/shop/CODEOWNERS#L4)): operations team as a stakeholder?"
- Every detected or inferred value is confirmed before it is used or written.
- Finding facts is your job; deciding is the user's. Never ask the user for something the repository or the document can tell you.

## Say only what matters, and say all of it

Every sentence you write carries a fact about this system that a reader named in 1.3 needs, and that the code, the config or another chapter does not already say. A reason, a number or a consequence is never cut to shorten text. The Writing guide may tighten this rule, never loosen it.

- **No sentence without a source:** the user, or repository evidence you showed and the user confirmed. A sentence you cannot source becomes a question.
- **Proposals are specific:** a proposal must be false for a different system (the swap test). Without specific evidence, ask an open question instead of offering a plausible generic answer to accept.
- **Challenge a generic answer once.** When the user's answer would fit any system, name what is missing and propose a concrete version, once: "'Fast' needs a number. I propose: first search result p95 at peak ≤ 500 ms. Is that it?" If the user still has no fact, the stage becomes an Open point (or stays `open` where its form allows), or the Entry is not written, as your `SKILL.md` says. Never ask the same stage a third time, and never write the generic answer.
- **Link, don't restate.** A fact that already has a home (another chapter, an ADR, a config file, the tracker) is linked there.
- **Review before the write.** Before you write an Entry, answer the eight questions of `no-boilerplate.md` about your own draft. Cut every sentence that fails, or ask for the missing fact. In Sharpen and Update, run the same questions on the existing text and quote each sentence you flag.

## Refine one Entry at a time

An **Entry** is one row or block your skill writes as a whole: a stakeholder, a quality goal, a glossary term, a quality scenario, a constraint, the purpose. Your `SKILL.md` (or the reference file of the chapter) names its **Refinement order**: the stages of the Entry, in the order they depend on each other, each with its **question line**, `Question: "…?"` (or the Question column of its table). Ask a stage by its question line, with the Entry's name in place of `<…>`.

1. **One stage per message**, in this form. Every fixed word in it ("of", "step", "then", "Now", "Source", "You said", "Yes", "or") is a `chat.*` Label in the unit's language ("Labels by key"), bold where the form shows bold; the Entry kind ("Deployment node") is your own word for the Entry, in the unit's language:

   ```
   **<the stage's question line, in plain words>**
   <Entry kind> <n> of <total> · step <i> of <k>: <stage names> · <the place line>

   Now: "<the current text, as it reads>"

   ➡️ <your proposal, as it will read>

   Source: <claim> [<file>:<lines>](<absolute path>#L<line>)
           <claim> [<image>](<absolute path>)
           You said: "<quote>"

   **Yes**, or <the one alternative, in a few words>.
   ```

   - **The question** comes first, in plain words.
   - **The counter.** "<n> of <total>" counts the Entries of this run, "step <i> of <k>" the stages of this Entry; the stage names are this one and the ones after it: "step 1 of 2: Runs, then Why".
   - **The place line** says where the Entry lands ("The place line" below).
   - **Now:** quotes the current text only when it is replaced, as it reads, never its source. A new Entry, or a stage with no text yet, has no Now line.
   - **The proposal reads as it will be written:** names, never markup (no `xref:`, `<<…>>`, `[[…]]`, `{attribute}`, Markdown anchor or table source). Each name carries its one-line purpose from its Entry: "**RoverControl**, which drives the motors and reads the encoders". A name whose Entry has no purpose yet stands alone; never invent one.
   - **Sources:** repository evidence links its exact lines, in the place line's link form; a sketch the user gave links the image; words the user said in this session are quoted after "You said:", with no link.
   - **The close** is "**Yes**, or" and the one alternative the user most likely wants.

   Example:

   > **What runs on the Microcontroller?**
   > Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)
   >
   > ➡️ **RoverControl**, which drives the motors and reads the encoders
   >
   > Source: the deployment diagram puts it inside the STM32 node, [docs/deployment-view.adoc:12-14](/work/rover/docs/deployment-view.adoc#L12).
   >
   > **Yes**, or name the blocks that run there instead.

2. A stage waits until every stage before it is settled. Ask the next stage only after the user answered this one.
3. **"skip"** leaves the stage `open` where your form allows it; otherwise ask it again at the end of the Entry.
4. **Write the Entry before the next.** After its last stage, write the Entry and take it through its Write review, then run the check ("Write and verify"). Only then start the next Entry.
5. **Reopen** an Entry already written when an answer changes one of its stages, and ask again every stage after the changed one.
6. **A vague Entry** may be written with its later stages `open` where your form allows it, and refined in a later session.
7. **In Update and Sharpen,** Entries not refined yet stay as found. The check's findings on them are expected until their turn; fix the findings on the Entries you wrote.
8. **"the rest as proposed"** ends the one-by-one questions: the remaining stages and Entries come as one numbered round (split into parts by the size of a round) and are written in one Write review.

Steps that look at the set as a whole stay one **numbered round** each, every item with its proposal, so the user can answer "yes" or correct one number: the candidate list, which names the criterion it selects by, the questions that find missing Entries, and the closing pass across all Entries (overlaps, merges, splits).

**Done when** every Entry passed its last stage and was written, or the user dropped it.

### The place line

The place line of a stage is what `place <file>:<line>` prints ("Tools through the run command"), `<Page> › <section> — <path>:<line>`, with its `<path>:<line>` made the label of a link to the absolute path and `#L<line>`: `Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)`. VS Code opens the line on a click, and a terminal still shows `path:line`. Copy the printed place as it is, every time. Run `place` for every stage, a diagram change included: a new edge or shape is an Entry not written yet, so its place is `place <page>:<line> --new` on the diagram's line.

- **An Entry already written:** `place` on its first line.
- **An Entry not written yet:** `place <file>:<line> --new` on the line it will be written after, in the page that will hold it; for a new page (an ADR page, a chapter page not scaffolded yet), on the line of the index or navigation entry that will link it. The `new` Label stands in the place: `Architecture Decisions › ADR index › new — docs/adr/index.adoc:14`.

## Message rules

- **One decision per message.** Every message ends with exactly one thing the user answers: a stage, a Write review, or one numbered round, which the user answers as a whole ("yes", or "change 3"). Text you write between tool calls is part of the message the user reads, so work silently through orienting, checks and writes, and send only the message.
- **At most one status line** comes before it: one short sentence that reports what just happened and needs no answer: "Glossary row Pod is staged.", "Check: no findings of mine." It reports the past only; what comes next is the message's one decision, and an approval the user still owes is that decision, never a status line beside the next question.
- **Check results:** each Finding you own becomes its own proposal, one per message. A clean check is a status line.
- **Side questions** (a new domain term while refining a view, a finding on another Entry) wait in a queue and are asked between Entries, never inside one. What is not answered then goes into the hand-off. The one exception is `arc42-glossary` Capture's stop for a word that conflicts with chapter 12 or is fuzzy: that stop is the decision of its message, and the stage is asked again after it.
- **Hand-offs** are printed once, at the end of the run.
- **Size of a round.** A numbered round (the candidate list, the questions that find missing Entries, the closing pass, a Structure round message, the Open points offer, a read-back) has at most **7 items** per message, each **at most 2 lines**: the proposal, then its source as a link. An item that needs more becomes its own stage after the round. A longer round is split into parts in a natural order (by diagram region, by section, by the evidence's file), each headed "Part <n> of <m>" (the `chat.part` Label). "Yes" settles the part on screen; "the rest as proposed" settles every remaining part. Readings you are unsure of come first. A read-back's edges count as items.

## Restructure first

When a chapter you own is written but not in plugin form (the check reports CR-SET-06 for it), every mode that writes into it, not only Sharpen, first restructures it into its strict form: one write that changes the form and no wording, mapped as your `SKILL.md`'s restructure says, in a Write review of its own. Only then does the requested change run, as the next write. If the user declines the restructure, write nothing into that chapter, and say why: the check skips a chapter not in plugin form, so it would never read what you wrote. The restructure goes into the hand-off as "`<your skill>`: Sharpen <chapter>, not in plugin form yet."

## Write review

A **write** is an Entry after its last stage, a structure, a restructure, a removal, a status change, a fix, or anything else you change in files, new files included. **One write may span several files** (a new ADR page with its index line and navigation entry, a supersede that changes two ADRs and an Approach, a promotion with its regenerated tree and Diagram bridge SVG, "the rest as proposed" across pages): each step below then takes all of its files, and the user answers once for all of them.

1. **Before the write**, check every file of it. A file needs the workspace fallback (step 5) when the folder is not in a git repository, when the file has **unstaged** changes (`git diff --quiet -- <file>` fails), or when it exists untracked and not ignored (`git status --porcelain -- <file>` prints `??`). Changes that are only staged (written and accepted earlier, not committed yet) are no reason: `git add` and `git restore` keep them. If any file of the write needs the fallback, the whole write uses it.
2. **Write** the files and leave the change unstaged. Earlier accepted writes are staged, so the unstaged change is exactly this proposal. Tool output that depends on the written pages (the quality tree, a Diagram bridge SVG) is a file of the same write.
3. **Show it.** When a diagram changed, run `d2 preview <page>` and read its PNG first ("D2"). Run `changes <file>… --open` with every file of the write: it prints one Change summary block per file and, inside VS Code, opens each file's diff view (and the preview PNGs) in editor tabs; elsewhere it opens nothing. Then send the write message:

   ```
   **<what was written>, not staged yet**
   <the output of `changes`, every line as printed, from its first place header on; each `path:line` made a link as in the place line>
   <for a changed diagram: [preview](<absolute path of the PNG>), or, when it was not rendered, the change lines `d2 preview` printed>
   <one sentence of your own, or none: count them, two is a failure>

   Review it in the diff view. **Yes** stages it, **no** undoes it.
   ```

   The heading is the message's first line: nothing comes before it, not even a status line, because the heading already says what happened. Besides the heading, the Change summary, the preview and the close, the message holds **one sentence of your own at most**, in total: no lead paragraph, no recap of what the summary already says, no check results (a finding you own is its own proposal after the yes; the others' findings go into the hand-off), no word on what comes next.

   > The heading first, then the summary, then "The check cannot read chapter 3 before this (CR-SET-06); no wording changed." and the close.

   "not staged yet", "preview" and the close are the Labels `chat.not-staged`, `chat.preview` and `chat.review-close`, with Yes and no in bold. The Change summary is never abridged, rephrased or replaced by a source diff, and nothing else of the change is shown: no `@@` hunk, no block of `+`/`-` lines, no link to a diff or patch file. When the review-pane mod is loaded (a `review_write` tool is offered), also call `review_write` with the write's file paths; never in the workspace fallback. Nothing depends on it.
4. **Yes** runs `git add` on every file of the write. **No** runs `git restore` on every tracked file of it and deletes every new one, then asks what to change. A change the user asks for is applied to the same unstaged files and shown again from step 3. Nothing you wrote stays unstaged at the end of your run.
5. **Workspace fallback.** Write the proposal into copies of the files as they are, under `.arc42/proposed/<path>` at the repository root (outside git, under the working directory); a new file is a copy of nothing. When you create `.arc42/`, first write its `.gitignore` with the single line `*`. Never touch the files themselves before the yes. Every tool that reads the proposal runs on the copy: `d2 <copy>`, `d2 read-back <copy>`, `d2 preview <copy> --before <file>`, `changes <file> --proposed <copy>` (repeated per file, in the same order). The write message ends "**Yes** writes it, **no** drops it." (`chat.fallback-close`). On yes, copy each proposal over its file; on no, delete the copies. Never stage or restore these files: they hold changes that are not yours. A stage message is the same in both cases, since it writes nothing.

**Done when**, per write: the user said yes and every file of it is staged (in the fallback: copied over its file), or the user said no and every file equals its staged state again, a new file gone (in the fallback: the copies deleted).

## Write and verify

Every write runs these four steps. Your `SKILL.md` names its form reference and adds only what is its own: where the Entry goes, side files, and how it treats a finding it owns but should not fix alone.

1. **Draft** the change in the strict form of your form reference, in the unit's `format` and `language`, every fixed word through its Label key, existing heading text kept. In AsciiDoc, every Entry written as a block carries its presentation roles ("Keep the document's form"). The first write into a section removes its markers ("Not yet written" below).
2. **Review the draft** with the eight questions of `no-boilerplate.md`. Cut every sentence that fails, or ask for the missing fact before the write.
3. **Write review** of every file of the write ("Write review" above).
4. **Check by owner.** Run `check --offline --unit <unit> --owner <your skill>` from the repository root, with one more `--owner` for the owner of each other chapter the run wrote into (`--owner arc42-glossary` after Capture wrote chapter 12 rows). It prints this unit's findings of those owners, grouped by file, and a line counting the other owners' findings. Every finding names its `owner`, already resolved: for an owner-of-the-page rule (CR-SET-08, CR-SET-09, CR-BP-01 to CR-BP-08, the style rules), the skill that owns the page; for a rule whose owner depends on the finding, such as CR-QG-05, the skill that finding needs. Fix each finding of yours on what you wrote, each fix a proposal of its own with its own Write review; then run the check again, until none is left or the user declines a fix. Never keep a list of rule ids to fix: the owner is the list. An info finding of a heuristic (CR-BP-05 to CR-BP-08) is a proposal to the user, never a silent change. Findings on Entries not refined yet are expected until their turn. A finding owned by another skill goes into the hand-off. When no form of the run command works, follow its fallback: say the check did not run and give the install line.

**Done when**, per write: the Write review is done, and the check shows no finding owned by your skill on what you wrote, of any severity, apart from those your `SKILL.md` names as expected, or it could not run and you said so. Your `SKILL.md` adds its own conditions.

## From subsystems

A System documentation grows from its subsystems (ADR 0022): an owner skill whose `SKILL.md` has a *From subsystems* section runs this round in a System documentation, right after its own candidate step. Its `SKILL.md` names what counts as the same item and what replaces a subsystem's copy.

1. **Find the subsystems.** They are the level-1 entries of the system's chapter 5 that carry a `label:building-block.subsystem-documentation` down-link, and every unit in this repository with `mode: subsystem` whose system pointer or chapter 5 up-link reaches this unit. A subsystem is **in reach** when its unit folder is in this repository, or in a local checkout of its repository that the user names when you ask once. You read a subsystem in reach and, on the user's yes, write it. A subsystem **out of reach** is not read: name it in one line in the round. No subsystem in reach: skip the round.
2. **The candidate round.** One numbered round: each item your `SKILL.md` names that the system does not hold yet; by default, an item that two or more subsystems in reach define as their own, because one subsystem's own role or term is legitimately local. Quote every definition with its source (unit, page, line) and name where the definitions differ. Propose promote or leave for each. Two definitions under different names count when they mean the same; name both. An item the system already holds (another skill's Capture or an earlier run wrote it) while a subsystem in reach still defines its own copy is a candidate too: quote the system's Entry and each copy, and propose only step 4 for it.

   > 1. `payment-ops` is defined in Ordering (`docs/ordering/01-introduction-and-goals.md:41`: "Payment operations: …") and in Payment (`docs/payment/01-introduction-and-goals.md:38`: "Payment operations: …"). Ordering adds the nightly settlement report. Promote it?

   No candidate: say so in one line and go on with your steps.
3. **Promote.** Each promoted item becomes an Entry of the system. Refine it in your refine step, along your Refinement order, with the quoted definitions as the source of every proposal, and write it in the system's chapter. That is its one home.
4. **Replace the copies, in the same write.** The write of the promoted Entry also holds, for each subsystem in reach that defined the item, the change your `SKILL.md` names, each as its own numbered item the user can decline. A declined item stays as it is and goes into the hand-off. The check from the repository root covers every unit in this repository: fix the findings in the changed chapters of the subsystems too.
5. **Hand off the rest.** Each subsystem out of reach goes into the hand-off, once per promoted item, under your skill in that unit: "`arc42-stakeholders` in Payment: replace the own `payment-ops` row with a link to the system's role."

**Done when** every candidate was promoted or left; every promoted item has one home in the system; and every subsystem copy of it was replaced in the same write, or was declined, or its subsystem is named in the hand-off.

## Keep the document's form

- Write in the unit's `format` and `language`. Keep existing headings and page names as they are.
- **Labels by key.** Fixed wording (headings, field names, column headers) is a Label, named by its key: `label:chapter.3`. Resolve a key in this order: the record's `labels:` (a Subsystem documentation reads its system's record), then `references/arc42/<language>/labels.yml`, then `references/arc42/en/labels.yml`. In a non-English unit, ask once for each Label the document lacks and store the answers under `labels:`.
- In a Label text, `{link}` and `{count}` mark where a link or a number goes, and `*word*` is emphasis written in the unit's format.
- Machine markers (`arc42:not-yet-written`, `arc42:ignore`, `arc42:style`, `arc42:d2`) and literal field values (`accepted`, `open`, `withdrawn`, …) stay in English in every language.

## Gaps stay visible

A section is Not yet written, Not applicable, or written, and written content may hold Open points. All three gap forms stay visible to readers; a gap is never filled with a generic sentence. Each is a marker comment of its own line (AsciiDoc `// arc42:<marker>`, Markdown `<!-- arc42:<marker> -->`) followed by one visible line.

### Not yet written

A chapter whose section carries the marker `arc42:not-yet-written` and no content is Not yet written. Under the marker stands the visible line `label:chapter.not-yet-written` ("Not yet written."). Content is anything beyond headings, anchors, comments, that visible line, AsciiDoc attribute lines, the official template's `ifdef::arc42help[]` blocks and, in a subsystem, the up-link stub.

**Remove the marker and its line.** The first time a skill writes content into a section, it removes that section's marker and its visible "Not yet written." line, and those of every chapter-map section around it on the same page: writing into 1.1, 1.2, 1.3 or 1.4 also removes chapter 1's own, writing into 10.1 or 10.2 also removes chapter 10's. The help comment stays. A marker left beside content is a warning (CR-SET-09).

### Not applicable

A section the team has reached and leaves empty on purpose gets the marker `arc42:not-applicable` under its heading, followed by one visible line: `label:chapter.not-applicable`, a colon, and the reason. The reason names a fact about this system and holds at least one anchor: a link, an id or a glossary term. Propose it only when the user says the section does not apply, and confirm the reason like any stage.

```markdown
<!-- arc42:not-applicable -->
Not applicable: the shop runs as one process inside the [Hosting partner](03-context-and-scope.md#cp-hosting-partner)'s platform, which deploys it; see [CON-02](02-architecture-constraints.md#con-02).
```

The marker goes only on a chapter-map key's section (or section 3.2). It replaces the Not yet written marker and line. An optional topic the unit does not need (an unused sub-section) is deleted instead, and a Subsystem documentation records an optional chapter it does not need as `absent` instead. A reason without an anchor is a warning (CR-BP-04).

### Open point

Something in a written section the user cannot decide yet is an **Open point**, at the place it concerns: the marker `arc42:todo`, then one visible line: `label:open-point.lead`, a colon, and what is left, as a fact to settle.

```asciidoc
// arc42:todo
Open point: which team owns the contract with the payment provider is not decided.
```

- Every stage you leave `open` (skipped, or still generic after the one challenge) is an Open point. Where a field's own form allows the value `open` (a goal's Headline measure or Floor, a scenario's State `open: <what it waits on>`), that value is the Open point and carries no marker. Everywhere else the Open point stands in the place of the missing text. On a line of its own (a missing paragraph, or under a Label line with nothing after it), it is the marker line and the visible line above. In a field or a table cell, `Open point: …` is the field's or cell's text, and the marker goes right before it: inline in Markdown (`- **Background:** <!-- arc42:todo --> Open point: …`, `| <!-- arc42:todo --> Open point: … |`), on its own line above the field or table row in AsciiDoc (`// arc42:todo` above `Background:: Open point: …`).
- When a field, list item or paragraph keeps its own text and the Open point is a later line of it, the `Open point: …` line is that later line. In AsciiDoc the marker goes directly above it, inside the block; Asciidoctor drops a line comment without splitting the paragraph:

  ```asciidoc
  Background:: ISOBUS is the standard between tractors and implements.
  A real tractor terminal at the stand shows the implement's state.
  // arc42:todo
  Open point: link the ISOBUS parts once the hardware spec exists.
  ```
- When a later answer settles it, replace the marker and its line with the text.
- A bare `TODO`, `TBD`, `FIXME` or "N/A" without its marker is a placeholder and a warning (CR-BP-03): write the marker form instead.

## Write by the conventions

For every page a skill writes:

1. **Prose** follows the Writing guide in 1.4, or the defaults in `default-conventions.md` when there is none.
2. **Diagrams** use only classes of the unit's style file, or, in a Markdown unit without one, of the default `diagram-style.d2` in this folder. The style file is `diagram-style.d2` beside the 1.4 page (plain); under Antora it is the partial `modules/ROOT/partials/<name>` that the record's `diagram_style` names, in a subsystem the one its System documentation's record names. A new class is proposed in the style file and its legend row in the same change. The legend link stands under every diagram (`d2-practice.md`, the six musts); while the 1.4 it would link to is recorded `absent`, write none and hand off "`arc42-setup`: Revise, scaffold 1.4 with the Diagram guide".
   **While the unit's style is not decided** (CR-STY-16, CR-STY-33), `d2` and `tree` stop with a usage error. A skill that draws therefore probes at Orient: `d2 read-back` on a page of the unit (the state is the unit's) is read-only and prints a `style:` line first when the style is not decided or cannot be read. With that line, draw nothing in this run, write only what does not hang on a diagram, and add one hand-off item that quotes the message for its owner:
   - `the diagram style is not decided: …`: "`arc42-setup`: Revise, <message>";
   - `… the System documentation records no diagram style …`: "`arc42-setup` in <system>: Revise, <message>";
   - any other `the system's diagram style cannot be read: …`: "`user`: <message>", whose fix is the user's, such as naming `system_checkout`.

   When `d2` stops later on a page the probe could not cover, the same hand-off follows. A diagram is never written and taken back. A CLI that cannot run is different: then the source is still written (run-command fallback); here it would have no style file to include.
3. **Ids and links** follow the Writing guide. Every cross-reference is stored as *(document, page, anchor)* and rendered for the setup. Within one unit a link names the page relative to the linking page; under Antora it leaves the component out: `xref:<page>.adoc#<anchor>[…]` in the same module, `xref:<module>:<page>.adoc#<anchor>[…]` to another module of the unit's component, such as its ADR module (`xref:adr:0005-cache-prices.adoc#adr-05[ADR-05]`). Links between units:

| Setup | Within one repository | Across repositories |
|---|---|---|
| plain AsciiDoc | relative `xref:` / `link:` to the page and anchor | absolute forge URL on the default branch |
| plain Markdown | relative link `page.md#anchor` | absolute forge URL on the default branch |
| Antora | `xref:<component>:<module>:<page>.adoc#<anchor>[]`, module empty for `ROOT` | same |

Chapter anchors are the fixed English ids of the chapter map, whatever the document's language.

**An alias on a heading** (an old anchor kept after a rename, merge or split, or an existing id kept beside a fixed anchor) must render as an id, or links to it break:

- **Markdown:** each anchor on its own `<a id="…"></a>` line above the heading, the fixed one first.
- **AsciiDoc:** exactly one block anchor above the heading, the fixed one (`[[concept-retries]]`, or in the attribute line, `[#concept-retries.arc42-entry]`); an attribute line without an id may sit between. Every alias is an inline anchor at the start of the title: `=== [[concept-old]][[logging]]Retries`. Never write a second block anchor line: Asciidoctor renders only the last block anchor, so the fixed one disappears (CR-LNK-11). When you add the fixed anchor to a heading that already has a block anchor, move that id inline into the title.
- **Generated ids (AsciiDoc).** A section heading (`==` and deeper) with no explicit id has the id Asciidoctor generates from its title, unless `sectids` is unset; a page title (`= …`) has none, so it gets no inline id. When you first add the fixed anchor to such a heading, keep the generated id inline, always, without searching for links first (links from outside the repository cannot be searched): `idprefix`, then the title in lower case with its markup, typographic replacements (`--`, `(C)`) and every character other than a letter, digit, `_`, `-`, `.` or space removed, each run of spaces, `-` and `.` turned into one `idseparator`, no separator at the end (nor at the start when `idprefix` is empty); a second heading with the same id gets `idseparator` and `2`, `3`, …. Take each of `idprefix` and `idseparator` from the first of these that sets it (Antora's precedence): the playbook's `asciidoc.attributes` set hard (a plain value, Antora's default), then `antora.yml`'s `asciidoc.attributes` set hard, then the page header, then a value set soft (ending in `@`) in `antora.yml`, then one set soft in the playbook, else Asciidoctor's defaults `_` and `_`. On a plain Site only the page header and the defaults apply. Under `idprefix: ''` and `idseparator: '-'`, `== Quality Goals` becomes `[[section-quality-goals]]` above `== [[quality-goals]]Quality Goals`.
- **Table cells** (partners, nodes, terms): the aliases follow the fixed anchor in the cell.

## D2

Every diagram is D2 inside its page (one exception: `diagram-style.d2`). Write the syntax of the target D2 version in `d2-target.md`, never an older one.
After writing a diagram, run the run command's `d2 <page>` and fix every validate error before handing back.
**Diagrams are looked at.** Before the write message of a changed diagram, run `d2 preview <page> [--id <diagram-id>]`: it renders the before and after into `.arc42/sketch/` and prints the PNG's path and one change line per changed edge or shape. Read the PNG: the subject and the `key` edge are easy to find, nothing overlaps, no label is cut off. Fix what fails and render again. The write message links the PNG as "preview". When it prints `preview: not rendered (…)`, give the change lines it printed (`+ A → B: label`) in the write message instead, and rely on `d2 read-back` alone. Previews and every other file the tools write stay in the git-ignored `.arc42/`; never write a preview, a draft or a diff anywhere else.
In Markdown each `d2` fence carries the style pasted between `# arc42:style begin` and `# arc42:style end`; `d2` refreshes it.
**Adopted D2 files.** An adopted AsciiDoc page may draw a diagram from a D2 file through a Kroki block macro: `d2::partial$quality-tree.d2[svg]` under Antora, or a path relative to the page. To change that diagram, edit the file in place and leave the macro as it is; never move the diagram inline into the page. Kroki renders the file as it is, so the file carries its own style block, like a Markdown fence: `d2 <page>` formats and validates the file in place and writes or refreshes that block when the file uses a class of the style that it does not define (its findings point at the file's own lines); edit only the lines outside it. `d2 read-back <page>` and `d2 preview <page>` read it as the site renders it, by its position. Every new diagram is written inline.

## Tools through the run command

Every deterministic step (check, todos, place, changes, tree, d2, d2 preview, d2 read-back, q42, bridge verify) runs through the pinned `arc42-companion` CLI, with the command and fallback in `run-command.md`.
When no form of it runs, follow the fallback there: write the content anyway, say which steps were not validated, and give the install line. Without `place`, write the place line by hand as `<Page> › <section> — [path:line](…)`; without `changes`, the write message names each changed Entry and field in words, never as a source diff.

**Read the output as printed.** Run each subcommand on its own, without `--json` and without a pipe into another program (`grep`, `jq`, `python`, `head`): the CLI filters itself. `check` and `todos` take `--unit <folder>` and `--owner <skill>`, a repeated flag for several.

**The check in a writing skill** is `check --offline --unit <unit> --owner <your skill>`, run from the repository root ("Write and verify"). `--offline`: the skill verifies its own unit, and fetching other repositories is `arc42-check`'s job. `arc42-check` alone runs `check` without `--offline`, adding it only when the user asks.

## Subagents

A skill starts a subagent only for the background repository-evidence sweep of the quality skills and `arc42-constraints`, and in brownfield of `arc42-views`, `arc42-decisions` and `arc42-concepts`. Its brief is `evidence-sweep.md`, handed to a read-only general-purpose agent.
