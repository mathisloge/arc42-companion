---
name: arc42-stakeholders
description: Find, write and update the stakeholders of an arc42 document (chapter 1.3). Use when the user wants to discover who has a stake in the system, or to add, change, merge, split, remove or sharpen stakeholders and their expectations.
---

# arc42-stakeholders

Discovers, writes and maintains the Stakeholders of one Documentation unit in chapter 1.3: one row per role, with Concerns (what the role wants from the system) and Expectations (what it needs from the architecture documentation).

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking) bind every step here.

**Files this skill may touch:** the page holding 1.3; `arc42.yml` when the detection procedure ran; and, only after a merge, split, remove or a role's rename, the Serves cells of goal blocks in 1.2 and of further-goal blocks in chapter 10, nothing else in those chapters; after a *From subsystems* promotion the user accepted, the 1.3 of each subsystem in reach.

## Rules for every row

- **Roles, not people.** Every row is a role, team or organisation. When the user names a person ("Jane signs off payments"), ask what her job is and write that role ("Security officer").
- **Ask before names.** A personal name goes into a file only after the user's explicit yes to this question: "May I write <name> in the documentation? It may become public; a team handle is the default." Where one named person decides, suggest a deputy or rota in the same question. Email addresses are never written (CR-STK-03): offer a team handle instead.
- **Concerns vs Expectations.** Concerns are about the system ("search feels instant"). Expectations name documentation content, form or level of detail ("what runs where, how to restart it, what each alert means"). When an answer to the Expectations question is a Concern (it is about the system, not the documentation), move it to Concerns, say so, and ask again: "What does the <role> need *from the documentation*: which content, in what form, how detailed?"
- **Ids.** Lowercase kebab-case slug of the role, unique in the unit, anchor `sh-<id>`. An id once written is never renamed and, while it stands in the document, never given to another role. A removed role leaves the document with its id, and the id is free again.
- **One source.** The 1.3 table is the only record of stakeholders. The goal → stakeholder link lives only in the Serves cells of goals; the influence/interest grid lives only in the conversation.

The exact table forms, both formats, are in `references/form.md`.

## 0. Orient, without questions

Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4). Then read, through the chapter map:

- 1.1: the Why and Functions: who has the problem and who benefits are candidate roles.
- 1.3: its rows, its columns, whether it is in the strict form of `references/form.md`.
- 1.2 and chapter 10: every stakeholder id cited in a Serves cell. An id cited there but not defined in 1.3 is a **temporary id** (left by `arc42-quality-goals`); it becomes a permanent row in this run.
- Repository evidence from the classes in `references/stakeholder-classes.md`: `CODEOWNERS`, deployment and operations config, API clients, security and compliance files.
- Subsystem (`mode: subsystem`): the System documentation's 1.3, reached as `skill-behaviour.md` says.
- System documentation (`mode: system`): its subsystems, found as "From subsystems" step 1 of `skill-behaviour.md` says, and the *Subsystem stakeholders* table of each one in reach.

Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop. Then run "Resume first" for 1.3.

Pick the mode:

| Found | Mode |
|---|---|
| 1.3 Not yet written, or no rows | **Create** |
| 1.3 holds rows | **Update** |
| `mode: subsystem` | **Subsystem**, then Create or Update as above |
| no arc42 unit at all | none: 1.3 needs a unit. Hand off to `arc42-setup` and stop. |

When the detection procedure ran, its one proposal ("Single-repo documentation (assumed) in …") is a message of its own, before your first message (`skill-behaviour.md`, Detection procedure).

Then load the glossary as `skill-behaviour.md` "Load the glossary" says. Role names are defined in 1.3, so Capture never collects them; a role name that conflicts with chapter 12 (an Avoid word, or a term with another meaning) is settled through Capture before 1.3 is written with it.

**Done when** the Why is found, the Open points of 1.3 were offered (or none exist), the mode is chosen, every temporary id is listed, every candidate role has a source, and the glossary is loaded (or its fallback is planned).

## Create

### 1. Propose a candidate table

Your first message is the candidate table, before any question: walk the classes in `references/stakeholder-classes.md`, add every temporary id, and give each candidate its source (file and fact, "standard class", or "temporary id from 1.2"). Ask: "Keep, drop or change each." The table is a numbered round (`skill-behaviour.md`, Message rules): at most 7 rows per message, each source a link, a longer list split into parts headed "Part <n> of <m>".

> From your repository I propose these candidates. Keep, drop or change each:
>
> | # | Role | From |
> |---|---|---|
> | 1 | End user (shopper) | standard class |
> | 2 | Ops team | `k8s/`, `CODEOWNERS` `@shop/ops` |
> | 3 | Payment provider | `src/payment/client.ts` |
> | 4 | Security officer | `SECURITY.md` |

In a System documentation with subsystems in reach, run *From subsystems* (below) right after this step.

**Done when** the user kept, dropped or changed every candidate.

### 2. Catch missing roles

