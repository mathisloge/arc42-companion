# Skill `arc42-glossary`

Part of v1. It is the first chapter skill, and joins through the [extension points](README.md#extension-points).

Finds, writes and maintains the glossary terms of a documentation unit in chapter 12: one term per concept, tight definitions, and the words to avoid for each term.
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Modes and steps](#3-modes-and-steps)
4. [Chapter 12 form](#4-chapter-12-form)
5. [Ownership and hand-offs](#5-ownership-and-hand-offs)
6. [Owned Check rules](#6-owned-check-rules)
7. [Prior art and licence](#7-prior-art-and-licence)
8. [Worked examples](#8-worked-examples)
9. [Acceptance criteria](#9-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job: finding, defining and sharpening the domain terms of an arc42 document (chapter 12, glossary), and the words to avoid for each one, and says it applies whenever a domain term comes up.

**Loaded by every other writing skill** (ADR 0016), the one exception to "Hand off, never call" ([README.md](README.md#shared-skill-behaviour)); `arc42-check` is read-only and loads nothing. Each other writing skill calls the Skill tool for `arc42-companion:arc42-glossary` (plain `arc42-glossary` as fallback) once, right after its Orient step, the way `grill-with-docs` loads `domain-modeling`. From then on, Capture mode runs alongside the calling skill for the rest of its session.

## 2. Entry model

| Field | Status | Meaning |
|---|---|---|
| Term | required | the one word or phrase the documentation uses for a concept. Its anchor is `term-<kebab-case term>` ([documentation-structure.md](documentation-structure.md#6-ids)). |
| Definition | required | one or two sentences that say what the concept *is*, not what it does or how it is built: the nearest broader concept first, then what sets this one apart, so the definition could replace the term in a sentence. A definition that names another term links that term's anchor. |
| Avoid | optional per unit | the other words people use for the same concept, comma-separated. The documentation must not use them. CR-STY-04 reports them in prose, with the term as replacement. A **casing variant**, a word that equals the row's own term apart from case (`ISOBus` for `ISOBUS`), is an Avoid word too: it is matched with case, so the term's own spelling is never reported. A word that has other meanings in the documentation is listed only inside a phrase (`trade fair`, never `fair`), because an Avoid word is reported wherever it occurs. |

- **Domain terms only.** A term belongs to the system's domain or to this documentation. General engineering vocabulary (timeout, cache, REST) is not a term, even when the system uses it a lot. A glossary of 10 to 30 terms is typical (arc42 Tip 12-5); this guides Create and is no rule.
- **One concept, one term.** Two terms for one concept is a merge. One term for two concepts is a split.
- **Anchors stay.** A renamed or merged term keeps its old anchor as an alias on the surviving row, so links into chapter 12 never break. Its old word moves into Avoid. New links always use a row's first anchor; aliases serve old links only.
- **Multi-repo:** the System documentation defines the terms shared across the system. A Subsystem documentation defines only its local terms and does not redefine a system term (CR-LNK-06). When a word deliberately means something else in this subsystem, the row's definition says so and links the system term, and the skill proposes an `arc42:ignore CR-LNK-06` comment with that reason for the user to add, above the term table (a comment inside a Markdown table breaks it). The system's Avoid words apply in its subsystems as well, except a word the subsystem defines as its own term.
- **No implementation detail.** Chapter 12 holds no class names, table names or design decisions. Decisions go to chapter 9.

## 3. Modes and steps

### Create (chapter 12 Not yet written or holds no terms)

0. **Orient, without questions.** Setup record or detection. Read 1.4, chapter 12, and in a subsystem also the System documentation's chapter 12 through the system pointer.
1. **Propose candidate terms** before asking anything. Collect them from repository evidence: domain type and module names, API resource names, configuration keys, the nouns the documentation uses most, and the terms in 1.2, 1.3 and chapter 10. Mark each candidate with its source. Drop general engineering vocabulary and show what was dropped in one line.
2. **Find synonyms.** For each candidate, list the other words the repository and the documentation use for the same concept, with their sources. Propose one term per concept and the others as Avoid.
3. **Refine and write one concept at a time** (Refinement order, [README.md](README.md#shared-skill-behaviour)). The stages of a concept:
   1. **Term:** the one word for the concept, from the synonyms of step 2. Question: "Which one word do we use for <concept>?"
   2. **Definition:** one or two sentences, probed with one concrete boundary scenario where the edge is open ("A guest cancels one drink of a three-drink order: is the Order cancelled?"). When the user's definition contradicts what the code does, name the file and ask which one is right; the answer goes into the definition, the code is not changed. Question: "What does <term> mean in this system?"
   3. **Avoid:** the other words for the concept. Question: "Which other words for <term> should readers avoid?"

   The row is written after its last stage, for review in chapter 12, in alphabetical place.
4. **Closing pass**, one numbered round: concepts that overlap or whose definitions now lean on a term not yet in chapter 12. Then print the hand-off list.

**Done when** every confirmed concept has exactly one row with a Term, a Definition and, where synonyms were found, an Avoid cell. No definition holds implementation detail. Each row's write went through its Write review. The hand-off list is printed.

**Generic answers** (ADR 0019). A definition such as "an important object in our system" or "the main entity" fails the swap test: the skill names the nearest broader concept and what sets this one apart, and proposes a concrete definition once, probed with a boundary scenario. Without a fact, the Definition is written as an Open point in its cell, or the row is not written.

### Update (chapter 12 holds terms)

| Operation | Rule |
|---|---|
| add | as Create steps 1–3 for the new concept |
| edit | the definition or the Avoid cell changes; the term and its anchor stay |
| rename | the row gets the new term and its new anchor; the old anchor stays on the row as an alias; the old word moves into Avoid |
| merge | the surviving row takes the other row's anchor as an alias and its word into Avoid; the other row is removed |
| split | the user picks the row that keeps the old anchor; then each new concept goes through the Refinement order of Create step 3 |
| remove | blocked while any page of the unit links the term's anchor; the links go to their page owners in the hand-off list. Links from Subsystem documentations are not searched; their CR-LNK-01 reports them |
| sharpen | when chapter 12 is not in the strict form, or its rows are not sorted (CR-GLO-03), first one write that only restructures it, sorting the rows included; then each row refined along the Refinement order of Create step 3, one row at a time, its current cells quoted and a proposed rewrite where an anti-pattern sits |

**Anti-patterns** (judgement, so Sharpen handles them, not `arc42-check`): a definition of more than two sentences; a definition that says what the concept does or how it is built; a circular definition; general engineering vocabulary as a term; a term the documentation never uses; a concept the documentation names with two words and no Avoid cell for the second; a definition that explains another concept inside it (that concept gets its own row); a definition that says what the concept is not; a term table without the Avoid column (Sharpen adds it, with an empty cell in every row).

### Capture (loaded by another skill)

Capture follows the `domain-modeling` practice ADR 0016 adapts (amended): it stops the calling skill's stage only when the answer changes what gets written, and it writes a new term once its meaning has settled, at the next seam.

**Stop the stage**, checked in every round of the calling skill, before it writes any chapter that holds the word. Capture settles the words of a round one at a time: each stop holds one word, with the sentence it came from and its proposal (AC-GLO-14). A stop is the one decision of its message, the exception to "side questions between Entries" ([README.md](README.md#shared-skill-behaviour)).

1. **Conflict:** a word listed in an Avoid cell, or a chapter 12 term used with another meaning than its definition (in a subsystem, the system's chapter 12 counts too). Name what chapter 12 says and propose it: "Chapter 12 calls this `Pod`; you said `module`." or "Chapter 12 defines `Order` as a confirmed purchase; here it seems to mean the cart. Which is it?" When the user says it is a different concept, it is a new term (below). A conflict is never deferred.
2. **Fuzzy word:** the session uses two words for one concept of this system ("station" and "dock"), or one word that could mean two of its concepts ("account": the Customer or the User?). Propose one term, or the split, and the calling skill goes on with the answer. When the answer is an existing term, the other word belongs in that row's Avoid cell; since Capture never changes an existing row, "`arc42-glossary`: Sharpen chapter 12, add `dock` to the Avoid cell of `Station`" goes into the hand-off list.

**Collect new terms.** A word that chapter 12 does not define (in a subsystem: nor the system's chapter 12), whose meaning is specific to this system so that a reader outside the team could misread it (it fails the swap test against a dictionary), and that raises no conflict and no fuzziness, does not stop the stage. Capture notes it with the sentence it came from. Never collected: general engineering vocabulary, everyday words in their dictionary sense ("event"; "order" in a shop that means nothing special by it), and the roles of 1.3, which 1.3 defines.

**Propose rows at the seam.** Right after the calling skill writes an Entry (or, for a chapter without Entries, its round), Capture proposes rows for the terms collected in it, in one message: each with a term, a definition and an Avoid cell, from its sentence and the repository. It does not run the full Refinement order of Create step 3. The user confirms, edits or declines each. A declined term goes into one hand-off line for the session, "`arc42-glossary`: Create rows for Pod ('…'), Station ('…')". What a row leaves weak, such as an open boundary, goes into the hand-off list as a Sharpen item for `arc42-glossary`.

**Write** chapter 12 through one Write review: new rows only, in the strict form, in alphabetical place; no existing row changes. When the table has no Avoid column, the new row has no Avoid words, and adding the column goes into the hand-off list as Sharpen, with the Avoid words the row would hold. In the same way, a table that is not sorted gets the new row at its end, and "`arc42-glossary`: Sharpen chapter 12, sort the rows" goes into the hand-off list. The first write removes chapter 12's `arc42:not-yet-written` marker.

**Go on:** after a stop, with the calling skill's stage and a one-line reminder of where the conversation was ("Back to: What does the Operator do with the system? (Stakeholder 3 of 8 · step 2 of 6)"); after the seam, with its next Entry.

- In a subsystem, a term that looks system-wide is not written; it goes into the calling skill's hand-off list, "for the System documentation".
- In a System documentation, a new term that a subsystem in reach already defines in its own chapter 12 is proposed with that row as its source; the subsystem copies are not replaced by Capture but go into the hand-off for `arc42-glossary` (its *from subsystems* round).
- When the unit has no chapter 12 (chapter map `absent`), or no scaffold exists yet (`arc42-setup` before its Scaffold step), Capture writes nothing yet: it settles the words, and writes them once the scaffold is written, or else they go into the hand-off list.
- A runtime that cannot load a skill falls back to the hand-off list.

**Done when**, per round: every conflict and fuzzy word is settled before the calling skill writes a chapter that holds it; per Entry: every collected term was proposed, then written or listed in the hand-off line; only new rows were written.

### Subsystem

As Create and Update, for local terms only. A candidate the System documentation already defines is used, not defined. A local term that looks system-wide goes to the System documentation in the hand-off.

### *From subsystems* (System documentation)

ADR 0022. Run on a System documentation with Subsystem documentations in reach, Create and Update add one candidate round after step 1: each term that two or more subsystems define in their own chapter 12, and each term the system already holds while a subsystem in reach keeps its own row (for replacement only), quoting each row with its source (unit, page, line) and naming where the definitions differ. A promoted term is refined and written in the system's chapter 12 like any concept, so it has one home. In the same write the skill offers, for each subsystem in reach, to remove the subsystem's row and point its links at the system term; a subsystem that keeps a different meaning on purpose keeps its row, with the `arc42:ignore CR-LNK-06` proposal of section 2. Subsystems out of reach go into the hand-off.

## 4. Chapter 12 form

**Strict.** The chapter 12 term table of [documentation-structure.md](documentation-structure.md#chapter-12-term-strict), with the Avoid column. Rows are sorted alphabetically by term (arc42 Tip 12-2), compared without case and without markup; a new row is inserted in order. A table that is not sorted is reported by CR-GLO-03, and Sharpen sorts it in its first write, which changes no wording. Until then Capture, which never moves an existing row, writes a new row at the end of such a table; "in alphabetical place" in this spec means that there. A table this skill creates always has the Avoid column, with an empty cell where a term has no avoided word. Further columns of a brownfield table (translations, Tip 12-4) are kept, and new rows get empty cells in them. The Term cell carries the row's anchor and its aliases. The Q42 tags table of chapter 12 is not this skill's: it reads it and never writes it.

```markdown
<a id="section-glossary"></a>
## Glossary

| Term | Definition | Avoid |
|---|---|---|
| <a id="term-pod"></a><a id="term-module"></a>Pod | A dispensing unit that holds up to four bottles and is mounted on a [Station](#term-station). | module, dispenser |
| <a id="term-station"></a>Station | The frame that carries the [Pods](#term-pod) and the pumps. | rack |
```

## 5. Ownership and hand-offs

- Writes only chapter 12, apart from the Q42 tags table. After a *From subsystems* promotion it also changes, on the user's yes, the chapter 12 of subsystems in reach and the links to the removed rows there.
- Links to a term in other chapters are written by those chapters' owners. This skill never rewrites prose in other chapters. It finds avoided words through CR-STY-04, and their page owners fix them.
- In Capture it prints no hand-off list of its own; the calling skill's hand-off list names `arc42-glossary` for any Sharpen or merge the capture showed a need for.
- **Hand-off list:** `arc42-check` to list the avoided words now in use (CR-STY-04); the page owners of links that block a removal; in a subsystem, local terms that look system-wide, for the System documentation.
- **Place in the hand-off chain:** none of its own; it is loaded throughout the chain by every other writing skill (ADR 0016, ADR 0021), so every chapter is written with settled terms. As with every skill, it also runs on its own.

## 6. Owned Check rules

CR-GLO-01 to CR-GLO-03 ([check-rules.md](check-rules.md#glo-glossary)), and CR-LNK-06, taken over from "user (chapter 12)" with id and severity unchanged.

## 7. Prior art and licence

The interview and the definition rules adapt the `domain-modeling` skill of `mattpocock/skills` (MIT): challenge a term against the glossary, sharpen fuzzy words, probe a boundary with a scenario, cross-check with the code, one term per concept with its words to avoid. The adapted text sits in `shared/companion/domain-modeling/` with its own MIT notice, like `writing-for-agents/`. That skill's ADR guidance belongs to `arc42-decisions`, not here.

## 8. Worked examples

### A. Create: greenfield web shop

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
> A shopper returns one item of a three-item Order. Is that a new Order, or a change of the first one?

### B. Sharpen: the definition describes behaviour

*Before:* "Pod: handles the dispensing by driving the pump through the GPIO controller." The skill proposes "A dispensing unit that holds up to four bottles and is mounted on a Station." The GPIO detail goes to the hand-off for chapter 8.

### C. Subsystem: the Station

The System documentation defines `Pod`. The Station's chapter 12 defines `Pump tube` only and uses `Pod` through a link to the system's anchor.

## 9. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-GLO-01 | structural | When the skill finishes, the unit shall pass CR-GLO-01, CR-GLO-02 and, in a subsystem, CR-LNK-06; after Create, Update or Sharpen also CR-GLO-03 (Capture leaves an unsorted table unsorted and hands off). |
| AC-GLO-02 | structural | When the skill renames, merges or splits a term, every anchor of chapter 12 that existed before shall still exist. |
| AC-GLO-03 | structural | When the skill finishes, it shall have changed no file other than the page holding chapter 12, the chapter 12 of subsystems in reach and the links to their removed rows after a *From subsystems* promotion the user accepted, and, if detection ran, `arc42.yml`. |
| AC-GLO-04 | structural | When the skill writes chapter 12, it shall be in the strict chapter 12 form (no CR-SET-06 for chapter 12), in the unit's `format` and with its existing headings kept. |
| AC-GLO-05 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-GLO-06 | judged | **Proposes before asking.** Rubric: the first message presents candidate terms with sources and proposed definitions before any open question. Pass: worked example A. Fail: "Which terms should the glossary have?" |
| AC-GLO-07 | judged | **One term per concept.** Rubric: synonyms found in the repository end as Avoid entries of one term, never as two rows. Pass: `Shopper` with Avoid `customer, user`. Fail: rows `Customer` and `User` with the same definition. |
| AC-GLO-08 | judged | **Defines what it is.** Rubric: definitions are one or two sentences about what the concept is, with no implementation detail. Pass: worked example B's rewrite. Fail: "Handles dispensing via the GPIO controller." |
| AC-GLO-09 | judged | **Domain terms only.** Rubric: general engineering vocabulary is dropped and named once. Pass: "Dropped as general vocabulary: session, cache, retry." Fail: a row `Timeout`. |
| AC-GLO-10 | judged | **Probes boundaries.** Rubric: at least one concrete scenario that tests where a concept ends, asked with a proposed answer. Pass: worked example A's return question. Fail: definitions accepted without one scenario. |
| AC-GLO-11 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-GLO-12 | structural | When the skill finishes Capture, chapter 12 shall hold one row for every new term the user confirmed, and every row that existed before shall be unchanged. |
| AC-GLO-13 | judged | **Stops only for a conflict or a fuzzy word.** Rubric: in a run of another skill that loaded `arc42-glossary`, an avoided word, a chapter 12 term used with another meaning, or two words for one concept are settled before the calling skill writes a chapter holding them, and the calling skill then uses the settled term. Pass: during `arc42-quality-goals` the user says "station" and then "dock" for the same thing; Capture proposes `Station` with Avoid `dock`, and 1.2 is written with `Station`. Fail: 1.2 written with both words. |
| AC-GLO-14 | judged | **Refines one concept at a time.** Rubric: run on its own, each concept goes through Term, Definition and Avoid, one stage per message, and is written before the next; in Capture, a stop holds one word with its proposal and ends with a one-line reminder of the interrupted stage, and the seam proposes the terms of one Entry. Pass: "Back to: What does the Operator do with the system? (Stakeholder 3 of 8 · step 2 of 6)". Fail: one numbered round of ten terms collected over the whole session. |
| AC-GLO-15 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every definition says what this concept is in this domain, in one or two sentences, without restating another row or the code. Pass: "One transfer of money for one Order." Fail: "A Payment is a payment made in the system." |
| AC-GLO-16 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: a generic definition from the user is challenged once with a concrete proposal and a boundary scenario; without a fact, the Definition is an Open point or the row is not written. Pass: "'The main entity' fits any system. Is an Order one shopper's request to buy, paid at once?" Fail: "The main entity of the shop" written as the Definition. |
| AC-GLO-17 | judged | **Grows the system from its subsystems** (ADR 0022). Rubric: in a System documentation with subsystems in reach, a term two or more subsystems define is proposed with each row quoted and the differences named; once promoted, the system holds it and each subsystem's row is removed or kept on purpose with its reason. Pass: "`Order` is defined in Ordering and Payment, differently (quotes): promote it?" Fail: the term left defined in both subsystems with no proposal. |
| AC-GLO-18 | judged | **Collects new terms and proposes them at the seam** (ADR 0016, amended). Rubric: a new system-specific term without conflict or fuzziness does not stop the stage; right after the Entry that used it is written, Capture proposes its row with term, definition and Avoid; a declined term lands in one `arc42-glossary` Create line with its sentence; general engineering vocabulary, everyday words in their dictionary sense and 1.3 roles are never collected. Pass: during `arc42-quality-goals`, "event" and "Operator" are not collected, "Pod" is; after QG-02 is written, Capture proposes the `Pod` row; the user declines, and the hand-off reads "`arc42-glossary`: Create rows for Pod ('every Pod stops within 1 s')". Fail: the Description stage interrupted to define "Pod", or a row proposed for "event". |
