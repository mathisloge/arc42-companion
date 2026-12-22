<a id="adr-0029"></a>
# ADR-0029 The diagram style is recorded, never inferred, and every AsciiDoc unit has a style file

| | |
|---|---|
| Status | accepted |
| Date | 2026-12-17 |

Under Antora, a unit without `diagram_style` in its Setup record took as its style file "the partial its diagrams include", and its style was undecided (CR-STY-16) when the diagrams included several partials or none. Two faults follow from that, both confirmed in review:

- **A cycle.** The tools decide the style by what they write. `tree --write` on an Antora unit with no D2 diagram writes a `[d2,quality-tree]` block that includes nothing, and that block alone makes the diagrams "include none", so CR-STY-16 fires and the next `tree` run has no style. An adopted `d2::` whole-diagram file carries a pasted style block and never includes anything (ADR 0007), so a unit made only of such files reads as undecided forever.
- **A hole.** An AsciiDoc D2 block takes its style only through `include::` (ADR 0007). In a unit with no style file it has nothing to include, so it is published unstyled through Kroki. `diagram_style: none` recorded exactly that state, under Antora; a plain AsciiDoc unit reached it whenever the user declined the Diagram guide.

**The style file is a recorded fact, and every AsciiDoc unit has one.**

- **Recorded under Antora.** The style file of a System or Single-repo documentation under Antora is the partial `modules/ROOT/partials/<name>`, `<name>` being its Setup record's `diagram_style`, whatever the diagrams include. It is pinned to the ROOT module because a subsystem includes it as `system:ROOT:partial$<name>`, so a bare name gives every reader one path. When the user picks a partial of another module, setup moves it to ROOT and rewrites its includes, as the site move already does; recording a name the tools could not find would be a dead end. `arc42-setup` always records it:
  - **Start** writes `modules/ROOT/partials/diagram-style.d2` and records `diagram_style: diagram-style.d2`;
  - **Adopt** proposes it as one item of the combined proposal, pre-filled with the one `.d2` partial the diagrams include when there is exactly one, otherwise asking among the candidate partials and "add `diagram-style.d2`";
  - **Revise** offers it whenever it is missing.

  A Subsystem documentation reads its System documentation's record. A `diagram_style` in its own record is ignored and reported as info (CR-STY-34), and Revise removes it; the schema stays permissive, so no old record turns invalid.
- **A record without the field still loads.** CR-STY-16, retitled "Antora unit records no diagram style", reports the gap once per such unit as a warning, whatever the diagrams include. Its message suggests the one partial they include, when there is one. The schema does not require the field, so old records still parse; the gap is reported, not the schema.
- **Every AsciiDoc unit has a style file.** This keeps ADR 0007's split: AsciiDoc includes the style, Markdown pastes it, so only AsciiDoc needs a file. `arc42-setup` writes the style file in every AsciiDoc unit, whether or not the user takes the Diagram guide. The Diagram guide offer keeps 1.4's guide and legend. `diagram_style: none` loses its meaning. For an adopted unit with no usable partial, setup writes `diagram-style.d2` with the default style and records it.
- **A missing style file is reported.** The new rule CR-STY-33, "AsciiDoc unit has no style file", is a warning owned by `arc42-setup`. It fires when the style file is missing: in a plain setup `diagram-style.d2` at its fixed location, a Subsystem documentation's copy included; under Antora the partial that `diagram_style` names. Markdown units keep the default style when they have no file, as before.
- **Tools stop while the style is not decided.** "Not decided" is a state of the unit, not of the report: under Antora, no `diagram_style` (an Antora candidate with no record included); in AsciiDoc, a named or fixed style file that does not exist; in an Antora subsystem, a system whose style is not decided or cannot be read. CR-STY-16 and CR-STY-33 report the first two, so `check` and the tools agree, also on a detected unit. Then `tree` and `d2` stop with a usage error that names the rule and `arc42-setup`, and write nothing. `d2 preview` and the previews of `changes` treat it as they already treat an unread system style. `d2 read-back` prints a `style:` line first, even on a page with no diagram, which makes it the read-only probe a drawing skill runs at Orient, so no skill writes a diagram it must take back. CR-QS-06 and CR-STY-09 decide nothing, as before. **No cycle remains:** nothing a tool writes changes the record or creates a style file.

## Existing `diagram_style: none`

