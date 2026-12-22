<a id="adr-0031"></a>
# ADR-0031 Diagrams may carry static annotations, at most two each

| | |
|---|---|
| Status | accepted |
| Date | 2026-12-22 |

## Context and problem

D2 0.10 added annotations: a mark on a shape or a connection, with a short note, that does not move the layout. CR-STY-10 forbids them outside sequence diagrams, because all of a diagram's meaning is in its labels and the legend. A reader still gains from being pointed at the one place in a view that a risk or a timeout is about.

## Decision drivers

- No fact lives only in a picture.
- A diagram works in print and in a PDF, and a change to it can be reviewed.
- D2 marks annotations as alpha.

## Considered options

- Allow static annotations in every view, within limits
- Allow annotations with `steps`, so that they play as an animation
- Keep annotations forbidden outside sequence diagrams

## Decision outcome

Chosen option: static annotations within limits, because they add emphasis without adding a second place for facts.

- At most two per diagram, in every view.
- The marks `circle`, `box`, `cross` and `arrow`, and `trace` on a connection.
- Each note points at a fact that the text of the page already states.
- No `lasso`, which needs a class or a glob, and no board caption, which repeats the prose.

## Consequences

- Good, because a view can point at the place a risk or a timeout is about.
- Bad, because their syntax may still change while D2 marks them as alpha.
- Bad, because a mark can cover a nearby label: in a test, a `circle` covered part of an edge label. The skill looks at the preview before it asks for the yes.
- CR-STY-10 checks the number and the marks. Whether a note matches the page is for the skill to judge, because a script cannot.

## Pros and cons of the options

- **Animation with `steps`:** good for explaining a sequence of events. It does not work in print or in a PDF, is hard to review as a change, and is a second alpha feature.
- **Keep them forbidden:** good, because nothing depends on alpha syntax. The reader gets no pointer to the critical place.
