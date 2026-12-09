---
name: arc42-purpose
description: Find, write and sharpen the purpose of a system in an arc42 document (section 1.1, Requirements Overview): why it exists, what success looks like, what it does now and grows into, its non-goals and where its requirements live. Use when the user talks about the purpose, mission, vision, roadmap horizons or requirements overview, right after arc42-setup, or to sharpen an existing 1.1.
---

# arc42-purpose

Finds, writes and maintains the **Purpose** of one Documentation unit in section 1.1, arc42's Requirements Overview. Every later skill reads 1.1 to make its proposals fit the system, so it runs first after `arc42-setup`.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, propose before asking, refine one Entry at a time) bind every step here.

**Files this skill may touch:** the page holding 1.1, and `arc42.yml` when the detection procedure ran. Purpose text elsewhere in chapter 1 is read and quoted, never edited.

## The Entry and its Refinement order

1.1 is one **Entry**. Its stages, one per message, in this order: the business goal decides which functions count as main, the horizons grow out of the functions, and non-goals are drawn against both.

1. **Why**: one to three sentences: the problem the system solves, for whom, and what it replaces. Users and the current state belong here, not in stages of their own. No technology and no architecture. Question: "Why does <system> exist, and for whom?"
2. **Success**: the business goal the system serves, measurable, with its horizon: "300 regular customers by the end of 2027". A business result, never a product quality. Not in a subsystem. Question: "Which business goal does <system> serve, and by when?"
3. **Functions**: three to five fundamental functions or use cases, one line each; in a subsystem one to three, its own (see Subsystem). They are the **Now** horizon. Question: "What are the main functions of <system> today?"
4. **Horizons** (optional):
   - **Next**: one to three goals the system grows into. Each names what the architecture keeps cheap to change for it, a coarse timeframe at most, and a link to its milestone in the tracker where one exists.
   - **Later**: one to three themes, phrased as a problem or a possibility, each marked "not designed for", with what would trigger a revisit, in the form `references/form.md` gives. No dates, no technologies, no plans.
   - Nothing beyond Later: fold every further horizon into Next or Later.

   Question: "What does <system> grow into next, and later?"
5. **Non-goals** (optional): what could reasonably be a goal but is deliberately not one. A dropped function or aim; where the system ends towards its neighbours is chapter 3's context, not a non-goal. Question: "What is <system> deliberately not meant to do?"
6. **Requirement sources** (optional): links to where the requirements live (backlog, specification, tickets, milestones). Linked, never copied. Milestones are project management: link the tracker's milestones, never copy their names, done-criteria or which one is active. Question: "Where do the requirements of <system> live?"

Propose each stage from evidence before asking it, and name the source: the README, the repository description, package metadata, the route or command names, the issue tracker URL, an existing 1.1, purpose text elsewhere in chapter 1. The whole of 1.1 stays under one page. The exact form, both formats, is in `references/form.md`.

## 0. Orient, without questions

