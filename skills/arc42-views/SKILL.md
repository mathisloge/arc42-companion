---
name: arc42-views
description: Settle, write and draw the views of an arc42 document: the context, building blocks, runtime scenarios and deployment (chapters 3, 5, 6 and 7) and their architecture diagrams. Use when the user talks about the context or scope, communication partners, building blocks or components, runtime or sequence diagrams, deployment, or brings a sketch, a whiteboard photo or a description of the architecture. Rules many blocks follow belong to arc42-concepts; choices among options to arc42-decisions.
---

# arc42-views

Draws and writes the **View chapters** of one Documentation unit: Context and Scope (3), Building Block View (5), Runtime View (6) and Deployment View (7), with their D2 diagrams. The architect's picture comes first. The skill transcribes it, settles the **structure** of the scope the architect names, then refines one element at a time, and closes with one question whether the structure changed.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking, refine one Entry at a time) bind every step here. Then read, before the first diagram:

- `references/companion/sketch-intake.md`: how to take the sketch or description (step 1, step 2.1);
- `references/companion/d2-practice.md`: how to draw, the loop and the self-check (step 2, every diagram you write);
- `references/companion/no-boilerplate.md`: the eight review questions (before every write).

**Files this skill may touch:** the pages of chapters 3, 5, 6 and 7 of the unit; their Diagram bridge SVGs (written by the `d2` subcommand); `arc42.yml` when the detection procedure ran; in a System documentation, on the user's yes to its item, chapters 3, 5, 6 and 7 of a subsystem in reach after a rename or promotion ("Subsystems and Shared elements", "From subsystems"). Chapter 12 rows come only from `arc42-glossary` Capture. The style file and its legend are `arc42-setup`'s: propose a missing class with its legend row in the hand-off, and draw with the nearest existing class until it exists.

## Chapters and their reference files

Each View chapter has one reference file with its form (both formats), its Entry, its **Refinement order**, its Structure round questions and its done-condition. Load a file only when its chapter is touched; a session that zooms from the context into the blocks loads both.

| Chapter | Entry | Reference |
|---|---|---|
| 3 Context and Scope | Interface | `references/context.md` |
| 5 Building Block View | Building block | `references/building-blocks.md` |
| 6 Runtime View | Runtime scenario | `references/runtime.md` |
| 7 Deployment View | Deployment node | `references/deployment.md` |

## Scope and keys

- **Scope.** Every session works over the scope the architect names: the whole system, or one part with its own boundary and partners. There is no top-down or bottom-up mode; follow the element the architect names.
- **One key space per unit** across chapters 3, 5, 6 and 7. A key is the element's anchor without its prefix (`payment` for `bb-payment`, `payment-provider` for `cp-payment-provider`); only a port keeps the prefix, `if-card-payment`; the same element has the same key, label and class in every view and diagram. Keys are short kebab-case words from the glossary term. Before you propose a new key, look it up in the other View chapters and reuse it.
- **Anchors are forever.** An element renamed, merged or split keeps its old anchor as an alias beside the new one, fixed anchor first: in a table cell after the fixed anchor, on a heading as "An alias on a heading" in `skill-behaviour.md` says (in AsciiDoc inline at the start of the title, never a second block anchor line). Re-parenting keeps key and anchor.
- **Interfaces.** An interface has a name, a home row and one **starter**, the side that starts the interaction. Name and starter are the architect's answers; an existing arrow is evidence you quote, never the answer. The starter alone decides the arrow in every view.
- **Labels by key.** Every heading, column header, field name and the Notation line is a Label (`label:context.partner`, `label:diagram.notation`), resolved as `skill-behaviour.md` says.

## 0. Orient, without questions

1. Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4 with its Diagram guide and legend).
2. Run "The Why gate": without the Why in 1.1, hand off to `arc42-purpose` and stop. Start no sweep before the gate passed.
3. **Probe the style.** Through the run command, run `d2 read-back <chapter 1 page>`: the style is the unit's, so any page tells. When the output starts with a `style:` line, `d2` would stop on every diagram, and a View chapter's Entries hang on its diagram. End the run here: change no file, ask nothing, and print the hand-off with that item alone, on its own line: the line's message quoted for its owner (`skill-behaviour.md`, Write by the conventions). Other hand-off items wait for the next run.
4. Through the chapter map, read 1.1, 1.2, 1.3, chapter 2, chapters 3, 5, 6 and 7 (their diagrams, Entries, anchors and keys), chapter 9 and chapter 12. In a Subsystem documentation, also read the System documentation's chapters 3, 5 and 7, reached as `skill-behaviour.md` says.
5. **Brownfield** (the repository holds code beyond the documentation): start the background evidence sweep of `references/companion/evidence-sweep.md` with its category 8. Hold its results back until the architect's intake is on the table (step 2.4); it is never the intake.
6. Run "Resume first" for chapters 3, 5, 6 and 7. Then load the glossary as "Load the glossary" says.
7. Choose the mode for the chapter the user names (ask which, proposing the first View chapter that is Not yet written, when they named none):

   | Found | Mode |
   |---|---|
   | no arc42 unit at all | none: hand off to `arc42-setup` and stop |
   | the chapter map records the chapter `absent` | none: write nothing into it (`skill-behaviour.md`, Nothing into an `absent` chapter); hand off "`arc42-setup`: Revise, scaffold chapter N" with what you would have written |
   | the chapter is Not yet written, or holds no Entry | **Create** (steps 1–4) |
   | the chapter holds Entries in its strict form | **Update**; a table in its former form first goes through "A former table" ("Update and Sharpen") |
   | the chapter is written but not in its strict form (CR-SET-06) | **Update**, restructure first ("Update and Sharpen", A chapter not in its strict form) |

**Done when** the Why is found and the probe printed no `style:` line (with one, the run ended at step 3), the Open points of chapters 3, 5, 6 and 7 were offered (or none exist), the mode and the chapter are chosen, the keys already used in the unit are known, the glossary is loaded (or its fallback is planned), and in brownfield the sweep is running (or its fallback is planned).

## 1. Intake, architect first

Your first content message asks for the architect's picture, in the words of `sketch-intake.md`, and carries no draft of your own:

> Do you have a sketch, a photo or a short description? Any of them works.

When the detection proposal of Orient is pending, it may share this message.

- For prose, add the light prompt of `sketch-intake.md`: the parts, one line on each part's job, who talks to whom, and who starts it.
- When the architect has no picture and asks you to propose, offer **two or three contrasting options**, each with its trade-off and its source (1.1, chapter 2, the architect's words), and let the architect pick or mix. The pick becomes the input. One draft alone is never the answer.
- Repository evidence, the sweep and existing diagrams of other chapters wait until step 2.

**Done when** the architect gave a sketch, a description or answers, or picked one of your options.

## 2. Structure round

In a System documentation, run "From subsystems" (below) before the first Structure round of chapter 3, 5 or 7 in the session; its promoted elements join this round.

Up to four messages over the scope, in this order, each one numbered round with your proposal on every item ("Size of a round" in `skill-behaviour.md`); a message with nothing to ask is skipped. The chapter's reference file names the questions of messages 2–4. All four work on **one unstaged page**: the transcription is written once, each answer is applied to the same page right away, so the editor always shows the current state, and the structure ends in one Write review (item 5). For chapter 6 the round transcribes into a candidate list and writes nothing: each scenario's diagram is written at its Sequence stage.

1. **Transcribe**, in four sub-steps:
   1. **Check the page:** run step 1 of "Write review" in `skill-behaviour.md` on it.
   2. **Write the diagram:** turn the input into the view's D2 diagram by `d2-practice.md` and write it into the page, unstaged (it removes the chapter's `arc42:not-yet-written` marker and line). An option the architect picked in step 1 counts as their input. Transcribe faithfully: a line drawn without an arrowhead is `--`, a line without words has no label, a box without a job has only its name; each is fixed in the page only after the architect answered.
   3. **Validate:** run the loop of `d2-practice.md` section 9: `d2 <page>` and fix every `d2:` and `d2 warning:` line, `d2 read-back <page> --id <diagram-id>`, then `d2 preview <page> --id <diagram-id>` and read its PNG before you ask.
   4. **Ask the read-back round:** a numbered round of the read-back. Its heading says the diagram is written and not staged yet, then the counts, then one item per edge in the read-back's wording (`Customer → Shop: "places orders"`), the readings you are unsure of first, then the preview linked. An unlabelled box or arrow, or an arrow without a head, is a question with your proposal for its label or direction; a line that may be the answer to another one is asked as that, and an answer gets no arrow. Propose each shape's name and job from the architect's words in the same round, as the diagram will read them: "**Accounting system**, which keeps the club's bookkeeping"; its key and D2 label stay in the page.

   When the architect rejects the transcription as a whole, run `git restore` on the page (with the Diagram bridge, its SVG too), and ask for the corrected input.
