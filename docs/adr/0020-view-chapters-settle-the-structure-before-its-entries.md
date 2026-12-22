<a id="adr-0020"></a>
# ADR-0020 View chapters settle the structure before refining its Entries

| | |
|---|---|
| Status | accepted |

**Partly superseded by ADR 0026:** a move is written unstaged and shown as the Change summary with a PNG preview, never as a source diff. Everything else stands.

ADR 0017 refines one **Entry** at a time. That fits lists of independent items, such as stakeholders, goals and ADRs. In chapters 3, 5, 6 and 7, the main content is a structure or a selection: the context boundary, the level-1 decomposition, the deployment structure, which scenarios and environments matter. One part cannot be judged without the others. Every established practice we found (ATAM, QAW, Views and Beyond, ADD, EventStorming, Domain Storytelling) lays out the whole, refines a few selected parts one at a time, then revisits the whole. Architects move between levels opportunistically, and no direction is shown to be better. When an AI draft comes first, people anchor on it and feel less ownership ([structural view elicitation](https://github.com/mathisloge/arc42-companion/blob/research/structural-view-elicitation/docs/research/structural-view-elicitation.md), [design direction](https://github.com/mathisloge/arc42-companion/blob/research/design-direction-and-diagram-coevolution/docs/research/design-direction-and-diagram-coevolution.md)).

Chapters 3, 5, 6 and 7 therefore run four phases, always over the scope the architect names: the whole context, or one part with its own boundary and neighbours. The skill has no top-down or bottom-up mode; it follows the element the architect names.

1. **Intake, architect first.** The skill invites a sketch, a text description or answers to open questions, and shows no draft of its own first. If the architect has no picture and asks for a proposal, the skill offers two or three contrasting options with their trade-offs, never one draft. In brownfield, repository evidence is held back until the architect's view is on the table.
2. **Structure round.**
   - The skill transcribes the input into the view's D2 diagram and reads it back as sentences with counts. It names every reading it is unsure of and invents nothing: an unlabelled box or arrow becomes a question.
   - It asks the questions about the whole: what is missing, and why this split.
   - For a selection, it lists candidates, and the architect picks a few by a named criterion (risk, importance, surprise).
   - Brownfield differences from the code come here, each with its evidence and the question which one is the intended state.
   - The structure (the diagram and its element ids) is written before any element is refined, so ids stay stable across chapters 3, 5, 6 and 7. A place in the whole that the architect cannot name yet becomes an **Open point**, never an invented parent or sibling (ADR 0019).
3. **Element refinement**, unchanged from ADR 0017: each element's stages one per message, each element written before the next.
4. **Closing pass.** The skill checks consistency across chapters 3, 5, 6 and 7 and asks once whether refining the elements changed the structure. If it did, it reopens the Structure round for that part only.

**Changing a written structure.**
- One named move per turn: zoom in, zoom out, sideways, re-parent, merge, split or rename.
- Each turn shows the change list, then the source diff, then an optional rendered preview.
- Re-parenting keeps an element's key and anchor. Merge, split and rename happen only on request, and the old anchor stays as an alias.
- Elements a move affects have only their affected stages reopened, by ADR 0017's reopen rule.

Chapters 8, 9 and 11 keep ADR 0017 as it is. Their candidate round names the criterion it selects by. The existing list skills are unaffected.

## Considered Options

- **One Entry at a time from the start (ADR 0017 unchanged)**: rejected because properties of the whole (completeness, the reason for the split) cannot be judged item by item, and no practice we found works that way.
- **The skill drafts the whole view, then the architect revises**: rejected because it maximises anchoring and lowers ownership, and in greenfield it is invented content.
- **A top-down mode and a bottom-up mode**: rejected because architects switch direction opportunistically. Following the element the architect names covers both without a setting.

## Consequences

- Each view skill names its scope, its Structure round questions and its element Refinement order.
- Each view skill spec gets three judged ACs: no agent draft before the architect's intake; the structure written before any element is refined; the closing pass asks once whether the structure changed.
- Key uniqueness across units, alias anchors, and whether chapters 3, 5 and 7 share one key space are settled with the view skill designs.
