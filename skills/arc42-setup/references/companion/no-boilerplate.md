# No Boilerplate

**Boilerplate** is text that carries no fact about this system, or that repeats a fact whose home is elsewhere: the code, the config, another chapter or a diagram. Short text is not Boilerplate when every sentence carries a fact a reader needs. Never cut a reason, a number or a consequence to make text shorter: readers miss missing content more than they suffer from long text.

This file has the eight review questions and the named anti-patterns. The rule they serve, and when to run them, is "Say only what matters, and say all of it" in `skill-behaviour.md`.

## 1. The eight review questions

Before you write an Entry, answer each question for every sentence, cell and field of your draft. "Yes" passes. In Sharpen and Update, ask the same questions of the existing text and quote each sentence you flag, with the question it fails.

| # | Question (yes = lean) | When the answer is no |
|---|---|---|
| 1 | **Deletion.** Would a stakeholder named in 1.3 miss this sentence if it were deleted? | Delete it. |
| 2 | **Swap.** Would this sentence be false, or meaningless, for a different system? | Ask for the fact that makes it true of this system, or delete it. |
| 3 | **Code.** Does it say something a reader cannot get from the code, the config or the tooling in a minute? | Link the file and keep only the reason or the one value that matters. |
| 4 | **Home.** Is this the one place the fact is stated, with every other mention linking here? | Link to the fact's home instead of restating it. |
| 5 | **Why.** Does each design statement carry a reason, a number or a consequence? | Ask for it. Without an answer, the statement becomes an Open point. |
| 6 | **Level.** Is the detail at the level this section asks for (an overview stays an overview, one block stays one block)? | Move the detail to the section that asks for it, or cut it. |
| 7 | **Diagram.** Does the text add what the diagram cannot show (a responsibility, an interface, a reason), instead of repeating its edges? | Delete the sentences that only walk the edges. |
| 8 | **Gap.** Is every gap visible as Not yet written, Not applicable with a reason a reader can check, or an Open point? | Write the gap's marker form (`skill-behaviour.md`, "Gaps stay visible"). |

A finding is fixed by deleting the sentence or asking for the missing fact. Never fix it by inserting a name or an id into a sentence that still says nothing ("Slot Allocation is robust and scalable" has a name and still fails question 2).

## 2. Named anti-patterns

Each with one bad and one lean example, from a made-up parcel-locker backend, "LockerHub".

**A1 Template echo.** The text restates the heading or the arc42 help text.
- Bad: "Building Block View. This section describes the static decomposition of the system into building blocks."
- Lean: delete it and start with the first fact: "LockerHub has four building blocks; *Slot Allocation* owns the only write path to locker state."

**A2 Meta-sentence.** The text announces what follows instead of saying it.
- Bad: "The following subsections give an overview of the most important aspects."
- Lean: delete it. The headings are the overview.

**A3 Generic claim.** The sentence would be true, unchanged, of any system.
- Bad: "The architecture is modular, scalable and easy to maintain."
- Lean: "Slot Allocation scales out per locker site; one instance holds up to 2,000 slots (see QS-04)."

**A4 Structure dump.** Every class, table or endpoint listed, as the code and the IDE show them anyway.
- Bad: a table of 40 rows `OrderController`, `OrderService`, `OrderRepository`, each "handles orders".
- Lean: the level-1 blocks plus the one or two that are risky or unusual, and where their code lives.

**A5 Pasted config or code.** A file that has a home in the repository, copied into the document.
- Bad: a 60-line `application.yaml` copied into the deployment chapter.
- Lean: "Lock timeouts are 90 s (`locker.lock-timeout` in `deploy/values.yaml`); shorter timeouts strand couriers on slow networks."

**A6 The same fact in several places.** Stated in full each time instead of once with links.
- Bad: the retry policy described in full in a building block, again in a runtime scenario, again in a concept.
- Lean: described once in the concept; the other places say "retries per the retry concept", linked.

**A7 Prose that mirrors the diagram.** Every edge repeated as a sentence.
- Bad: "The App calls the API. The API calls Slot Allocation. Slot Allocation writes to the database."
- Lean: "The App never talks to Slot Allocation directly; the API is the only place that checks courier tokens."

**A8 Filler sections.** Every template sub-section kept, each with a token sentence.
- Bad: twenty concept headings, each "We use standard practices for X."
- Lean: the three concepts that are specific to LockerHub or risky; the other topics deleted.

**A9 Unexplained blank or "N/A".** A gap the reader cannot tell from a forgotten section.
- Bad: "Deployment View — N/A", or a heading with nothing under it.
- Lean: "Not applicable: LockerHub runs as one container in the platform team's cluster, documented in [Platform deployment](…); see CON-03." (with the `arc42:not-applicable` marker), or an Open point.

**A10 Stream of consciousness.** Text in the order the author thought it or the system runs it, outside a runtime scenario.
- Bad: a building-block section that walks through one request step by step.
- Lean: blocks by responsibility; the walk-through, if a reader needs it, is one runtime scenario.

**A11 Trivia.** Terms or facts every reader of 1.3 already knows.
- Bad: glossary row "REST: an architectural style for web APIs."
- Lean: only the words of this domain and this solution: "Hand-over window: the 15 minutes a courier has to fill a reserved slot."

**A12 Filler words.** Words that carry no fact in any genre: "seamless", "robust", "leverage", "comprehensive", "cutting-edge", "state-of-the-art", "holistic".
- Bad: "LockerHub leverages a robust, seamless event pipeline."
- Lean: "LockerHub publishes slot events to one Kafka topic per site."

**A13 A generic answer written down.** The user's answer fits any system, and it was written as the Entry.
- Bad: Expectations "The usual architecture docs"; Success "Be the best shop in the region"; Consequence "We have to be careful with data".
- Lean: challenge it once with a concrete proposal ("'The usual architecture docs' fits any team. What does the dev team look up? I propose: the building blocks, the payment interface and the decisions behind them."). Without a fact, write an Open point.

The check reports the anti-patterns a script can recognise (template echo, meta-sentences, placeholders, Not applicable without an anchored reason, and as info near-duplicates, mirrored diagram edges, pasted config and structure dumps). The others are yours to catch with the eight questions.
