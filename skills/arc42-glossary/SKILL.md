---
name: arc42-glossary
description: Find, define and sharpen the domain terms of an arc42 document (chapter 12, glossary) and the words to avoid for each. Use whenever a domain term comes up, when the user wants the glossary written, or wants a term added, renamed, merged, split, removed or sharpened.
---

# arc42-glossary

Finds, writes and maintains the glossary terms of one Documentation unit in chapter 12: one row per concept, with a Term, a tight Definition and the words to Avoid for it.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, stay in your chapters, propose before asking) bind every step here. Its "Load the glossary" section is for the other skills; this skill skips it. Read `references/companion/domain-modeling/term-practice.md` too: its rules for a row and its conversation moves (challenge, sharpen, probe the boundary, cross-check with the code) apply in every mode. The table form, both formats, and the row operations are in `references/form.md`.

**Files this skill may touch:** the page holding chapter 12, apart from its Q42 tags table; `arc42.yml` when the detection procedure ran; after a *From subsystems* promotion the user accepted, the chapter 12 of each subsystem in reach and the links to its removed rows there. Nothing else: another chapter's wording or links go into the hand-off list.

## Capture (loaded by another skill)

When another skill loaded you, run only this mode, beside that skill's steps, for the rest of its session. It is short on purpose: you stop the calling skill only when the answer changes what it writes, and a new term waits for the next seam.

**1. Stop the stage** for a conflict or a fuzzy word, checked in every round of the calling skill, before it writes any chapter that holds the word. Handle each such word of the round before that write, one word per message with its proposal, quoting the sentence it came from:

