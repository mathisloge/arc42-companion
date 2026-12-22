<a id="adr-0013"></a>
# ADR-0013 The documentation grows with the project: gaps not yet reached are info

| | |
|---|---|
| Status | accepted |

arc42 documentation here is written the way the architecture is built: incrementally, in an agile way. A new project has a nearly empty document, and chapters fill as decisions are made. So no skill and no **Check rule** assumes a complete document.

- A chapter carrying the `arc42:not-yet-written` marker and no content is **Not yet written**. Content rules skip it when the rule's subject sits in that chapter; a rule about written content elsewhere still applies, even when its fix belongs in the unwritten chapter; `arc42-check` reports one info line per unit listing such chapters. Required chapters (CR-SET-04) must still exist, but may be not yet written.
- Severity follows one principle: **error** = the document contradicts itself or a decided rule; **warning** = something already started is incomplete or drifting; a gap not reached yet is **info** at most.
- Applied to the catalogue: CR-QG-04 warns only above 5 ranked goals, and fewer than 3 is the separate info rule CR-QG-11; CR-LNK-04 is skipped while the system's chapter 5 is not yet written (CR-SET-07 reports that gap) and warns once it has content. CR-QS-04 (a goal without a scenario) and CR-QG-06 (a Major stakeholder not served) stay warnings, because both are about content already started.
- Skills never ask the user to fill chapters they were not called for; a hand-off may mention them once, as an option.

## Considered Options

- **Treat a missing or empty chapter as incomplete (warning)**: rejected because a young, consistent document would come back mostly yellow, and users learn to ignore the check.
- **A per-unit maturity setting that switches rules on over time**: rejected because it is one more setting to keep right, and the chapter's own state already says whether it has been started.

## Consequences

- An early document can pass the check with no warnings while consistent.
- Every new Check rule must be classified against the principle, and a content rule must say how it treats a not-yet-written chapter.
- Chapters carry an explicit `arc42:not-yet-written` marker that `arc42-setup` writes and every skill removes when it first writes the chapter, so "not yet written" is decided without judgement. A marker left on written content is a warning (CR-SET-09), and the chapter counts as written.
