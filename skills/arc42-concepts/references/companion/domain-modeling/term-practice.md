<!--
Source: https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/skills/engineering/domain-modeling/SKILL.md
Adapted from the domain-modeling skill by Matt Pocock (its SKILL.md and GLOSSARY-FORMAT.md at that commit), MIT licence (LICENSE in this folder).
Changes: only the glossary parts are kept, not the ADR guidance; GLOSSARY.md and its contexts become chapter 12 of an arc42 Documentation unit with its Term | Definition | Avoid table, the System and Subsystem documentation; bold term references become links to the term's anchor; the wording is rewritten for the arc42-companion skills.
-->

# Term practice

How a domain term is challenged, sharpened and written into chapter 12. `arc42-glossary` follows it in every mode, Capture included. The table form is in `arc42-glossary`'s `references/form.md`.

## Rules for a row

- **Be opinionated.** When several words name one concept, pick the best one as the Term and list the others in its Avoid cell. One concept, one row.
- **Tight definitions.** One or two sentences that say what the concept *is*, not what it does or how it is built. Start from the nearest broader concept, then say what sets this one apart: "A dispensing unit that holds up to four bottles". **Substitution test:** the definition could replace the term in a sentence of the documentation and the sentence would still read true.
- **Link other terms.** When a definition names another term, link that term's anchor, and let the sentence say how the two relate: "The frame that carries the [Pods](#term-pod)".
- **Domain terms only.** A term belongs to this system's domain or to this documentation. General engineering vocabulary (timeout, cache, retry, REST, error type) stays out, however often the system uses it. Ask of each candidate: is this a concept of this domain, or of programming in general? Only the first is a term.
- **Glossary only.** Chapter 12 holds no implementation detail: no class names, table names, protocols or design decisions. Behaviour and construction go to the chapter that owns them (a design decision to chapter 9, a cross-cutting mechanism to chapter 8), named in the hand-off.

## In the conversation

- **Challenge against chapter 12.** When the user's word conflicts with a defined term, say so at once: "Chapter 12 defines `Cancellation` as X, but you seem to mean Y. Which is it?" When the word is in an Avoid cell, name the term: "Chapter 12 calls this `Pod`; you said `module`."
- **Sharpen fuzzy words.** When a word is vague or does several jobs, propose the precise term: "You say `account`: do you mean the `Shopper` or the `Login`? Those are different things."
- **Probe the boundary with a scenario.** Invent one concrete case that sits on the concept's edge and propose your answer: "A shopper returns one item of a three-item Order. Is that a new Order, or a change of the first one? I'd say a change." The answer goes into the definition.
- **Cross-check with the code.** When the user states how a concept behaves, check the code. On a contradiction, name the file and ask which is right: "`src/order/cancel.ts` cancels whole Orders, but you said one drink can be cancelled. Which is right?" The answer goes into the definition; the code is not changed.
- **Write as terms settle.** Each settled term goes into chapter 12 in the same session, after its Write review, not in a batch at some later time.

## Context: System and Subsystem documentation

The System documentation's chapter 12 holds the terms shared across the system. A Subsystem documentation's chapter 12 holds only its local terms; it uses a system term through a link to the system's anchor and redefines it only for a deliberate local meaning (`arc42-glossary`, Subsystem). The system's Avoid words hold in every subsystem, except a word the subsystem defines as its own term. A local term that looks system-wide goes to the System documentation through the hand-off.
