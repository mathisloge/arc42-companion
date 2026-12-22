<a id="adr-0018"></a>
# ADR-0018 v1 adds `arc42-purpose` for 1.1 and `arc42-constraints` for chapter 2, before the goals

| | |
|---|---|
| Status | accepted |

v1 started with stakeholders, quality goals, scenarios and the glossary, and left chapters 2–9 and 11 to later skills (ADR 0013). In use, two gaps showed. No skill knew what the system was for, so every interview started generic. And nothing kept constraints apart from goals: the goals skill could only point a project goal at chapter 2 and leave it there.

v1 now has two more skills, run right after `arc42-setup`: `setup → purpose → stakeholders → constraints → glossary → goals → scenarios → check`.

- **`arc42-purpose`** owns 1.1, arc42's Requirements Overview. Its stages are Why → Success → Functions → Horizons (Next and Later) → Non-goals → Requirement sources. Every method we found puts business goals or purpose before constraints and quality goals: arc42 tip 1-3, the arc42 Inception Canvas, ATAM step 2, the QAW and Volere §1.
- **`arc42-constraints`** owns chapter 2. Its gate, "imposed on you, or chosen by the team?", keeps decisions and assumptions out. Chapter 2 is read by the goals skill, so that it does not propose a goal that a constraint already settles.

## Considered Options

- **Setup asks for the purpose and writes 1.1**: rejected. Setup runs once, and its name hides a job that is revisited as the project grows. It would also mix mechanical setup with a refinement conversation.
- **The purpose in chapter 1's lead paragraph instead of 1.1**: rejected. 1.1 is already the first thing a reader meets. The template, adopted documents and the chapter map all expect 1.1, and a lead paragraph has no anchor to link to.
- **Constraints in v2**: rejected. The goals skill would keep proposing goals that are constraints, and stakeholders' restrictions would be lost until then.

## Consequences

- v1 has eight skills. Each adds one description line to a session; its full text loads only when it runs.
- 1.1 joins the chapter map with the fixed anchor `section-requirements-overview`.
- `arc42-setup` only scaffolds, records, adopts and attaches. Its next step is `arc42-purpose`.
- Project goals and fixed restrictions found by the goals skill and its challenge round go to `arc42-constraints`, not to the user.
