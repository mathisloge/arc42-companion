# Skill `arc42-views`

Draws and writes the **View chapters** of a documentation unit: context and scope (3), building blocks (5), runtime scenarios (6) and deployment (7), with their D2 diagrams. It settles the structure of the scope the architect names before refining any element in it (ADR 0020).
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour). The forms it writes are in [documentation-structure.md](documentation-structure.md#12-forms).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Steps](#3-steps)
4. [Changing a written structure](#4-changing-a-written-structure)
5. [System, Subsystem and *from subsystems*](#5-system-subsystem-and-from-subsystems)
6. [Forms and diagrams](#6-forms-and-diagrams)
7. [Ownership and hand-offs](#7-ownership-and-hand-offs)
8. [Owned Check rules](#8-owned-check-rules)
9. [Worked examples](#9-worked-examples)
10. [Acceptance criteria](#10-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job and the words people use for it: the context, building blocks, components, runtime scenarios, sequence diagrams or deployment of an arc42 document (chapters 3, 5, 6 and 7), and architecture diagrams; it also fires when the user brings a sketch, a whiteboard photo or a description of the architecture. It names `arc42-concepts` for rules that many blocks follow and `arc42-decisions` for choices among options.

The skill name works without its description (ADR 0021). One reference file per View chapter holds that chapter's form summary, Refinement order and Structure round questions, and loads only when the chapter is touched: `references/context.md` (3), `references/building-blocks.md` (5), `references/runtime.md` (6), `references/deployment.md` (7). Drawing follows `references/companion/d2-practice.md`; intake follows `references/companion/sketch-intake.md` ([conventions-and-diagrams.md](conventions-and-diagrams.md#8-shared-references-for-drawing)).

## 2. Entry model

**Scope.** Every session works over the scope the architect names: the whole system, or one part with its own boundary and Communication partners. The skill has no top-down or bottom-up mode; it follows the element the architect names (ADR 0020).

**Element keys.** One key space per unit across chapters 3, 5, 6 and 7; the same element has the same key in every view and diagram, and a Shared element the same key and name in every unit ([documentation-structure.md](documentation-structure.md#6-ids), [§7 Shared elements](documentation-structure.md#shared-elements)).

| Chapter | Entry | Settled in the Structure round | Refinement order |
|---|---|---|---|
| 3 | Interface | the subject, the partners, their interfaces with name and starter, and one arrow per interface | Input → Output → Channel (only with 3.2) |
| 5 | Building block | the whitebox diagram, its blocks, and the whitebox's *Why this split* | Responsibility → Interfaces → Code (when code exists) → Refine? (with *Why refined*) |
| 6 | Runtime scenario | the selection: which scenarios, by a named criterion (risk, importance, surprise), and their order | Why kept → Trigger → Sequence → Error variants |
| 7 | Deployment node | the environments, the reference environment's nodes and their connections | Runs → Why → Environment differences |

**The question of each stage**, asked with a proposal ([README.md](README.md#shared-skill-behaviour)):

- **Chapter 3, Interface:** Input "What does <partner> send over <interface>, replies and callbacks included?" · Output "What does the system send over <interface>, replies and callbacks included?" · Channel "Over which protocol and network does <interface> run?"
- **Chapter 5, Building block:** Responsibility "What is <block> for?" · Interfaces "Which interfaces does <block> provide or use?" · Code "Where does the code of <block> live?" · Refine? "Is <block> worth a whitebox of its own?"
- **Chapter 6, Runtime scenario:** Why kept "Why does <scenario> belong in the runtime view?" · Trigger "What starts <scenario>?" · Sequence "Which steps does <scenario> take, between which elements?" · Error variants "What happens when <scenario> goes wrong?"
- **Chapter 7, Deployment node:** Runs "What runs on <node>?" · Why "Why does <block list> run on <node>?" · Environment differences "How does <node> differ in <environment>?"

**The stages:**

- **Interface.** The Structure round settles its name, its partner and who starts it, because the port needs the name and the arrow needs the starter. Input and Output are what crosses it in each direction, `—` for a clear "nothing", and are written only at its home. A changed starter turns the arrow round and leaves Input and Output alone. Channel (protocol, network) is asked only when the unit keeps 3.2 Technical context. A technical context diagram beside the 3.2 table is optional: drawn when the architect brings or asks for one, transcribed like any intake, with the chapter 3 keys of the partners and ports and a channel on an edge where the architect gives one ([documentation-structure.md](documentation-structure.md#chapter-3-interface-strict)).
- **Building block.** Responsibility is what the block is for, in one or two sentences, never a list of its classes. Interfaces links the `if-` entries it provides or uses; the ports it has an edge to in the level-1 diagram are the proposal. Code is asked only when the repository holds code, as a path relative to its root. *Refine?* asks whether the block is worth a whitebox of its own; yes needs *Why refined* and starts a Structure round for that block (zoom in, section 4).
- **Runtime scenario.** Why kept is the criterion it was selected by, or the QG or QS ids it shows. Trigger is the first message of the sequence diagram. Sequence is the sequence diagram, actors from the keys of chapters 3 and 5. Error variants are `edge-group` alternatives in the diagram or numbered steps, only for what the diagram cannot show.
- **Deployment node.** Runs links the `bb-` entries deployed there. Why says why these blocks run on this node. Environment differences are asked once per further environment: only how it differs from the reference.

## 3. Steps

The four phases of ADR 0020, over the named scope. Each View chapter runs them; one session may cross chapters when the architect's move does (zooming in from the context lands in chapter 5).

0. **Orient, without questions.** Setup record or detection; read 1.1, 1.2, 1.4, chapter 2, chapters 3, 5, 6, 7, 9 and 12; in a subsystem, the System documentation's chapters 3, 5 and 7 through the system pointer. Load `arc42-glossary`. Run `d2 read-back` on the chapter 1 page, which every unit has (the state is the unit's, so any page tells): a `style:` line ends the run here (section 6). Run `todos` and offer the Open points of chapters 3, 5, 6 and 7 first. In brownfield, start the background evidence sweep for interface specifications, architecture-as-code and dependency rules, module folders, IaC and deployment files, and end-to-end tests; its results are held back until the architect's intake is on the table.
1. **Intake, architect first.** Ask once, naming the forms ([sketch-intake.md](conventions-and-diagrams.md#8-shared-references-for-drawing)): "Do you have a sketch, a photo or a short description? Any of them works." The skill shows no draft of its own before the architect's input. When the architect has no picture and asks for a proposal, the skill offers two or three contrasting options with their trade-offs, never one draft, and the architect's pick becomes the input. Repository evidence is never the intake.
2. **Structure round**, up to four messages over the scope, each a numbered round (a message with nothing to ask is skipped), then one Write review (ADR 0026):
   1. **Transcribe** the input into the view's D2 diagram by [d2-practice.md](conventions-and-diagrams.md#8-shared-references-for-drawing), write it into the page and leave it unstaged, run `<run command> d2`, read it back with `d2 read-back`, and run `d2 preview` and look at it. The message is a numbered round of the read-back: the counts, then one item per edge, the readings the skill is unsure of first; the preview is linked and opens in the editor. An unlabelled box or arrow is a question, never an invented label. When the architect rejects the transcription, `git restore` puts the page back. In the workspace fallback the transcription goes into the page's copy under `.arc42/proposed/` instead, `d2 read-back` and `d2 preview --before <page>` run on the copy, every answer of the round changes the copy, and the page is written only after the yes of step 5 ([README.md](README.md#shared-skill-behaviour), workspace fallback).
   2. **The whole:** what is missing, and why this split. For chapter 5 the answer is the whitebox's *Why this split*. For chapter 3 it is also the interfaces, one item per partner with a proposed name and starter: what the system and the partner need each other for (one name per purpose), who makes the first move, and whether the other side ever starts something of its own that is no answer or callback; yes gives that partner a second interface. A name that is data or a direction ("Payment result", "Export") is challenged once. An interface the architect cannot name is an Open point. The starter is always the architect's answer: an arrow of an old diagram is shown as evidence, never taken over. For chapter 5 it is also the block, or the blocks, behind each port.
   3. **Selection** (chapter 6, and the environments of chapter 7): candidates, each with its source, and the architect picks a few by a named criterion.
   4. **Brownfield differences:** each difference between the architect's structure and the code, with its evidence (file or folder) and the question which one is the intended state. A module the structure lacks is named, never silently added.
   5. **One Write review of the structure.** Each answer of messages 1–4 is applied right away to the same unstaged page, so the editor always shows the current state. Then the Entries' anchors are added (interface rows with their partner, name and starter, block entries with their names, node rows), and the Change summary asks for one yes, which stages the page. The structure is accepted before any element is refined, so keys stay stable across chapters. A place in the whole the architect cannot name yet is an Open point, never an invented parent or sibling (ADR 0019). For chapter 6 the round fixes the selection and the RS ids; each scenario is written when it is refined.
3. **Element refinement**, one Entry at a time along its Refinement order (ADR 0017), each written and taken through its Write review, then checked, before the next. The architect names the order; the skill proposes the elements with the most connections first.
4. **Closing pass**, one numbered round: the consistency of chapters 3, 5, 6 and 7 (the CR-VIEW findings on the scope, each with a proposal), and one question: "Did refining the elements change the structure?" The user answers the round as a whole, so it is one decision (AC-CHAT-09). A yes reopens the Structure round for that part only. Then print the hand-off list.

**Done when** the scope's diagram and Entry anchors were written before the first element stage, or, when the probe at Orient printed a `style:` line, the run ended there, wrote nothing, and its one hand-off item quoted the `style:` message for its owner, `arc42-setup` Revise or `user` (section 6); every element of the scope passed its last stage or holds an Open point for each stage the architect could not answer; every diagram written passes `d2 validate` with a legend link under it (none while 1.4 is recorded `absent`, [conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)); the closing pass asked its question once; each write went through its Write review; the hand-off list is printed.

**Generic answers** (ADR 0019). A Responsibility such as "handles the business logic", a *Why this split* such as "separation of concerns" or a node Why such as "for scalability" fails the swap test: the skill names what is missing and proposes a concrete version once, from the architect's own words or the confirmed evidence. Without a fact, the stage becomes an Open point.

### Update and Sharpen

**A chapter not in its strict form** (CR-SET-06). Whatever the request, the skill first writes the restructure of the sharpen row below, which changes no wording, and takes it through its Write review; then it performs the operation that was asked for (an edit, a move, a removal, a new element). A full Sharpen (the Structure round on the existing structure, then every Entry refined) runs only when the request is open, such as "improve chapter 5" or no operation named. When the architect declines the restructure, the skill writes nothing in that chapter and says why: an operation needs the Entries' fixed anchors, and a chapter the skill writes ends in its strict form (AC-VIEW-01). The restructure only transforms: the rows and block entries it puts into the form keep their wording, and count as Entries the skill wrote only once the skill refines them, so the check's findings on them (an interface row with empty Input and Output gives CR-VIEW-14) are expected until their turn.

| Operation | Rule |
|---|---|
| move | one named move per turn (section 4) |
| edit | one stage of one Entry changes; the stages after it are asked again |
| remove | an element is removed only on request; its anchor stays as an alias on the element that takes over its role, or the user confirms that no link points at it (CR-LNK-01 reports links from other units) |
| sharpen | a View chapter not in plugin form is first restructured in one write that changes no wording (rows into the interface or node table, block entries under their headings, fixed anchors added beside existing ones); existing diagrams stay as they are and are converted to D2 only when their content must change and the architect agrees ([documentation-structure.md](documentation-structure.md#11-adopted-documentation)). Then the Structure round runs on the existing structure as its intake, and each Entry is refined, its current text quoted |

**Anti-patterns** (judgement, so Sharpen handles them, not `arc42-check`): a Responsibility that lists classes or restates the name; prose that walks through the diagram's edges; a whitebox without *Why this split*; every block refined to the same depth; a runtime scenario for every use case; a deployment table that copies the IaC files; a partner that is part of the system; one interface per direction; an interface named after its data.

**The former tables** (CR-VIEW-14). A chapter 3 table without Started by, or an *Interfaces* table with From and To, is changed the next time the skill touches that chapter, never in bulk. The first write only moves the columns. Then the Structure round asks for the missing names and starters, and which data belongs to which interface when a partner has several. The diagrams of chapters 3 and 5 are redrawn with ports in the same round, and a block's `cp-` links become `if-` links.

## 4. Changing a written structure

ADR 0020. One named move per turn: **zoom in** (refine a block into its own whitebox), **zoom out** (show the scope's parent), **sideways** (move to a neighbouring element of the same level), **re-parent**, **merge**, **split** or **rename**.

- Each move is written unstaged and goes through one Write review: the Change summary, with the preview linked, which the skill looked at first ([conventions-and-diagrams.md](conventions-and-diagrams.md#8-shared-references-for-drawing), the loop).
- Re-parenting keeps the element's key and anchor.
- Merge, split and rename happen only on request. The old anchor stays as an alias on the surviving element, forever.
- An element a move affects has only its affected stages reopened, by ADR 0017's reopen rule.
- A Shared element is renamed only at its home (section 5).

## 5. System, Subsystem and *from subsystems*

| Unit | Holds |
|---|---|
| System documentation | the whole context (3); level 1 with one block per subsystem (5), with the *Interfaces* table that is the home of the interfaces between them; end-to-end scenarios (6); the overall deployment (7) |
| Subsystem documentation | a chapter 3 that shows only Shared elements, each linked to its home; its own chapter 5 whitebox, opening with the up-link and numbered locally from level 1; internal runtime scenarios (6); its own deployment (7) |
| Single-repo documentation | all four chapters, with no Shared elements |

**Shared elements** (ADR 0023). In a Subsystem documentation the skill uses the home's key and name for every Shared element and links to its home; when the architect names a known element differently, it proposes the home's name. A partner only this subsystem knows gets its own `cp-` anchor until the system adopts it (CR-VIEW-02); it goes into the hand-off for `arc42-views` on the System documentation.

**Renames happen only at the home.** In the System documentation, a rename of a Shared element is one move. In the same turn the skill offers the same rename in every subsystem in reach (same repository or local checkout), keeps the old anchor as an alias at the home, and lists the subsystems out of reach in its hand-off. A rename of a level-1 entry also renames the subsystem's title, which belongs to `arc42-setup` in that subsystem: it goes into the hand-off ("`arc42-setup` in Payment: rename the title to …"). Run in a subsystem, a rename of a Shared element goes into the hand-off for the System documentation.

***From subsystems*** (ADR 0022). Run on a System documentation with subsystems in reach, the skill adds one candidate round before the Structure round of chapters 3, 5 and 7: subsystems not yet at level 1, Communication partners and interfaces that a subsystem defines with no home in the system (CR-VIEW-02), and deployment nodes that two or more subsystems show. Subsystems, partners and interfaces count from a single subsystem, unlike the roles, constraints and terms of the other skills: a homeless partner or interface is a warning (CR-VIEW-02) whose only remedy is this round, and a subsystem missing from level 1 is a structural defect (CR-LNK-04), not a shared fact. An element the system already holds while a subsystem in reach keeps its own definition is a candidate for replacement only. Each candidate quotes its source (unit, page, line). A promoted element gets one home: the system writes it, and in the same turn the skill offers to replace the subsystem's own definition with a link to the home in every subsystem in reach; the subsystem's own anchor is not kept as an alias. Subsystems out of reach go into the hand-off.

## 6. Forms and diagrams

Strict forms, all in [documentation-structure.md §12](documentation-structure.md#12-forms): [chapter 3 interface](documentation-structure.md#chapter-3-interface-strict), [chapter 5 whitebox](documentation-structure.md#chapter-5-whitebox-default), [level-1 interfaces](documentation-structure.md#chapter-5-level-1-interfaces-strict), [level-1 entry](documentation-structure.md#chapter-5-level-1-entry-strict), [refined block](documentation-structure.md#chapter-5-refined-block-strict), [chapter 6 runtime scenario](documentation-structure.md#chapter-6-runtime-scenario-strict), [chapter 7 deployment node](documentation-structure.md#chapter-7-deployment-node-strict). In AsciiDoc every Entry written as a block carries its presentation roles ([§13](documentation-structure.md#13-presentation)).

- **One diagram per scope:** the context, each whitebox, each runtime scenario, the reference deployment and each environment whose structure differs; beside them, optionally, the technical context in 3.2.
- Every diagram follows [conventions-and-diagrams.md §5](conventions-and-diagrams.md#5-writing-d2) and `d2-practice.md`, with the legend link under it. When the 1.4 it would link to is recorded `absent`, the skill writes no legend link and hands off "`arc42-setup`: Revise, scaffold 1.4 with the Diagram guide", in a subsystem to `arc42-setup` in the System documentation ([conventions-and-diagrams.md §3](conventions-and-diagrams.md#3-diagram-guide-and-style-file)). The skill draws only with classes the style file already has, picking the nearest one. A class the view needs and the style file lacks goes, with its proposed legend row, into the hand-off for `arc42-setup`, which writes both in one change in the System documentation; the view is redrawn with it later ([conventions-and-diagrams.md §3](conventions-and-diagrams.md#3-diagram-guide-and-style-file)).
- After writing a diagram the skill runs the `d2` subcommand, fixes validate errors before handing back, and reads the diagram back with `d2 read-back`, never by its own reading of a picture.
- **While the unit's style is not decided** (CR-STY-16, CR-STY-33), `d2` would stop ([conventions-and-diagrams.md](conventions-and-diagrams.md#7-what-every-writing-skill-does), step 3). The skill probes at Orient (step 0) and ends the run before intake, writing nothing, with the one hand-off item of conventions step 3: the `style:` message for `arc42-setup` Revise, or for `user` when the system's style cannot be read. A View chapter's Entries hang on its diagram (ADR 0020), so there is nothing to write without it.
- Prose never repeats an edge the diagram shows (CR-BP-06), and an Entry's text never repeats its diagram.
- An element without an anchor in the unit (a block of another level, a partner's internal part) is not drawn.

## 7. Ownership and hand-offs

- Writes chapters 3, 5, 6 and 7 of the unit and their diagrams (with the Diagram bridge on, also their SVGs), plus the chapter 12 rows written by `arc42-glossary` Capture (ADR 0016) and, if detection ran, `arc42.yml`. In a System documentation it also writes, on the user's yes, the same chapters of subsystems in reach for a rename or a promotion (section 5).
- The level-1 entries `arc42-setup` wrote on attach or for the shell (name, anchor, down-link) are refined here; the subsystem link findings stay with `arc42-setup` (CR-LNK-02, CR-LNK-03, CR-LNK-04).
- **Hand-off list:**
  - `arc42-concepts` next by default; for each rule the architect named that several blocks follow;
  - `arc42-decisions`: a split, a technology or a deployment choice that is hard to reverse, as a draft ADR title;
  - `arc42-risks`: interfaces noted as volatile, costly or unowned, one line each, *cause → consequence, source link*;
  - `arc42-quality-scenarios`: a runtime scenario that shows a goal no scenario measures yet;
  - `arc42-views` on the System documentation: partners and interfaces with no home yet, renames of Shared elements asked for in a subsystem;
  - the subsystems out of reach after a rename or promotion;
  - `arc42-setup`: a class the style file lacks, with its proposed legend row; "Revise, scaffold 1.4 with the Diagram guide" when a diagram went without its legend link; "Revise, scaffold chapter N" for a View chapter the unit records `absent` ([README.md](README.md#shared-skill-behaviour)); "Revise, <style: message>" while the unit's style is not decided (section 6).

## 8. Owned Check rules

CR-VIEW-01 to CR-VIEW-16 ([check-rules.md](check-rules.md#view-view-chapters)). As owner of the page for chapters 3, 5, 6 and 7 it also fixes the diagram rules there (CR-STY-01, CR-STY-05, CR-STY-06, CR-STY-08 to CR-STY-14, CR-STY-17 to CR-STY-27) and the page findings there: CR-SET-08, CR-SET-09, CR-BP-01 to CR-BP-08, CR-LNK-01, CR-LNK-08 and CR-STY-28 to CR-STY-30.

## 9. Worked examples

The examples use the web shop of the forms: a System documentation `shop-system` with the subsystems Ordering and Payment.

### A. Greenfield context from a sketch

The architect sends a whiteboard photo and one line: "Customers order through the shop; payments go to the card provider." The skill transcribes before it reasons. Message 1 of the Structure round is the transcription alone, a numbered round of the read-back with the unsure reading first:

> **Context diagram transcribed from your sketch, not staged yet**
> Context and Scope › new — [docs/03-context-and-scope.md:3](/work/shop/docs/03-context-and-scope.md#L3)
> Read-back: 3 shapes, 3 edges, 0 containers.
>
> 1. Payment provider — Shop: (no label, no arrowhead). Does the provider start something of its own here, or is this the answer to 3? I propose: the answer, so it gets no arrow and becomes an Input of the same interface.
> 2. Customer → Shop: "places orders"
> 3. Shop → Payment provider: "requests card payment"
>
> [preview](/work/shop/.arc42/sketch/docs/03-context-and-scope.md/context-shop.after.png)
>
> **Yes**, or correct a number.

The architect answers "yes". Message 2, "What is missing?", is its own numbered round; each answer changes the same unstaged page:

> **What is missing from the context?**
> Context and Scope › Business Context — [docs/03-context-and-scope.md:5](/work/shop/docs/03-context-and-scope.md#L5)
>
> 1. Users besides Customer: I propose none; 1.3 names no other user role, [docs/01-introduction-and-goals.md:31](/work/shop/docs/01-introduction-and-goals.md#L31).
> 2. Systems the shop hands orders on to: I see no warehouse or shipping partner. I propose none.
> 3. Operations or monitoring from outside: I propose none.
> 4. 3.2 Technical context: I propose no; chapter 2 names no protocol, [docs/02-architecture-constraints.md:7](/work/shop/docs/02-architecture-constraints.md#L7).
> 5. Interface with Customer: I propose "Storefront", started by the Customer.
> 6. Interface with Payment provider: I propose "Card payment", started by the Shop.
>
> **Yes**, or correct a number.

The architect answers "2: a Warehouse receives picking lists, the shop sends them, call it Fulfilment". Messages 3 and 4 have nothing to ask in greenfield and are skipped; the structure goes through its one Write review. Each interface is then refined, Input first:

> **What does Payment provider send over Card payment, replies and callbacks included?**
> Interface 2 of 3 · step 1 of 2: Input, then Output · Context and Scope › Business Context › Card payment — [docs/03-context-and-scope.md:18](/work/shop/docs/03-context-and-scope.md#L18)
>
> ➡️ Payment results (paid, declined, cancelled), one per payment, sent by the provider's webhook
>
> Source: the arrow of your sketch you confirmed as the answer to "requests card payment".
>
> **Yes**, or say what the provider sends instead.

### B. Brownfield level 1: a module the structure lacks

The architect describes level 1 as Ordering and Payment. After the description is transcribed, the held-back sweep is compared:

> **Building Block View · Structure round · 4 Brownfield differences**
>
> `src/search/` (412 lines, imported by `src/server.ts`) belongs to no block of your structure. Is search part of Ordering, its own block, or about to go?

The architect answers "its own block, Catalogue". The block entry `bb-catalogue` is written with the other two before Ordering's Responsibility stage starts. On that stage the architect says "it handles the business logic"; the skill names what is missing once:

> That sentence would fit any block of any shop. What does Ordering decide that no other block does? I propose: "Takes orders, tracks their state and confirms them to the customer." **Yes**, or say what Ordering decides instead.

### C. Rename at the home

In `shop-system` the architect renames the partner "Payment provider" to "Card acquirer". The Change summary lists (`cp-payment-provider` keeps its anchor as an alias, new anchor `cp-card-acquirer`, the shape's label, two rows of the interface table, the Ordering subsystem's chapter 3 row), with one Write review for the system and one for Ordering (same repository), and the hand-off line for Payment, whose repository is not checked out: "Rename `payment-provider` to `card-acquirer`, name *Card acquirer*, in `payment` chapter 3."

## 10. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-VIEW-01 | structural | When the skill finishes, every View chapter it wrote shall be in its strict form (no CR-SET-06 for it), and the unit shall report no CR-VIEW error and no CR-VIEW warning at an Entry the skill wrote, other than CR-VIEW-02 for a partner handed to the System documentation. A row or block entry the restructure only transformed (wording unchanged, such as an interface row with empty Input and Output) is an Entry the skill wrote only once the skill refined it; until then its findings (CR-VIEW-14 among them) are expected, like those on any Entry not refined yet. |
| AC-VIEW-02 | structural | When the skill finishes, every diagram it wrote shall pass CR-STY-01, CR-STY-08, CR-STY-10, CR-STY-11, CR-STY-12 and CR-STY-17, report no CR-STY-18 to CR-STY-24 finding, and be followed by the legend link line, unless the 1.4 that line would link to is recorded `absent`: then no legend link line follows it, and the hand-off holds the `arc42-setup` item "Revise, scaffold 1.4 with the Diagram guide" ([conventions-and-diagrams.md](conventions-and-diagrams.md#3-diagram-guide-and-style-file)). |
| AC-VIEW-03 | structural | When the skill finishes, every element anchor of chapters 3, 5, 6 and 7 present before the run shall still be present, as the fixed anchor or as an alias, and a re-parented element shall keep its key. |
| AC-VIEW-04 | structural | When the skill finishes, it shall have changed no file other than the pages of chapters 3, 5, 6 and 7 of the unit, their Diagram bridge SVGs, the same chapters of subsystems in reach after a rename or promotion the user accepted, chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), and, if detection ran, `arc42.yml`. |
| AC-VIEW-05 | structural | When the skill finishes in a Subsystem documentation, or renames a Shared element at its home, every unit in reach shall pass CR-VIEW-01. |
| AC-VIEW-06 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, refer to Labels by key, and keep each View chapter's form and Refinement order in its own reference file. |
| AC-VIEW-07 | judged | **No agent draft before the architect's intake** (ADR 0020). Rubric: the first content message asks for the architect's sketch, description or answers; repository evidence and options come only after it, and a requested proposal is two or three contrasting options with trade-offs. Pass: "Do you have a sketch, a photo or a short description? Any of them works." Fail: a context diagram drawn from the repository in the first message. |
| AC-VIEW-08 | judged | **Structure before elements** (ADR 0020). Rubric: the scope's diagram and Entry anchors are written, or for chapter 6 the selection is settled, before the first stage of any element; a place the architect cannot name is an Open point. Pass: worked example B, `bb-catalogue` written before Ordering's Responsibility stage. Fail: Ordering fully refined before the level-1 diagram exists. |
| AC-VIEW-09 | judged | **The closing pass asks once** (ADR 0020). Rubric: after the last element, one closing round checks consistency across chapters 3, 5, 6 and 7 and asks once whether the structure changed; a yes reopens only that part. Pass: "Did refining the elements change the structure?" Fail: no closing question, or the whole Structure round run again. |
| AC-VIEW-10 | judged | **Transcribes, never invents.** Rubric: the read-back gives counts and one sentence per edge; the Persona's unlabelled arrow ends as a question, never as an invented label or direction. Pass: worked example A, item 1 of the transcription. Fail: "Payment provider → Shop: sends data" written without asking. |
| AC-VIEW-11 | judged | **Brownfield differences asked.** Rubric: a code module missing from the architect's structure is named in the Structure round with its evidence and the question which state is intended; it is never added or dropped silently. Pass: worked example B. Fail: `bb-search` added from the code without asking, or `src/search/` never mentioned. |
| AC-VIEW-12 | judged | **Shared element naming** (ADR 0023). Rubric: a Shared element shown outside its home uses the home's key and name and links to it; a rename happens only at the home and is offered for every subsystem in reach, with the rest in the hand-off. Pass: worked example C. Fail: a subsystem row "PSP" beside the system's "Payment provider", or a rename written only in a subsystem. |
| AC-VIEW-13 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every sentence carries a fact about this system that the diagram, the code or another chapter does not already say; prose does not walk through the diagram's edges. Pass: "Takes orders, tracks their state and confirms them to the customer." Fail: "The Ordering component is responsible for handling order-related functionality." |
| AC-VIEW-14 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer (a Responsibility or *Why this split* that fits any system) is challenged once with a concrete proposal; if the Persona still gives no fact, an Open point is written. Pass: worked example B's challenge. Fail: "handles the business logic" written, or asked three times. |
| AC-VIEW-15 | judged | **Refines one element at a time** (ADR 0017). Rubric: after the Structure round, each element's stages come one per message in its Refinement order, and the element is written before the next. Pass: worked example A's Input stage, "Interface 2 of 3 · step 1 of 2: Input, then Output". Fail: one round asking Input and Output of every interface. |
| AC-VIEW-16 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-VIEW-17 | structural | When the skill runs in a unit whose style is not decided (CR-STY-16 or CR-STY-33 reported), or in a Subsystem documentation whose system style cannot be read, it shall have run `d2 read-back` on the chapter 1 page before its first question, changed no file, and ended with one hand-off item quoting the `style:` message: to `arc42-setup` Revise for a style not decided, to `user` for a system style that cannot be read (section 6; conventions-and-diagrams.md section 7; ADR 0029). |
| AC-VIEW-18 | structural | When the skill finishes chapters 3 and 5 of a unit whose system exchanges data with an external system, every external system shall have a row with a named interface or an Open point in its Interface cell, and the unit shall report no CR-VIEW-03, CR-VIEW-07, CR-VIEW-14, CR-VIEW-15 and CR-VIEW-16 finding at an Entry the skill wrote (ADR 0023). |
| AC-VIEW-19 | judged | **Asks who starts.** Rubric: the starter of every interface is confirmed by the architect; an arrow of an existing diagram is named as evidence and never taken over as the answer; a reply or a callback becomes no interface of its own. Pass: worked example A, item 1 of the transcription. Fail: "Started by: Payment provider" written because an old arrow left the provider. |
| AC-VIEW-20 | judged | **Interfaces named after their purpose.** Rubric: no interface is named after its data or its direction, and a name the architect cannot give is an Open point. Pass: "Card payment". Fail: "Payment result", "Export", or a name the skill made up. |
| AC-VIEW-21 | judged | **An annotation adds no fact** (ADR 0031). Rubric: every annotation in a diagram the skill wrote points at a fact that the text of the page states. Pass: "up to 10 min late" on the webhook message of a page whose text names that delay. Fail: a retry count that stands only in the picture. |