1. Follow "Orient without questions" in `skill-behaviour.md` (find the unit, read `arc42.yml` or run the detection procedure, read 1.4).
2. Read chapter 1 through the chapter map: 1.1, and any purpose text outside it (chapter 1's lead paragraph, sub-sections without a chapter-map key such as "Project Vision", "Vision", "Roadmap" or "Milestones"). Read the README, the repository description and the package metadata. In a Subsystem documentation, also read the System documentation's 1.1, reached as `skill-behaviour.md` says.
3. Run "Resume first" of `skill-behaviour.md` for 1.1. This skill has no Why gate: it writes the Why the other skills wait for.
4. Load the glossary as `skill-behaviour.md` "Load the glossary" says: the purpose is often where the core domain terms first appear.
5. Choose the mode:

   | Found | Mode |
   |---|---|
   | no arc42 unit at all | none: hand off to `arc42-setup` and stop |
   | the chapter map records `"1.1": absent` | none: write nothing (`skill-behaviour.md`, Nothing into an `absent` chapter), hand off "`arc42-setup`: Revise, scaffold 1.1" and stop |
   | 1.1 Not yet written, empty, or only "TBD" | **Create** |
   | 1.1 holds content | **Update** |
   | `mode: subsystem` | **Subsystem**, then Create or Update as above |

**Done when** the mode is chosen, the Open points of 1.1 were offered (or none exist), every piece of purpose text found is mapped to the stage it fits, and the glossary is loaded (or its fallback is planned).

## Create

1. **Refine 1.1** along its Refinement order, one stage per message. Where purpose text sits outside 1.1, quote it as the stage's current text ("Now: …", with its sub-section).
2. **The Why gate.** Every other writing skill waits for the Why and hands back here without it. So once the Why is settled, 1.1 gets written in this session: Success or Functions the user cannot answer yet become Open points under their Label (`references/form.md`), and skipped optional parts are left out. When the user cannot say the Why either, 1.1 stays Not yet written: write nothing, and say that the other writing skills will hand back here until the Why exists.
3. After the last stage, go to "Write and verify".

**Generic answers.** A Why such as "to help our customers", a Success such as "be the market leader" or "be the best shop in the region", a Next such as "make it smarter over time", or a Non-goal nobody would expect anyway fits any system. Challenge it once, as `skill-behaviour.md` says, with a concrete version from the evidence: "'Be the best shop in the region' fits any shop. How many orders a month, by when? I propose 2,000 by the end of 2027." When the user still has no fact, the stage becomes an Open point; for the Why, 1.1 stays Not yet written.

**Done when** Why and Functions are drafted (and Success, outside a subsystem), Functions and Success each as text or as an Open point, each stage was answered or skipped, and every draft passes the anti-patterns below.

## Update

Read the user's request as one operation; when it is open ("review the purpose"), run **sharpen**.

| Operation | Rule |
|---|---|
| edit | One stage changes; ask again every stage after it. |
| sharpen | When 1.1 is not in the strict form, the first write only restructures it, with no wording changed, in a Write review of its own. Then run the eight questions of `references/companion/no-boilerplate.md` on the existing text, and refine each stage, quoting its current text and each sentence a question flagged, with a proposed rewrite where an anti-pattern sits. |

**Anti-patterns** (fix each on its stage, with a proposal):

| Anti-pattern | Fix |
|---|---|
| A solution description as the purpose ("A microservice that…") | Ask the problem and for whom; the solution goes to `arc42-decisions` (chapter 4). |
| Feature dump or copied user stories | Keep three to five fundamental functions (one to three in a subsystem); link the rest under Requirement sources. |
| Marketing language ("best-in-class", "seamless") | Propose a plain sentence someone could disagree with. |
| Success restated as a quality ("fast and reliable") | Propose the business goal it serves; the quality goes to `arc42-quality-goals`. |
| Success with no measure or horizon | Propose a number and a date. |
| A copy of the requirements | Replace it with a link under Requirement sources. |
| A copied milestone table | Link the tracker's milestones; what they lead to goes into Next and Later. |
| False precision in Later (dates, chosen technologies, step plans) | Keep the theme and its revisit trigger; move a concrete part to Next. |
| More than two horizons after Now ("long-term", "very long-term") | Fold them into Next (what the architecture keeps cheap) and Later (the rest). |
| Longer than a page | Propose what to cut or link. |
| A sentence about the document ("This section describes the requirements of the system.") | Delete it; 1.1 starts with the Why. |

Keep what is already right; a rewrite changes the words only where an anti-pattern sits.

**Done when** the requested operation is drafted, and after a sharpen every stage passes every anti-pattern or the user declined the rewrite.

## Subsystem

1.1 of a Subsystem documentation holds the Why and the Functions of the subsystem, optionally its Horizons and Non-goals, and a last line linking the System documentation's 1.1 (`references/form.md` section 3). No Success: the business goal is the system's. Its Functions are one to three: the ones this subsystem contributes to the system's Functions, proposed from the subsystem's own evidence. The system's 1.1, linked by that last line, holds the rest: never copy or restate a system Function here, and never pad the list to reach three. A purpose that reads system-wide goes into the hand-off for the System documentation. When the System documentation cannot be reached, ask the user for the link and say it stays unverified (CR-LNK-08).

**The system's Why** (ADR 0022). When the System documentation's 1.1 is Not yet written, missing or holds no Why, the subsystem's 1.1 is written all the same: the system's Why is never asked as a stage and never waited for. The hand-off offers it once: "`arc42-purpose` in the System documentation: write the system's Why." When the System documentation cannot be reached, make no such offer.

**Done when** the Why and one to three Functions of the subsystem's own (or an Open point) are drafted and the up-link is set.

## Write and verify

Follow "Write and verify" in `skill-behaviour.md`, with the strict form of `references/form.md`, for 1.1. Your own part:

- **Heading:** when the page has no 1.1 heading yet (a record with no `1.1` key, never one that records it `absent`), add it under chapter 1 with the anchor `section-requirements-overview`, before 1.2.

**Done when**, besides the shared conditions: only the 1.1 page and, after detection, `arc42.yml` changed, and the hand-off list is printed.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

- `arc42-stakeholders`: next by default; the groups the Why names that 1.3 lacks.
- `arc42-views`: instead of `arc42-stakeholders` as the next skill, when the architect wants to start from a sketch (design-first).
- `arc42-constraints`: a deadline, budget, mandated technology or rule that came up.
- `arc42-quality-goals`: a quality that came up as Success or in the Why.
- `arc42-quality-scenarios`: each Next item, as a change scenario ("Next: a second client for the telemetry, kept cheap").
- `arc42-purpose` in the System documentation: a purpose that reads system-wide, and once, while the system's 1.1 holds no Why yet, "write the system's Why"; both when run in a Subsystem documentation.
- `user (chapter 1)`: purpose text outside 1.1 that 1.1 now holds, to delete (name each sub-section); personal email addresses found in chapter 1 outside 1.3.
- `arc42-decisions`: solution text moved out of the Why, as chapter 4 candidates.
- `arc42-risks`: each Later item, as an open option, one line each, *cause → consequence, source link*.
