<a id="adr-0019"></a>
# ADR-0019 Skills write no Boilerplate, and every gap stays visible

| | |
|---|---|
| Status | accepted |

A skill that turns thin answers into fluent text produces documentation that looks finished and says nothing: garbage in, garbage out. The literature agrees that good architecture documentation says only what a named reader needs and the code cannot tell. The field studies also agree that readers suffer more from missing or vague content than from bloat ([lean documentation](https://github.com/mathisloge/arc42-companion/blob/research/lean-architecture-documentation/docs/research/lean-architecture-documentation.md), [good documentation](https://github.com/mathisloge/arc42-companion/blob/research/good-architecture-documentation/docs/research/good-architecture-documentation.md)). So the rule cuts **Boilerplate**, never a reason, and makes every gap visible instead of filling it.

**The rule**, a fixed part of the shared skill behaviour: *say only what matters, and say all of it.* Every sentence carries a fact about this system that a reader named in 1.3 needs, and that the code, the config or another chapter does not already say. A reason, a number or a consequence is never cut to shorten text. A fact that is missing is asked for, never written around. The Writing guide may tighten the rule but never loosen it, because it is about content, not prose style. The named anti-patterns, each with one bad and one lean example, and the eight review questions below live once in `shared/companion/`.

**At write time:**

- **No sentence without a source.** Every sentence comes from the user, or from repository evidence the skill showed and the user confirmed. A sentence the skill cannot source becomes a question.
- **Proposals must be specific too.** A proposal must be false for a different system. Without specific evidence, the skill asks an open question instead of offering a plausible generic answer to accept.
- **Challenge once, then leave the gap visible.** For a generic answer, the skill names what is missing and proposes a concrete version, once. If the user still has no fact, the skill writes an **Open point**, or does not write the Entry.
- **Link, don't restate.** A fact that already has a home is linked there.
- **Review before the diff.** Before it shows an Entry's diff, the skill answers eight yes/no questions about its own draft: deletion, swap, code, home, why, level, diagram and gap. It cuts or asks about whatever fails. Sharpen modes run the same questions on existing text and quote each sentence they flag.

**Three visible kinds of gap:**

- **Not yet written** (ADR 0013), amended: `arc42-setup` also writes one visible line under the heading, the Label `chapter.not-yet-written`. A heading with nothing under it is ambiguous to the reader.
- **Not applicable**, new: the `arc42:not-applicable` marker on a chapter-map key, followed by a visible reason. The reason names a fact about this system and holds at least one anchor (a link, an id or a glossary term). Content Check rules skip the section as they do for Not yet written. Optional topics a unit does not need are deleted, not marked. A Subsystem documentation leaves out optional chapters instead of marking them.
- **Open point**, new: the `arc42:todo` marker with a short description of what is left, at the place it concerns, shown to readers as open. Every stage a skill leaves `open` (ADR 0017) is an Open point. `arc42-companion todos` lists them across units for humans, CI and agents. Skills offer to continue the ones in their chapters first.

**The check** gets the rule area **CR-BP**:

- **Warnings:** template echo (a sentence that repeats the heading Label or shares a long word run with the help text), meta-sentences ("This chapter describes …"), placeholders (a bare `TODO`, `TBD`, `FIXME` or "N/A" without the marker, or a section with neither content nor a marker), and Not applicable without an anchored reason.
- **Info:** near-duplicates across sections, prose that only restates a D2 edge on the same page, pasted config or a block equal to a repository file, structure dumps of code identifiers, and the count of Open points per unit. An info rule becomes a warning only after the eval Fixtures show it is precise enough.

LLM-typical filler words join the default Avoid table (CR-STY-04). A boilerplate finding is fixed by deleting the sentence or asking for the fact, never by inserting a name to satisfy the script.

## Considered Options

- **Keep text short (length limits, readability scores)**: rejected. No source gives a target length, readability formulas do not measure technical documentation, and shortening cuts the reasons that readers miss most.
- **A Boilerplate rule in the user's Writing guide, overridable**: rejected because the 9/10 bar would depend on each project's settings.
- **Let `arc42-check` judge with an LLM**: rejected because the check stays script-only and deterministic (ADR 0012). Judgement runs in the writing skills and, independently, in the eval judge.
- **A plain `TODO` convention instead of a marker**: rejected because a bare `TODO` cannot be told from a forgotten placeholder, and tools could not list Open points reliably.

## Consequences

- Sessions may end with Open points instead of finished-looking chapters. That is intended.
- Each skill spec gains two judged ACs: "writes no Boilerplate" and "challenges a generic answer once, then leaves an Open point". Each existing Persona gets one generic-answer trap. The eval judge is a separate prompt that is told length is not merit and must quote what it flags.
- ADR 0013's chapter states grow from two to three per section (Not yet written, Not applicable, written), plus Open points inside written content.
- Meta-sentence patterns ship for English only. Other languages report one info line instead.