One numbered round of the six who questions in `references/stakeholder-classes.md` (know, be convinced, work with, need the documentation, decide, **could block**), each with a proposed answer from the evidence. "Who could block a release?" is always asked: outside parties (auditors, assessors, regulators) usually surface only there. Last, ask "Who else?" for the roles named so far, until no new role comes up. Add each new role to the table. When 1.1 names a group that has the problem or benefits from the system, propose it as a role here.

**Done when** all six questions are answered, "Who else?" brought no new role, and every role named is confirmed or dropped.

### 3. Columns

One numbered round, once for the unit: Contact (propose it on when the repository has team handles, e.g. in `CODEOWNERS`) and Major stakeholders either as the Approval relevance column or as the Major stakeholders line (propose the line). A subsystem has neither Approval relevance nor the line.

**Neither.** When the user declines both forms, accept it and go on: the first write puts an Open point in the line's place (`references/form.md`, section 2), "Open point: Major stakeholders are not named yet." (`label:open-point.lead`, in the unit's language). Roles are then refined in the order the user names, and the closing pass does not ask which roles are major. 1.3 still records no Major stakeholders, so CR-STK-06 stays (info) and `arc42-check` skips CR-QG-06.

**Done when** both are answered.

### 4. Refine and write one role at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`. Take the roles in the order the user names, likely Major stakeholders first (with neither form, only the user's order). The **Refinement order** of a role, one stage per message:

1. **Name** of the role. It fixes the id, and an id is never renamed once written, so settle it first. Question: "What should the role <role> be called?"
2. **Description**: the clause after the colon in the Role cell, what the role does in relation to the system: `Operator: runs the machine at an event, without a technical background`. It names a role, not a person, and does not restate the name. Question: "What does <role> do with the system?"
3. **People**: this checks the role; it does not collect data. Question: "Who fills the role <role> today?"
   - Nobody: the role may be invented, so propose dropping it, unless someone speaks for it (a product manager for future customers, a regulator for the public). Then that surrogate is named in the description.
   - Two people with different concerns: propose a split into two roles.
   - A personal name goes into Contact only by the name rule above, with a deputy where one named person decides; a team handle is the default.
4. **Concerns**: what the role wants from the system, from the evidence and the answers so far. Question: "What does <role> want from the system?"
5. **Expectations**: content, form and level of detail of documentation (see Rules). Question: "Which documentation does <role> need, in what form and detail?"
6. **Approval relevance**, when the unit uses the column. Question: "Must <role> approve the architecture?"

After the last stage, go to "Write and verify" for this role, then start the next role.

**Generic answers.** Expectations such as "the usual architecture docs" or "good, up-to-date documentation", or Concerns such as "that everything works" or "that everything is compliant", fit any role of any system. Challenge it once, as `skill-behaviour.md` says, naming what is missing (which content, in what form, how detailed; what the role wants from this system) with a concrete proposal: "'The usual architecture docs' fits any team. What does the dev team look up? I propose: the building blocks, the payment interface and the decisions behind them." When the user still has no fact, the cell holds an Open point (`skill-behaviour.md`, Open point), so CR-STK-02 still finds the cell filled.

**Done when** every confirmed role has an id, Role with description, Concerns and Expectations (each as text or an Open point) that pass the anti-patterns below, each was written on its own, and every temporary id has a row.

### 5. Closing pass

One numbered round: roles that overlap or should be merged or split now that all are written; with the Major stakeholders line, which roles are major (propose from influence and interest); with neither form (step 3), not asked. Then print the hand-off list.

**Done when** every item is answered and its change written.

## Update

Read the user's request as one or more of these operations; when the request is open ("review my stakeholders"), run **sharpen**. In a System documentation with subsystems in reach, run *From subsystems* (below) before the first operation. When 1.3 is not in the strict form, run sharpen first: every write leaves 1.3 in the strict form.

| Operation | Rule |
|---|---|
| add | Create steps 1, 2 and 4 for the new role. |
| edit | One stage changes; the id stays; the stages after it are asked again. A new role name also becomes the link text of every Serves cell and of the Major stakeholders line that link the role, in the same write. |
| merge | The merged role keeps the id of the old role whose name it keeps; otherwise it gets a new slug. Every Serves cell citing an old id is re-pointed to it, with the merged role's name as link text, in the same write. |
| split | New roles get new slugs. One numbered round proposes, for each goal citing the old id, which new role or roles it serves; the Serves cells change in the same write. |
| remove | For each goal citing the role, the user picks a replacement role or drops the id from Serves. A goal that would be left with no Serves keeps the role: the removal stays blocked and the goal goes into the hand-off for `arc42-quality-goals`. |
| sharpen | When 1.3 is not in the strict form, first one write that only restructures it: columns mapped, ids proposed, no wording changed. Then run the eight questions of `references/companion/no-boilerplate.md` on the table, and refine each row along the Refinement order of Create step 4, one row at a time, quoting its current cells and each sentence a question flagged on every stage, with a proposed rewrite where an anti-pattern sits. End with the closing pass of Create step 5. |

**Anti-patterns** (fix each on its stage, with a proposal):

