# Hand-off

Every run ends with a hand-off list. It names the next skills and what each should pick up; the user runs them. A skill's `SKILL.md` lists its own items; this file gives the chain, who owns what, and the form.

## Chain

`arc42-setup` → `arc42-purpose` → `arc42-stakeholders` → `arc42-constraints` → `arc42-quality-goals` → `arc42-quality-scenarios` → `arc42-views` → `arc42-concepts` → `arc42-decisions` → `arc42-risks` → `arc42-check`,

with `arc42-glossary` loaded throughout: every other writing skill loads it right after orienting, so it has no place of its own in the chain.

The chain is a default, not a gate; the only content gate is the Why. Name the next skill by what is missing: a design-first architect may go from the purpose straight to a sketch in `arc42-views`. Any skill also runs on its own against an existing unit. When no item of a run names the next skill in the chain and that skill's chapter is Not yet written, add it in its place in the order below: "`arc42-stakeholders`: write 1.3 Stakeholders." A skill with no place in the chain (`arc42-glossary` run on its own) names as next the first chain skill, from the start, whose chapter is Not yet written, else `arc42-check`.

## Who picks up what

| Owner | Picks up |
|---|---|
| `arc42-setup` | the Setup record, scaffolding, 1.4 Documentation conventions, Antora files, attaching a subsystem, adopting a unit in another repository |
| `arc42-purpose` | 1.1: Why, Success, Functions, Horizons, Non-goals, Requirement sources; purpose text found elsewhere in chapter 1 |
| `arc42-stakeholders` | 1.3: roles, Concerns, Expectations, Major stakeholders, temporary ids made permanent |
| `arc42-constraints` | chapter 2: architecture constraints, project goals and fixed restrictions found by other skills |
| `arc42-glossary` | chapter 12 (not its Q42 tags table): terms, definitions, Avoid words; a rename, merge, split, remove or Sharpen of a term; local terms that look system-wide (in the System documentation) |
| `arc42-quality-goals` | 1.2: ranked goals, Headline measures and Floors, ranks and Guarantees, the goals a subsystem lists |
| `arc42-quality-scenarios` | chapter 10: Quality scenarios, Further quality goals, Fitness functions, the quality tree |
| `arc42-views` | chapters 3, 5, 6 and 7: the context and its Communication partners, building blocks, runtime scenarios, deployment, and their diagrams; partners and interfaces with no home in the System documentation |
| `arc42-concepts` | chapter 8: rules several blocks follow, named by another skill; the domain model; local concepts that look system-wide (in the System documentation) |
| `arc42-decisions` | chapters 4 and 9: draft ADRs (a team choice found while writing, a late goal), ADRs to review, Approaches |
| `arc42-risks` | chapter 11: risk lines, one per risk, *cause → consequence, source link* (an assumption, an open option) |
| `arc42-check` | the consistency check over every unit, cross-repository links included; after a writing skill when other units may be affected |
| `user (chapter N)` | work in a chapter no skill above owns |
| `user` | work outside every chapter: a new page, a change left uncommitted in another repository |

## Form

One line per item: `<owner>: <what to pick up>`. Write the owner exactly as in the table: a skill name in backticks, `user (chapter N)`, or `user`. When the skill is to run in another unit, name the unit after it: "`arc42-quality-goals` in the System documentation: …". The mode the owner should run (Sharpen, rename, merge …) opens the text after the colon, so the owner stays exactly as in the table: "`arc42-glossary`: Sharpen chapter 12, add the Avoid column (Pod: module, dispenser)".

Print the list under the heading "Hand-off", one plain list item per line in exactly this form: no numbers, no bold, no other wording of the owner. When your `SKILL.md` quotes an item's text (in quotation marks), copy it word for word after the colon; your own details follow it after a comma.

```markdown
- `arc42-setup`: Revise, scaffold 1.4 with the Diagram guide
- `arc42-concepts`: next by default; nothing named for chapter 8 in this run
```

Order: skills in chain order, with `arc42-glossary` right after `arc42-constraints`, then `user (chapter N)` by ascending N, then `user`.

Every run also hands off, when it applies:

- each finding of the check that you could not fix, with its rule id, under its owner;
- the steps not validated because the run command did not run, with the install line from `run-command.md`, under `user`;
- draft ADRs under `arc42-decisions`: in full from the quality skills (`adr-templates.md` section 2), as one-line titles with their source from every other skill (the decision as an imperative phrase); risk lines, one per risk, *cause → consequence, source link*, under `arc42-risks`.
