<a id="adr-0021"></a>
# ADR-0021 Four skills cover the remaining chapters: views, decisions, concepts and risks

| | |
|---|---|
| Status | accepted |

v1 now covers every arc42 chapter. Four new model-invoked skills join the eight existing ones. That makes 12 skills, 10 of them model-invoked.

| Skill | Writes | Entries |
|---|---|---|
| `arc42-views` | chapters 3, 5, 6, 7 and their diagrams | neighbour, building block, scenario, node or environment |
| `arc42-decisions` | chapters 9 and 4 | ADR; approach row (goal → approach → link) |
| `arc42-concepts` | chapter 8 | concept |
| `arc42-risks` | chapter 11 | risk or debt item |

- **One skill per Entry kind**, except where chapters share one process and one model. The **View chapters** run the same phases (ADR 0020), share element keys, and the architect's moves cross them: zooming in from the context lands in building blocks, and placing blocks on nodes is deployment. Four separate skills would split one model across four owners and break "stay in your chapters" on every zoom. Each chapter's form and Refinement order sit in a reference file that loads only when that chapter is touched.
- **Chapter 4 belongs to `arc42-decisions`.** It is a summary chapter that maps goals and constraints to the fundamental approaches and links to 9, 8 and 5. When an ADR changes, the same skill proposes the matching chapter 4 row, so the two never drift. A row is proposed only for a goal that exists in 1.2.
- **`arc42-concepts` selects, never fills a menu.** Chapter 8 carries the highest risk of fluent but empty text. A concept is written only when it is specific to this system or risky, with its reason and the blocks it applies to. A choice on the wrong side of the concept/decision boundary is handed to the other skill.
- **`arc42-risks` harvests and receives.** It proposes candidates from chapters 3, 9 and 10 without writing into them, and takes the risks every other skill names in its hand-off. Each item carries a consequence and a measure.
- **No diagram skill.** D2 practice is a shared reference, `shared/companion/d2-practice.md`, copied into every skill that draws. This retires the v1 candidate `arc42-diagrams`.
- **Draft ADRs** from the quality skills and `arc42-constraints` go to `arc42-decisions`, which writes them through its own refinement.
- **Findings** owned by "user (chapter N)" move to the owning skill, with rule ids and severities unchanged. The subsystem link findings (CR-LNK-02, CR-LNK-03, CR-LNK-04) stay with `arc42-setup`.
- **The hand-off chain is a default.** The default order is `setup → purpose → stakeholders → constraints → quality-goals → quality-scenarios → views → concepts → decisions → risks → check`, with `arc42-glossary` loaded throughout (ADR 0016). The only content gate is the Purpose's Why. Each hand-off names the next skill by what is missing, so a design-first architect may go from the Purpose straight to a sketch in `arc42-views`.

## Considered Options

- **One skill per chapter (3, 4, 5, 6, 7, 8, 9, 11)**, as in the prior art: rejected. It adds eight description lines, four of which read alike, and it splits the views' shared model and closing pass across owners. The listing budget (1% of the context, shared with every installed plugin) and near-twin descriptions are the measured limits.
- **A D2 skill loaded by the drawing skills**: rejected. It costs a listing line, adds a second exception to "hand off, never call", and only `arc42-views` draws often.
- **`arc42-strategy` for chapter 4 alone**: rejected because chapter 4 is mostly links to decisions, and a separate owner would let it drift from chapter 9.
- **Merging `arc42-quality-goals` and `arc42-quality-scenarios`**: rejected. Different chapters, ADR 0011's challenge sits between them, and their descriptions don't overlap.

## Consequences

- The spec's skill inventory, hand-off chain, Extension points and the owner-of-the-page rule change. The `arc42-diagrams` candidate is removed.
- Skill names must work without their descriptions, because Claude Code drops the descriptions of the least-used skills first when the budget overflows.
- Each new skill gets its own design: Entry, Refinement order, form, Check rules and ACs.
- **Amendment (spec gaps of #146):** draft ADRs come in two forms. The quality skills hand them in full (chapter 9 form, `proposed`, Winning goal, the effective template's body), because they record a goal and its trigger that only that session holds (ADR 0011). `arc42-constraints`, `arc42-views`, `arc42-concepts` and `arc42-risks` hand one-line draft ADR titles with their source, which `arc42-decisions` refines from scratch; a full draft from them would invite invented options (ADR 0024). Hand-off lists order `arc42-glossary` right after `arc42-constraints`, and a skill outside the chain names the first chain skill whose chapter is Not yet written, else `arc42-check`.