A record that holds `none` stays valid against the schema. `none` now names a partial like any other value, and no partial of that name exists, so CR-STY-33 reports the unit, with a message of its own: "diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial". Revise offers the fix as one item.

This fixes the root cause: the unit has no style file, which is the state that leaves blocks unstyled. Reporting that state covers every way of reaching it: a missing file, a misspelt partial, or the old `none`. The alternatives are worse:

- **A schema error (CR-SET-02)** names the spelling, not the state. It also costs more than it fixes, because a record that breaks the schema makes the check fall back to the detected values for the whole unit.
- **A silent migration** needs a writer. The check never writes, and a tool that rewrote the record would bring the cycle back.
- **Still accepting `none`** would keep the hole.

## Considered Options

- **Infer the style from the includes, and ignore the tool's own blocks**: rejected. It narrows the cycle but keeps the inference: an adopted unit made only of `d2::` files is still undecided, and every new rule that reads includes would need the same exception.
- **Infer the style from a fixed name, `diagram-style.d2`, under Antora as in plain setups**: rejected. An adopted unit keeps its own partial under its own name (ADR 0006), and renaming it would touch every page that includes it. A site move (Revise plain ↔ Antora) is the one place where setup renames the style file: it rewrites every page and every include anyway, so the rename adds nothing.
- **Keep `none` and let AsciiDoc blocks under `none` paste the style as Markdown does**: rejected. It splits AsciiDoc into two ways of carrying a style and contradicts ADR 0007, which has AsciiDoc include and never paste.
- **Make CR-STY-16 an error**: rejected. An old record with no `diagram_style` is drifting setup, not a document that contradicts itself (warning, check-rules.md section 3). The usage error of `tree` and `d2` is what makes the gap visible in a session.
- **One rule for both cases**: rejected. "No record" and "no file" have different fixes, record a choice or write a file, and different places: `arc42.yml:1`, or the `diagram_style` line.

## Consequences

- **Breaking for existing units.** This is pre-1.0 (ADR 0014), so the minor version rises, and the implementing commit is marked breaking.
  - An Antora System or Single-repo documentation whose record has no `diagram_style` gets CR-STY-16 as a warning, and `tree` and `d2` stop there.
  - So does an AsciiDoc unit with no style file, or one recorded `none`, through CR-STY-33.
  - A Subsystem documentation whose record holds `diagram_style` gets CR-STY-34 (info); its record stays valid.
  - **The migration is the Revise step, then one repair run per page.** Revise records or writes the style file. Existing diagrams may still raise CR-STY-09: inline AsciiDoc blocks written while the unit had no style file, and adopted files without a style block. Setup's hand-off names the repair per page, for its owner: `d2 <page>`, which writes the style file's include as the first line of an inline AsciiDoc block that uses a class of the style file that it does not define in its own `classes`, and includes no `.d2` partial, and writes the style block into an adopted file that lacks one. A block that includes any other `.d2` partial is left alone and stays CR-STY-09, a Sharpen item for the page's owner; `d2` never changes an include that exists. For 10.1 the repair is `tree --write`, which regenerates its own block, so it writes the style include and replaces any other `.d2` include. Left as Sharpen items: a block that includes another partial, and a class the style file lacks (CR-STY-01). The commit's `BREAKING CHANGE:` footer names both steps, so the release notes carry them.
- **The record can disagree with the diagrams.** No new rule is needed to catch it:
  - A diagram that uses a class of the recorded style file and includes another partial instead is CR-STY-09, whose message then names both partials.
  - A class only the other partial defines is CR-STY-01.
  - An adopted `d2::` file whose block differs from the recorded file is CR-STY-09.
  - A subsystem diagram that includes a system partial other than the recorded one is CR-STY-09 or CR-STY-01 in the same way.
  - A diagram that uses no class at all is CR-STY-07 (info), as before.