- **Conflict:** a word listed in an Avoid cell, or a chapter 12 term used with another meaning than its Definition (in a subsystem, the system's chapter 12 counts too). Name what chapter 12 says and propose it: "Chapter 12 calls this `Pod`; you said `module`." or "Chapter 12 defines `Order` as a confirmed purchase; here it seems to mean the cart. Which is it?" When the user says it is a different concept, collect it as a new term (step 2). A conflict is settled now, every time.
- **Fuzzy word:** the session uses two words for one concept of this system ("station" and "dock"), or one word that could mean two of its concepts ("account": the Customer or the User?). Propose one term with the other word as its Avoid word, or the split.

The stop is the one decision of its message (`skill-behaviour.md`, Message rules). After the answer, the calling skill asks the stopped stage again, with the settled term in its proposal.

**2. Collect new terms** while the calling skill goes on. A word is collected when chapter 12 does not define it (in a subsystem: nor the system's chapter 12), its meaning is specific to this system so that a reader outside the team could misread it (it fails the swap test against a dictionary), and it raises no conflict and no fuzziness. Note it with its sentence; the stage goes on uninterrupted. General engineering vocabulary ("retry", "cache"), everyday words in their dictionary sense ("event"; "order" in a shop that means nothing special by it) and the roles of 1.3, which 1.3 defines, are plain words: never collected.

**3. Propose rows at the seam.** Right after the calling skill writes an Entry (for a chapter without Entries, after its round), propose a row for each term collected in that Entry, as one numbered round (`skill-behaviour.md`, Message rules): Term, Definition and Avoid each, drawn from its sentence and the repository, without the full Refinement order of Create step 3. The calling skill's status line on its staged Entry may come first.

> Quality goal QG-02 is staged.
>
> **Add the new term of QG-02 to the glossary?**
>
> 1. **Pod**: a dispensing unit that holds up to four bottles and is mounted on a Station. Avoid: module. You said: "every Pod stops within 1 s".
>
> **Yes**, or edit or decline a number.

The user confirms, edits or declines each. Every declined term of the session goes into one line of the calling skill's hand-off list: "`arc42-glossary`: Create rows for Pod ('every Pod stops within 1 s'), Station ('…')". What a written row leaves weak, such as an open boundary, goes in as "`arc42-glossary`: Sharpen <Term>: <what is weak>". A definition still generic after one challenge (Create step 3) leaves the row unwritten, and the term joins the Create rows line.

**4. Write** the confirmed rows, in a Write review of their own (`skill-behaviour.md`, Write review), before the calling skill's next Entry: **new rows only**, in the form of `references/form.md`; every existing row stays byte for byte. A new row goes into its alphabetical place. In a table whose rows are not sorted (CR-GLO-03) it goes at the end, and "`arc42-glossary`: Sharpen chapter 12, sort the rows" goes into the hand-off list. When the table has no Avoid column, the new row gets no Avoid words, and "`arc42-glossary`: Sharpen chapter 12, add the Avoid column (<Term>: <Avoid words>; …)" goes into the hand-off list. The first write removes chapter 12's `arc42:not-yet-written` marker and its "Not yet written." line. Then the calling skill goes on with its next Entry.

- In a System documentation, a new term that a subsystem's chapter 12 already defines is proposed from that row, quoted with its source; after writing it, "`arc42-glossary`: replace the subsystems' copies of <Term>" goes into the calling skill's hand-off list.
- In a subsystem, a term that looks system-wide is not written: it goes into the calling skill's hand-off list, "`arc42-glossary` in the System documentation: …".
- No chapter 12 (chapter map `absent`), or no scaffold yet (`arc42-setup` before its Scaffold step is written): settle the words now, write them once the scaffold is written, or else put them into the hand-off list. While chapter 12 stays `absent`, nothing is written there (`skill-behaviour.md`, Nothing into an `absent` chapter): the settled rows go into the calling skill's hand-off list as "`arc42-setup`: Revise, scaffold chapter 12, rows for Pod ('…'), Station ('…')".
- A need to edit, rename, merge, split or sharpen an existing row is never done here: it goes into the calling skill's hand-off list under `arc42-glossary`. Capture prints no hand-off list of its own.

**Done when**, per round: every conflict and fuzzy word is settled before the calling skill writes a chapter that holds it; per Entry: every term collected in it was proposed, then written or listed in the Create rows line; only new rows were written.

## 0. Orient, without questions

Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4). Then read, through the chapter map:

- Chapter 12: its rows, their anchors (aliases included), Avoid cells, whether it is in the strict form of `references/form.md`, and whether its rows are sorted.
- Subsystem (`mode: subsystem`): the System documentation's chapter 12, reached as `skill-behaviour.md` says. Its terms are used, and redefined only for a deliberate local meaning (Subsystem below); its Avoid words hold here too, except a word this subsystem defines as its own term.
- System documentation (`mode: system`): its subsystems, found as "From subsystems" step 1 of `skill-behaviour.md` says, and the chapter 12 of each one in reach. Not in Capture.
- The terms and nouns of 1.2, 1.3 and chapter 10, and the nouns the other chapters use most.

Run "The Why gate" of `skill-behaviour.md`: without the Why in 1.1, hand off to `arc42-purpose` and stop (Capture has no gate). Then run "Resume first" for chapter 12.

Pick the mode:

| Found | Mode |
|---|---|
| chapter 12 Not yet written, or no term rows | **Create** |
| chapter 12 holds term rows | **Update** |
| `mode: subsystem` | **Subsystem**, then Create or Update as above |
| no arc42 unit at all | none: chapter 12 needs a unit. Hand off to `arc42-setup` and stop. |

When the detection procedure ran, its one proposal is a message of its own, before the candidate table (`skill-behaviour.md`, Detection procedure).

**Done when** the Why is found, the Open points of chapter 12 were offered (or none exist), the mode is chosen and you hold every existing term with its anchors and Avoid words (the system's too, in a subsystem).

## Create

### 1. Propose candidate terms

Your first message is a candidate table, before any question. Collect candidates from repository evidence: domain type and module names, API resource names, configuration keys, the nouns the documentation uses most, and the terms of 1.2, 1.3 and chapter 10. Give each its source. A glossary of 10 to 30 terms is typical: a much longer list usually holds general vocabulary, a much shorter one missed concepts; it guides you and is no limit. Below the table, one line names what you dropped as general vocabulary. The table is a numbered round (`skill-behaviour.md`, Message rules): at most 7 rows per message, each source a link, a longer list split into parts headed "Part <n> of <m>". The first boundary scenario, with your proposed answer, is the next message, after the round is settled.

> From your repository I propose these terms. Keep, drop or change each:
>
> | # | Term | Proposed definition | Avoid | From |
> |---|---|---|---|---|
> | 1 | Order | A request of one shopper to buy one or more products, paid at once. | purchase, basket | `src/order/`, README |
> | 2 | Shopper | A person who buys from the shop. | customer, user, client | `src/auth/User.ts`, 1.3 |
> | 3 | Payment | One transfer of money for one Order. | transaction | `src/payment/client.ts` |
>
> Dropped as general vocabulary: session, cache, retry.
>
> A shopper returns one item of a three-item Order. Is that a new Order, or a change of the first one? I'd say a change of the first one.

In a System documentation with subsystems in reach, run *From subsystems* (below) right after this step.

**Done when** the user kept, dropped or changed every candidate.

### 2. One term per concept

For each kept candidate, list the other words the repository and the documentation use for the same concept, with their sources. Propose one Term per concept and the others as its Avoid words, chosen as `references/form.md` says (casing variants included, a word with other meanings only inside a phrase). Two candidates with the same meaning become one row, never two.

**Done when** no two kept rows name one concept, and every synonym found sits in exactly one Avoid cell.

### 3. Refine and write one concept at a time

Follow "Refine one Entry at a time" in `skill-behaviour.md`, with the conversation moves of `term-practice.md`. The **Refinement order** of a concept, one stage per message:

1. **Term**: the one word for the concept, from step 2. Question: "Which one word do we use for <concept>?"
2. **Definition**: one or two sentences, broader concept first. Probe an open edge with one concrete boundary scenario and your proposed answer. When the user's definition contradicts the code, name the file and ask which is right; the answer goes into the definition, the code is not changed. Move every implementation detail (class, table, protocol, mechanism) into the hand-off for the chapter that owns it. Question: "What does <term> mean in this system?"
3. **Avoid**: the other words for the concept, from step 2. Question: "Which other words for <term> should readers avoid?"

After the last stage, go to "Write and verify" for this row, in its alphabetical place, then start the next concept.

**Generic answers.** A definition such as "the main entity", "an important object in our system" or "a Payment is a payment made in the system" fits any system or restates the term. Challenge it once, as `skill-behaviour.md` says: name the nearest broader concept and what sets this one apart, and propose a concrete definition with a boundary scenario: "'The main entity' fits any system. Is an Order one shopper's request to buy, paid at once?" When the user still has no fact, the Definition cell holds an Open point (`skill-behaviour.md`, Open point), or the row is not written when the user prefers that.

**Done when** every concept has a Term, a Definition (or an Open point in its cell) that passes the rules for a row of `term-practice.md` (broader concept first, substitution test), and an Avoid cell where synonyms were found; each was written on its own; at least one boundary scenario was asked and answered.

### 4. Closing pass

One numbered round: concepts that overlap, and definitions that now lean on a word chapter 12 does not define. Then print the hand-off list.

**Done when** every item is answered and its change written.

## Update

Read the user's request as one or more operations: add, edit, rename, merge, split, remove, sharpen. When the request is open ("review my glossary"), run **sharpen**. In a System documentation with subsystems in reach, run *From subsystems* (below) before the first operation. When chapter 12 is not in the strict form or its rows are not sorted (CR-GLO-03), run sharpen first: every write leaves chapter 12 in the strict form and sorted. Each operation's row change is in `references/form.md` ("Operations on rows"); the conversation around it is here:

- **add:** Create steps 1–3 for the new concept.
- **split:** the user picks the row that keeps the old anchors; then each new concept goes through the Refinement order of Create step 3.
- **remove:** when a page of the unit links one of the row's anchors, the row stays and each such link goes to its page owner in the hand-off list. Search only this unit's pages: a Subsystem documentation's own check reports its links (CR-LNK-01).
- **sharpen:** when chapter 12 is not in the strict form or its rows are not sorted, first one write that only restructures it: the strict form, and the rows in alphabetical order (`references/form.md`), with no wording changed. Then run the eight questions of `references/companion/no-boilerplate.md` on the table, and refine each row along the Refinement order of Create step 3, one row at a time, quoting its current cells and each sentence a question flagged, with a proposed rewrite where an anti-pattern below sits. End with the closing pass of Create step 4.

**Anti-patterns:**

- a definition of more than two sentences;
- a definition that says what the concept does or how it is built;
- a circular definition;
- a definition that explains another concept inside it: that concept gets its own row, and the definition links it;
- a definition that says what the concept is not;
- general engineering vocabulary as a term;
- a term the documentation never uses;
- a concept the documentation names with two words and no Avoid cell for the second;
- a term table without the Avoid column: add it, with an empty cell in every row.

> *Before:* "Pod: handles the dispensing by driving the pump through the GPIO controller."
> *Proposed:* "Pod: A dispensing unit that holds up to four bottles and is mounted on a Station." The GPIO detail goes to the hand-off for chapter 8.

**Done when** every requested operation is drafted; every anchor present before a rename, merge or split is still in chapter 12; after a sharpen every row passes every anti-pattern or the user declined the rewrite.

## Subsystem

As Create and Update, for local terms only:

- A candidate the System documentation already defines is used through a link to the system's first anchor, not written as a row here (CR-LNK-06).
- **Deliberate local meaning:** when the user confirms that a system term means something else in this subsystem, write the row: its definition says that it differs here and links the system term. Then propose a suppression comment for the user to add above the term table, in the page's comment syntax: `<!-- arc42:ignore CR-LNK-06 <Term> means <…> in this subsystem -->` (AsciiDoc: `// arc42:ignore …`). The user writes it; your write leaves it out.
- A local term that looks system-wide (it would matter to every subsystem) goes into the hand-off for the System documentation.
- When the System documentation cannot be reached, it is unverified (CR-LNK-08): say so in one line and go on with the local terms. CR-LNK-06 stays undecided until it is reached.

**Done when** no row here repeats a system term the system's chapter 12 defines, except a deliberate local meaning the user confirmed; every own term passes the Create done condition.

## From subsystems (System documentation)

Follow "From subsystems" in `skill-behaviour.md` (ADR 0022). Run in a System documentation with subsystems in reach, never in Capture:

- **Candidates:** each term that two or more subsystems define in their own chapter 12, quoting each row with its source (unit, page, line) and naming where the definitions differ. The same concept under another term counts: one becomes the Term, the other an Avoid word. A term the system's chapter 12 already defines, while a subsystem in reach still has its own row, is a candidate for the replacement only: no Definition stage.
- **Promote:** the concept is refined along the Refinement order of Create step 3 and written in the system's chapter 12. Where the definitions differ, the Definition stage asks which meaning the system holds, with a boundary scenario that separates them.
- **Replace each copy, in the same write:** in each subsystem in reach that defined the term, remove its row and point that subsystem's links to the row's anchors at the system term, rendered for the setup. A subsystem that keeps a different meaning on purpose keeps its row as a deliberate local meaning (Subsystem above): ask for its reason and quote it in the round; the row says how it differs and links the system term, and you propose the suppression comment of that section.
- Each subsystem out of reach, with the promoted term, goes into the hand-off.

> 1. `Order` is defined in Ordering (`docs/ordering/12-glossary.md:7`: "A shopper's request to buy one or more products, paid at once") and in Payment (`docs/payment/12-glossary.md:6`: "The amount to charge for one checkout"). They differ: Ordering means the request, Payment only its amount. Promote it, with Ordering's meaning?

**Done when** the *From subsystems* round of `skill-behaviour.md` is done, and each subsystem in reach either no longer defines a promoted term or keeps it on purpose with its reason.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the strict form of `references/form.md`, for each change to chapter 12: one term, the restructure, or a closing-pass change. Your own parts:

- **Draft:** the term goes in its alphabetical place; the Q42 tags table stays untouched.
- **Review:** a definition says what the concept is in this domain, without restating its term, another row or the code.
- **Check:** also for each subsystem a *From subsystems* replacement changed. A CR-LNK-06 finding on a deliberate local meaning stays until the user adds the proposed comment. CR-STY-04 findings on avoided words in other chapters go into the hand-off.

**Done when**, per write, besides the shared conditions: no CR-GLO finding of any severity is left; every anchor present before is still in chapter 12, apart from those of a removed row; only the chapter 12 page, after detection `arc42.yml`, and after a *From subsystems* replacement the subsystem pages it names changed.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply. Run on its own, this skill has no place in the chain: name as next the first chain skill, from the start, whose chapter is Not yet written, else `arc42-check`.

- `arc42-glossary` in the System documentation: local terms that look system-wide, when run in a Subsystem documentation.
- `arc42-glossary` in <subsystem>: for each subsystem out of reach, or whose replacement the user declined, the promoted terms whose row it should remove, pointing its links at the system term, when run in the System documentation.
- `user (chapter 12)` in <subsystem>: the suppression comment proposed for a deliberate local meaning, until the user adds it.
- `arc42-check`: list the avoided words now in use in prose (CR-STY-04), whenever Avoid words were added.
- The page owner of each link that blocks a removal, and of each chapter a moved-out implementation detail belongs to (for example `arc42-concepts`).