2. **The whole:** what is missing, and why this split (the chapter's questions). For chapter 3 also each interface's name and starter, one item per partner; for chapter 5 the blocks behind each port.
3. **Selection** (chapter 6, and the environments of chapter 7): candidates, each with its source; the architect picks a few by a named criterion.
4. **Brownfield differences:** each difference between the architect's structure and the sweep's evidence, with its file or folder, and the question which one is the intended state. Name a module the structure lacks; never add or drop it silently.
5. **One Write review of the structure.** With every answer of messages 1–4 applied, add every Entry's anchor and name (the chapter's reference file says which) and draw the named interfaces as ports, run the `d2` loop again, and take the page through steps 3 and 4 of "Write review": the write message with the Change summary and the preview, and one yes that stages it. This comes before any element stage, so keys stay stable across chapters. A place in the whole the architect cannot name yet is an **Open point** (`skill-behaviour.md`, Gaps stay visible), never an invented parent, sibling or partner.

**Workspace fallback** (step 1 of "Write review" says when): the transcription and every answer go into the page's copy under `.arc42/proposed/`, every tool runs on the copy (`d2 <copy>`, `d2 read-back <copy>`, `d2 preview <copy> --before <page>`, `changes <page> --proposed <copy>`), and the page is written only on the yes of item 5. A rejected transcription deletes the copy; the page was never touched.

**Done when** every edge of the read-back is confirmed or corrected, every message of the round is answered or was skipped, and the structure's Write review ended in a yes that staged the page with its diagram and the Entries' anchors (for chapter 6: the selection and its RS ids are settled).

## 3. Element refinement

Follow "Refine one Entry at a time" in `skill-behaviour.md` along the chapter's Refinement order. Propose the order: the elements with the most edges first (chapter 6: the selection's order); the architect may name another. One message asks one stage of one element:

> **What does Payment provider send over Card payment, replies and callbacks included?**
> Interface 2 of 3 · step 1 of 2: Input, then Output · Context and Scope › Business Context › Card payment — [docs/03-context-and-scope.md:18](/work/shop/docs/03-context-and-scope.md#L18)
>
> ➡️ Payment results (paid, declined, cancelled), one per payment, sent by the provider's webhook
>
> Source: the arrow of your sketch you confirmed as the answer to "requests card payment".
>
> **Yes**, or say what the provider sends instead.

After an element's last stage, go to "Write and verify" for that element, then start the next. Findings of the check on elements whose turn has not come (for example CR-VIEW-14 on an interface whose Input is still empty) are expected until their turn.

**Generic answers.** A Responsibility such as "handles the business logic", a *Why this split* such as "separation of concerns", a node Why such as "for scalability", or an Input such as "data" fails the swap test. Challenge it once, as `skill-behaviour.md` says, naming what is missing, with a concrete proposal from the architect's own words or the confirmed evidence:

> That sentence would fit any block of any shop. What does Ordering decide that no other block does?
>
> ➡️ Takes orders, tracks their state and confirms them to the customer.
>
> **Yes**, or say what Ordering decides.

When the architect still has no fact, the stage becomes an Open point in its cell or field. Never ask the same stage a third time, and never write the generic answer.

**Done when** every element of the scope passed its last stage and was written, holding an Open point for each stage the architect could not answer, or the architect dropped it.

## 4. Closing pass

One numbered round:

1. The consistency of chapters 3, 5, 6 and 7 on the scope: run the check, list every CR-VIEW finding of the scope, each with your proposed fix. When chapter 5 holds a *Code* field, run it with `check --code` and put each folder CR-VIEW-11 lists to the architect as a brownfield difference (Structure round item 4), never mapped silently.
2. One question, asked once: "Did refining the elements change the structure?" Yes reopens the Structure round for that part only (one move, "Changing a written structure"); no closes the scope.

Then print the hand-off list.

**Done when** every finding of item 1 is fixed or declined, the question was asked once and answered, and the hand-off list is printed.

## Update and Sharpen

Read the request as one or more operations; an open request ("review the context", "improve chapter 5", or no operation named) is **sharpen**.

**A chapter not in its strict form** (CR-SET-06). "Restructure first" in `skill-behaviour.md` applies, mapped as the sharpen row below says. After the restructure, perform the operation that was asked for (an edit, a move, a removal, a new element), and only that: the Structure round on the existing structure and the refinement of every Entry run only for an open request.

> **Chapter 3 restructured into the interface table, not staged yet**
> Context and Scope › Warehouse — [docs/03-context-and-scope.md:6](/work/shop/docs/03-context-and-scope.md#L6)
> 3 added · 3 reworded
> - Added: Communication partner Warehouse: shipments · pick lists · [docs/03-context-and-scope.md:6](/work/shop/docs/03-context-and-scope.md#L6)
> - Added: Communication partner Payment provider: payment results · card payment requests · [docs/03-context-and-scope.md:7](/work/shop/docs/03-context-and-scope.md#L7)
> - Added: Communication partner Customer: orders · order status · [docs/03-context-and-scope.md:8](/work/shop/docs/03-context-and-scope.md#L8)
>
> Removed or reworded
> - Warehouse: shipments in, pick lists out. · :4
> - Payment provider: payment results in, card payment requests out. · :5
> - Customer: orders in, order status out. · :6
>
> The check cannot read chapter 3 before this (CR-SET-06); no wording changed.
>
> Review it in the diff view. **Yes** stages it, **no** undoes it.

Your own words in this write message are at most one sentence, the one above the close: why this write comes first, copied from the example in the unit's language. A restructure that keeps every word still shows each row as added and its old line as reworded. The operation that was asked for and the check both come after the yes, in the next message.

| Operation | Rule |
|---|---|
| review the whole view ("draw the context" on a written chapter) | the Structure round, with the written structure as its intake; then the elements it changed |
| move | one named move per turn ("Changing a written structure") |
| edit | one stage of one Entry changes; ask again every stage after it |
| add | an element joins through a short Structure round (transcribe, place it, write its anchor), then its stages |
| remove | only on request; its anchor stays as an alias on the element that takes over its role, or the architect confirms that no link points at it |
| sharpen | a chapter not in its strict form is first restructured in one write that changes no wording (rows into the interface or node table, what the text does not say left empty, block entries under their headings, fixed anchors added beside existing ones, on a heading as "An alias on a heading" in `skill-behaviour.md` says). Existing diagrams in another notation stay; convert one to D2 only when its content must change and the architect agrees. Then run the Structure round with the existing structure as its intake, and refine each Entry along its Refinement order, quoting its current text and each sentence the eight questions of `no-boilerplate.md` flag |

**A former table** (CR-VIEW-14): a chapter 3 table without `label:context.started-by`, or an *Interfaces* table with `label:interfaces.from` and `label:interfaces.to`. The first run that writes into such a chapter changes it, whatever the request; a chapter the run does not touch keeps its table.

1. **Move the columns**, in one write that changes no wording and no diagram, as for a chapter not in its strict form. Started by stays empty in every row. In the *Interfaces* table, With takes both block links, because From named the block that sends, not the one that starts. CR-VIEW-14 on these rows is expected until item 2.
2. **Ask what is missing**, as a Structure round on the existing structure: each interface's name and starter, one item per partner or row, each starter proposed for a reason other than the old arrow or the From column, which may only show the data, or asked openly when there is none ("The old table names Booking first. Who makes the first move, Booking or Notification?"); which data belongs to which interface, when a partner has several; and the blocks behind each new port. A name that is data or a direction is challenged once; an interface that gets a new name keeps its old `if-` anchor as an alias.
3. **Redraw in the same round:** the diagrams of chapters 3 and 5 get their ports and one arrow per interface, and a block's `cp-` links become `if-` links; both pages are files of the round's one Write review. The names come from chapter 3, so when chapter 5 is touched while chapter 3 still has its former table, chapter 3 goes first. A chapter not in its strict form stays as it is and goes into the hand-off.

Then perform the operation that was asked for.

**Anti-patterns** (judgement, so fix each on its stage with a proposal): a Responsibility that lists classes or restates the name; prose that walks through the diagram's edges; a whitebox without *Why this split*; every block refined to the same depth; a runtime scenario for every use case; a deployment table that copies the IaC files; a partner that is part of the system; one interface per direction; an interface named after its data.

**Done when** a chapter not in its strict form was restructured before any operation in it, or, its restructure declined, holds no write of this run and the architect was told why; no chapter the run wrote holds a former table, and each starter in it is the architect's answer or an Open point; every requested operation is written; and after a sharpen every Entry passed its stages or the architect declined the rewrite.

## Changing a written structure

One named move per turn: **zoom in** (a block into its own whitebox), **zoom out** (the scope's parent), **sideways** (a neighbour of the same level), **re-parent**, **merge**, **split** or **rename**.

- Each move is written unstaged and goes through one Write review (`skill-behaviour.md`): run the loop of `d2-practice.md` section 9 on every diagram it changes, read each preview PNG and fix what fails before you send the write message, then link the preview in it beside the Change summary.
- Merge, split and rename happen only on request; the old anchor stays as an alias on the surviving element.
- Only the stages a move affects are reopened (`skill-behaviour.md`, reopen rule).
- A Shared element is renamed only at its home ("Subsystems and Shared elements").

**Done when** the move is written in every View chapter and diagram of the unit that shows the element, and its reopened stages are settled.

## Subsystems and Shared elements

A Shared element (a subsystem, an external partner, an interface between them, a shared node) has one home in the System documentation:

| Shared element | Home | Home name |
|---|---|---|
| subsystem | its level-1 entry in the system's chapter 5 (`bb-<key>`) | the entry's heading |
| Communication partner | its row in the system's chapter 3 (`cp-<key>`) | the Partner cell |
| interface | its `if-<key>` in the system's chapter 3 Interface cell, or in the level-1 *Interfaces* table | the Interface cell |
| shared node | its row in the system's chapter 7 (`node-<key>`) | the Node cell |

**Same name** means exactly the home name, case included: `Payment provider`, never `payment provider` or `PSP`. The check compares after removing markup and collapsing spaces, and a shape label by its first line (CR-VIEW-01, an error).

**In a Subsystem documentation:**

- Every Shared element the subsystem shows uses the home's key and name. A row's link to the home has the home name as its text (`[Payment provider](…/03-context-and-scope.md#cp-payment-provider)`); a shape or port with the home's key has the home name as its label's first line (`payment-provider: "Payment provider\nsettles card payments"`, `if-card-payment: "Card payment"`). When the architect names a known element differently ("the PSP"), propose the home's name and key in the same message, quoting the home's line.
- Never define a `cp-`, `if-` or `node-` anchor whose key has a home: link the home instead. The data that crosses an interface stays at its home: a subsystem row whose Interface cell links the home leaves Input and Output empty. Its Started by agrees with the home, with this subsystem in the system's place.
- A partner or interface the system does not hold yet gets its own `cp-` or `if-` anchor in chapter 3 and goes into the hand-off for `arc42-views` in the System documentation. CR-VIEW-02 (a warning) is expected until the system adopts it.
- A rename of a Shared element asked for here goes into that hand-off: "Rename `payment-provider` to `card-acquirer`, name *Card acquirer*, at its home." Nothing is renamed in the subsystem.

**Rename at the home** (System documentation). A rename of a Shared element is one move ("Changing a written structure"). The same turn holds:

1. the change list: the new fixed anchor first, the old one kept beside it as an alias at the home, and every shape, port, link target and text, name after `via`, Started by and With cell in the system that shows it;
2. the write of the system's pages, in the turn's one Write review;
3. for each subsystem in reach that shows the element (in reach as `skill-behaviour.md`, From subsystems, step 1 says), its own numbered item with the change to its chapters 3, 5, 6 and 7, a file of the same write: link targets to the new anchor, link texts, shape and port labels, names after `via` and Started by cells to the new name. The user can decline each item; a declined item goes into the hand-off;
4. one hand-off line per subsystem out of reach: "`arc42-views` in Payment: rename `payment-provider` to `card-acquirer`, name *Card acquirer*, in chapter 3."

A subsystem renamed at its level-1 entry also changes its title (on a plain Site the level-1 heading of its navigation page, `README.<ext>`; under Antora the `title` in `antora.yml`), which is not yours: hand it to `arc42-setup` in that subsystem with the new name.

**Done when**, after a rename at the home or a write in a Subsystem documentation, the check from the repository root reports no CR-VIEW-01 for any unit in reach (the system and every subsystem whose item the user accepted), or each remaining finding sits in a subsystem whose item the user declined and is in the hand-off.

## From subsystems

Run in a System documentation, follow "From subsystems" in `skill-behaviour.md`, once per session, right before the Structure round of chapter 3, 5 or 7 (the first of them the session touches). It finds the subsystems and which are in reach; this section names the candidates and what replaces a subsystem's copy. The one round lists the candidates of all three chapters.

| Chapter | Candidate | Counts when |
|---|---|---|
| 5 | a subsystem not yet at level 1 | one subsystem in reach has no level-1 entry linking down to it |
| 3, or 5 for an interface between two subsystems | a Communication partner or interface a subsystem defines with its own `cp-` or `if-` anchor | **one** subsystem defines it and the system has no home for it (CR-VIEW-02 lists them); a partner only one subsystem knows still gets its home |
| 7 | a deployment node | two or more subsystems in reach show it with their own `node-` anchor |

- **Same item:** the same key, or the same thing under different keys or names (`psp` and `payment-provider`). Name both, and propose one key and one name; the system's existing key wins.
- Each candidate quotes its source (unit, page, line) and its definition, and proposes promote or leave:

  > 1. `fraud-scoring` is defined in Ordering (`docs/ordering/03-context-and-scope.md:18`: "Fraud scoring | risk scores | order details") and in no other subsystem. The system's chapter 3 has no such partner. Promote it?

- **Promote** writes the home in the system: a level-1 entry with its down-link (chapter 5), an interface row with its partner, port and edge (chapter 3), an interface between two subsystems as a row of the level-1 *Interfaces* table with its edge (chapter 5), a node row (chapter 7). It then joins the Structure round as an Entry of the scope, and its stages are refined in their turn.
- **Replace the copies, in the same write:** for each subsystem in reach that defined it, one numbered item: its own row's anchor becomes a link to the home with the home name as text; its links to its own anchor point at the home; its shapes and ports keep the key and take the home name as label; Input, Output or Data written at the home are no longer restated. Its own anchor does not stay as an alias, because an anchor whose key has a home is CR-VIEW-01. The link goes into the same write as the home's anchor (the structure's Write review, a promoted interface's `if-` anchor included); the subsystem's Input, Output or Data cells keep their text until the home's own stages are written, and are emptied in that element's write, because the Interface cell already links the home.
- Subsystems out of reach go into the hand-off: "`arc42-views` in Payment: replace the own `cp-fraud-scoring` row with a link to the system's home."

**Done when** every candidate was promoted or left, every promoted element has one home in the system, and every subsystem copy was replaced in the same write, declined, or its subsystem is in the hand-off.

## Diagrams

- **One diagram per scope:** the context, each whitebox, each runtime scenario, the reference deployment and each environment whose structure differs; beside them, optionally, the technical context diagram in 3.2 (`references/context.md`). Draw only elements with an anchor in the unit or a home link; a block of another level or a partner's inner part is not drawn.
- Every diagram follows `d2-practice.md` (the six musts, classes of the unit's style file only) and has the Notation line under it: `label:diagram.notation`, a colon, a link to 1.4 (`section-documentation-conventions`; in a subsystem, the system's 1.4). An edge label carries a technology in parentheses only when the architect named it or confirmed it from evidence; otherwise the verb phrase stands alone.
- **Named interfaces** show in every view that crosses them: as a port in chapters 3 and 5, after `via` in the label between ordinary blocks and in chapters 6 and 7 (`d2-practice.md` section 3), always with the name of the interface's row.
- **An annotation points at a fact the page's text states.** When the architect asks for one, find that sentence, field or cell first. When no text on the page holds the fact, propose where it goes in the same message, and write text and annotation in one write.
- **No 1.4, no Notation line.** When the chapter map records that 1.4 `absent` (in a subsystem, the System documentation's 1.4), write no Notation line: its link would have no target, and nothing goes into an `absent` section (`skill-behaviour.md`, Nothing into an `absent` chapter). Add one hand-off item for the whole run instead: "`arc42-setup`: Revise, scaffold 1.4 with the Diagram guide"; in a subsystem "`arc42-setup` in the System documentation: Revise, scaffold 1.4 with the Diagram guide". A 1.4 that is mapped keeps the line, also while it is Not yet written or Not applicable.
- **Diagram bridge** (`diagram_bridge: true`): wrap the diagram in the markers below; write `begin id=<diagram-id>` without `src=`, and the `d2` subcommand adds the hash and renders `diagrams/<diagram-id>.svg`, a file of the same write. A caption line stands above `arc42:d2 begin`, the Notation line after `arc42:d2 end`. The image's alt text names the view's content, never the chapter heading (CR-BP-01).

  ````markdown
  <!-- arc42:d2 begin id=context-shop -->
  ![Shop with its customers and its payment provider](diagrams/context-shop.svg)

  <details><summary>D2 source</summary>

  ```d2
  …
  ```

  </details>
  <!-- arc42:d2 end -->
  ````

  ```asciidoc
  // arc42:d2 begin id=context-shop
  ifdef::env-github[]
  image::diagrams/context-shop.svg[Shop with its customers and its payment provider]
  endif::[]
  ifndef::env-github[]
  [d2,context-shop]
  ----
  include::diagram-style.d2[]
  …
  ----
  endif::[]
  // arc42:d2 end
  ```
- After every write of a diagram: run `d2 <page>`, fix every `d2:` and `d2 warning:` line, read its content back with `d2 read-back` (never from the picture), and look at its layout in the `d2 preview` PNG before the message that shows it (`d2-practice.md` section 9).
- Text never repeats an edge the diagram shows, and an Entry's text never repeats its diagram.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the chapter's strict form from its reference file, for each change: the structure, one element, a move, a closing-pass fix. Your own parts:

- **Draft:** in AsciiDoc, every strict table carries `arc42-table arc42-<kind>` on its attribute line too (the reference file shows each); rows and cells carry none. The help comment stays.
- **Review:** for a diagram, also the self-check of `d2-practice.md` section 11.
- **Write message:** the Change summary and the preview already show what the user's answers changed, so your own words are one sentence at most: the one fact neither shows, such as why a restructure comes first.
- **Diagrams before the check:** run `d2 <page>` and `d2 read-back` for every diagram you changed. When no form of the run command works, say also that nothing was read back.
- **Check:** info findings count too: fix every finding owned by `arc42-views` on chapters 3, 5, 6 and 7 in what you wrote, whatever its severity, except CR-VIEW-02 for a partner handed to the System documentation and the findings on elements whose turn has not come.

**Done when**, per write, besides the shared conditions: every diagram written passes `d2` with its Notation line under it (none while 1.4 is recorded `absent`, "Diagrams") and was read back.

## Hand-off list

Every run ends with it, a one-element edit included. Read `references/companion/hand-off.md` (Form) before you print it: under the heading "Hand-off", one plain line per item, `- <owner>: <what>`, no numbers, no bold, a quoted item text below copied word for word. In this order, with the items of this skill that apply:

- `arc42-setup`: a class the style file lacks, with its proposed legend row; "Revise, scaffold 1.4 with the Diagram guide", once, when a diagram went without its Notation line ("Diagrams"); "Revise, scaffold chapter N" with what you would have written, for a View chapter the unit records `absent` (`skill-behaviour.md`, Nothing into an `absent` chapter); "Revise, <message>", quoting the `style:` line, when the probe of Orient step 3 ended the run (for a system style, the owner is `arc42-setup` in <system>, or `user`, as `skill-behaviour.md` says, Write by the conventions).
- `arc42-quality-scenarios`: a runtime scenario that shows a goal no scenario measures yet.
- `arc42-setup` in a subsystem: its new title after its level-1 entry was renamed.
- `arc42-views` in the System documentation: partners and interfaces with no home yet, renames of Shared elements asked for in a subsystem.
- `arc42-views` in a subsystem: each subsystem out of reach, or whose item the user declined, after a rename or promotion, once per element, naming the old and new key and name and the chapters.
- `arc42-concepts`: next by default; each rule the architect named that several blocks follow.
- `arc42-decisions`: a split, a technology or a deployment choice that is hard to reverse, as a draft ADR title ("Send picking lists to the warehouse by SFTP").
- `arc42-risks`: interfaces noted as volatile, costly or unowned, one line each, *cause → consequence, source link*.