- **Adopt has one more item:** the style partial, in every Antora adopt. It is pre-filled when the diagrams include exactly one partial, so it usually costs a "yes". A partial outside ROOT adds a move and include rewrite to the same write (AC-SETUP-32).
- **The style file and the Diagram guide come apart in AsciiDoc.** A unit can now have a style file and no legend: the user may decline the Diagram guide, or 1.4 may be `absent`. CR-STY-02 therefore checks only a unit that has a legend. This loosens CR-STY-02 for an adopted unit whose own partial has no legend. That gap used to be an error, and it is now no finding at all, like a declined Diagram guide.
- **More units have style files.** An AsciiDoc System documentation shell gets `diagram-style.d2`, and under Antora its record gets the field. A plain AsciiDoc Subsystem documentation started while its System documentation is out of reach has no copy until Revise copies one; CR-STY-33 reports the gap, and AC-SETUP-01 allows that one warning.
- **Skills that run `tree` or `d2` get a branch for the usage error.** A skill that draws probes with `d2 read-back` at Orient; `arc42-views` then ends before intake, because its Entries hang on the diagram. The quality skills skip only the tree. Each hands "record the diagram style" to `arc42-setup`, and its Done-when and an acceptance criterion (AC-QS-19, AC-QG-20, AC-VIEW-17) allow and test it.
- **The spec changes** in check-rules.md (section 2, STY preamble, CR-SET-02, CR-STY-02, CR-STY-03, CR-STY-09, CR-STY-16, CR-STY-33, CR-STY-34, CR-QS-06), conventions-and-diagrams.md (sections 3, 5 and 7), documentation-structure.md (`diagram_style`), tool-package.md (*The unit's style, not decided*, `tree`, `d2`, `d2 read-back`, exit code 2), skill-arc42-setup.md, skill-arc42-quality-scenarios.md, skill-arc42-quality-goals.md and skill-arc42-views.md. The glossary gains no term.
- **Tests** (rule cases under `tests/rules/<rule-id>/`, command cases in the `tree` and `d2` suites):
  - CR-STY-16:
    - `good-recorded`, `good-subsystem` (the system records the field, the subsystem has none) and `good-antora-candidate` (only CR-SET-01);
    - `bad-no-record-one-partial` (the message suggests that partial);
    - `bad-no-record-several-partials` (today's `bad`);
    - `bad-no-record-no-diagrams`;
    - `bad-no-record-tree-includes-nothing` (the cycle's case).
    - `good`, `bad-none` and `good-none-whole-diagrams` go: their states are now `bad-no-record-one-partial`, `bad-no-record-tree-includes-nothing` and CR-STY-33's `bad-antora-none`.
  - CR-STY-33:
    - `good-plain`, `good-antora`, `good-antora-subsystem` (not checked) and `good-markdown-no-style-file`;
    - `bad-plain`, `bad-plain-subsystem-no-copy`, `bad-detected-unit` (no `arc42.yml`, at the chapter 1 heading), `bad-antora-missing-partial` and `bad-antora-none`.
  - CR-STY-34: `good` and `bad` (a subsystem record holding `diagram_style`). The CR-SET-02 case `bad-subsystem-diagram-style` goes, if it exists, and becomes CR-STY-34's `bad`; CR-SET-02 keeps its case for `diagram_style` in a plain record.
  - Other rules:
    - CR-STY-09 `bad-includes-other-partial` (the record disagrees);
    - CR-STY-02 `good-asciidoc-no-legend`;
    - CR-QS-06 `good-style-not-decided`;
  - `tree`:
    - "stops while the unit records no diagram style";
    - "stops in an AsciiDoc unit with no style file";
    - "stops on `diagram_style: none`";
    - "writes the default style into a Markdown unit with no style file";
    - "`tree --write` on a recorded unit with no D2 diagram leaves CR-STY-16 and CR-STY-09 unreported" (no cycle);
    - "repairs an include-less 10.1 block once the style is recorded";
    - "an undecided style wins over an unterminated block".
  - `d2`:
    - "stops while the unit records no diagram style";
    - "stops in an AsciiDoc unit with no style file";
    - "a subsystem whose system records no diagram style stops with the system's message";
    - "stops on an Antora candidate";
    - "writes the style include into an inline AsciiDoc block that uses a class of the style file it does not define and includes no `.d2` partial", "leaves a block that defines every style class it uses", and "leaves a block that includes another `.d2` partial".
  - `d2 read-back`: "prints the style line and reports each diagram not read while the style is not decided", and "prints the style line on a page with no diagram".
  - `d2 preview`: "stops while the style is not decided".
  - `changes --preview`: "a diagram of an undecided unit is not rendered, with the style reason".
  - `arc42-setup` Revise plain ↔ Antora moves the style file and records or removes the partial: AC-SETUP-31; Adopt or Revise moves a style partial outside ROOT: AC-SETUP-32.
  - `d2 read-back --json`: "carries `style: { reason }` while the style is not decided or cannot be read, and `style: null` for a unit whose style is decided and readable".
  - The eval Fixtures under Antora gain `diagram_style` in their records.