| Anti-pattern | Fix |
|---|---|
| No ids, or columns not in the strict form | Map the columns ("Expects of the machine" → Concerns, "Expects of the docs" → Expectations), propose an id per row. |
| Name-only row | Ask the role behind the name; the name moves to Contact only with the user's yes. |
| Role cell without a description, or one that restates the name or describes a person | Propose what the role does in relation to the system. |
| Buzzword or empty Expectations ("good docs", "everything") | Propose concrete content, form and level of detail. |
| A Concern in Expectations | Move it to Concerns; ask the documentation question. |
| Developers-only table | Walk the classes in `references/stakeholder-classes.md` and the who questions for the missing roles. |
| Copied contact list | One row per role; the people become team handles or go. |
| Temporary id from `arc42-quality-goals` | Write its row, making the id permanent. |
| No Major stakeholders recorded (System or Single-repo documentation) | Ask which roles are major (Create steps 3 and 5). |
| Influence/interest grid anywhere in 1.3 | Remove it; for one on another page, name the page in the hand-off. |

Keep what is already right; a rewrite changes the words only where an anti-pattern sits.

**Done when** every requested operation is drafted, and after a sharpen every row passes every anti-pattern or the user declined the rewrite.

## Subsystem

As Create and Update, with two tables (`references/form.md`, section 3):

- **System stakeholders:** for each role of the System documentation's 1.3 that matters to this subsystem, a reference row: the link to the system's `sh-<id>` anchor and only what is specific here (Concerns here, Expectations here). Propose these from the system's table first.
- **Subsystem stakeholders:** this subsystem's own roles and its sibling subsystem teams. Never redefine an id the system defines (CR-STK-05).
- A role that looks system-wide (it would matter to every subsystem) goes into the hand-off for the System documentation; write it here only if the user wants it now.
- When the System documentation cannot be reached, say so, ask the user for the system ids to reference, and note that their links stay unverified (CR-LNK-08).

**Done when** every system role the user named relevant is referenced with at least one cell filled, and every own role passes the Create done condition.

## From subsystems (System documentation)

Follow "From subsystems" in `skill-behaviour.md` (ADR 0022). Run in a System documentation with subsystems in reach:

- **Candidates:** each role that two or more subsystems define in their own *Subsystem stakeholders* table (`references/form.md` section 3), quoting each row with its source (unit, page, line). The same id, or the same role under another id or name, counts. A role the system's 1.3 already defines, while a subsystem in reach still has its own row, is a candidate for the replacement only.
- **Promote:** the role is refined in Create step 4, along its Refinement order, and written in the system's 1.3. Propose the id the subsystems share; when their ids differ, propose one and name the others. The system row's Concerns and Expectations hold what holds in every subsystem, or for the system as a whole; what only one subsystem names stays in that subsystem's reference row.
- **Replace each copy, in the same write:** in each subsystem in reach that defined the role, remove its row from *Subsystem stakeholders* and add a row to its *System stakeholders* table that links the system's `sh-<id>`, keeping only the Concerns and Expectations that are local to that subsystem (Concerns here, Expectations here). What the system row now says is not restated. When the subsystem's id differs from the system's, the links to its old `sh-` anchor in that subsystem go into the hand-off for their page owners.
- Each subsystem out of reach, with the promoted role, goes into the hand-off.

> 1. `payment-ops` is defined in Ordering (`docs/ordering/01-introduction-and-goals.md:41`: "Payment operations: settles card payments each night") and in Payment (`docs/payment/01-introduction-and-goals.md:38`: "Payment operations: handles chargebacks and refunds"). Ordering names settlement, Payment names chargebacks. Promote it?

**Done when** the *From subsystems* round of `skill-behaviour.md` is done, and no subsystem in reach still defines a promoted role's id in its own table unless the user declined its replacement (CR-STK-05).

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the strict form of `references/form.md`, for each change to 1.3: one role, the restructure, or a closing-pass change. Your own parts:

- **Draft:** include the Serves cell changes of any merge, split or remove.
- **Check:** also for each subsystem a *From subsystems* replacement changed. A CR-QG-05 owned by `arc42-stakeholders` means 1.3 lacks the cited role: add it. A CR-QG-05 owned by `arc42-quality-goals` is a likely typo in a Serves cell ("did you mean …?"): leave the cell and hand it off. CR-STK-06 is expected until the closing pass records the Major stakeholders, and stays when the user declined both forms (step 3).

**Done when**, per write, besides the shared conditions: no CR-STK finding of any severity is left, and no personal name is written without the user's yes.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-stakeholders` in the System documentation: roles that look system-wide, when run in a Subsystem documentation.
- `arc42-stakeholders` in <subsystem>: for each subsystem out of reach, or whose replacement the user declined, the promoted roles whose own row it should replace with a link, when run in the System documentation.
- `arc42-constraints`: next by default.
- `arc42-quality-goals`: when the Major stakeholders are new or changed, or no 1.2 exists yet; each goal whose stakeholder removal stayed blocked; and each Serves id that CR-QG-05 calls a likely typo, with the id it names.
- `user (chapter N)`, or `user` on a page outside every chapter: an influence/interest grid found outside 1.3.
