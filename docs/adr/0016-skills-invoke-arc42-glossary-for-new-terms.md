<a id="adr-0016"></a>
# ADR-0016 Every skill loads `arc42-glossary`, so new domain terms are settled when they come up

| | |
|---|---|
| Status | accepted |

Skills hand off and never call each other, with one exception: every skill loads `arc42-glossary` once, right after orienting. From then on, its **Capture** mode runs alongside the skill. Whenever a domain term comes up that chapter 12 does not define, or a word that chapter 12 lists in an Avoid cell, Capture settles it with the user and writes the new chapter 12 row. Only then does the skill write a chapter that holds the word.

Terms are best settled when they first appear: in the setup proposal, a stakeholder's role, the wording of a quality goal. A hand-off at the end of a session comes after the word is already written into 1.3, 1.2 or chapter 10, so every later fix is a rename across chapters. The `domain-modeling` practice this skill adapts makes the same point: update the glossary inline, don't batch. Its workflow skills load it the same way: `grill-with-docs`, `triage` and `wayfinder` each call the Skill tool for `domain-modeling` at their start.

- Only `arc42-glossary` is loaded this way. All other pairs of skills still hand off.
- The loading skill never writes chapter 12 itself; `arc42-glossary` stays its only writer.
- Capture only adds rows. It never edits, renames, merges, splits or removes one; those stay in the Update mode and go into the hand-off list.
- **Amendment (archived issue #176):** Capture now triggers the way `domain-modeling` does, which this ADR claims to follow. It stops the calling skill's stage only for a **conflict** (an avoided word, or a chapter 12 term used with another meaning) or a **fuzzy word** (two words for one concept, one word for two), because only then does the answer change what gets written. A new, unambiguous term with a meaning specific to this system is **collected**, and Capture proposes its row right after the Entry that used it is written: written once resolved, at the next seam, still long before the session's hand-off. A declined term goes into one hand-off line for `arc42-glossary` Create. General engineering vocabulary, everyday words in their dictionary sense and 1.3 roles are never collected. Quizzes had shown Capture stopping for nearly every noun, since "not defined yet" alone was the trigger.

## Considered Options

- **Hand-off only**: rejected because the term is already written in other chapters by the time `arc42-glossary` runs.
- **Each skill adds chapter 12 rows itself, as a shared behaviour**: rejected because chapter 12 would get several writers, and the term rules would live in every skill instead of one.
- **Invoke `arc42-glossary` once per round in which a new term appears**: rejected because each skill would need its own trigger check, and the session would nest many times. Loading once matches the prior art.

## Consequences

- Every session carries the glossary skill's text next to its own, so Capture's text must stay short.
- A runtime that cannot load a skill falls back to the hand-off list.
- `arc42-glossary` is model-invoked as well, so it also runs when the user talks about terminology outside any other skill.
