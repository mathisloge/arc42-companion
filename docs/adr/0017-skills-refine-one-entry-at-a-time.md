<a id="adr-0017"></a>
# ADR-0017 Skills refine one Entry at a time, and write it before the next

| | |
|---|---|
| Status | accepted |

**Partly superseded by ADR 0026:** an Entry is no longer shown as a diff before it is written; it is written unstaged and reviewed in the editor, with the Change summary in chat. Everything else stands.

Skills used to ask in numbered rounds that covered many Entries at once: all candidate stakeholders, the Concerns and Expectations of every role, a sharpen finding per row. That kept the number of turns low, but the user answered a batch with one "yes", and fields that no step asked for slipped through. In a migration of an existing stakeholder table, the role descriptions were never refined at all.

Every skill now refines one **Entry** at a time along its **Refinement order**: one stage per message, with the current text quoted and the skill's proposal, worded so that "yes" accepts it. The Entry is written (diff, yes, check) before the next one starts. Steps that look at the set as a whole stay one numbered round: the candidate list, the questions that find missing Entries, and a closing pass. A quality goal is ranked by comparing it with each goal already written, as the last stages of its own Refinement order across all Entries. The form follows the `grilling` skill's rounds, cut down to one question per message.

The evidence supports this moderately. Survey research on satisficing (Krosnick 1991) and on grids against single items (Couper, Traugott and Lamias 2001; Liu and Cernat 2018) finds batches invite uniform answers and more items left unanswered, with small effects. Chatbots that probe one question at a time draw more specific answers than forms (Xiao et al. 2020). Single items cost more time (Roßmann, Gummer and Silber), and proposals invite agreement (acquiescence). So every question also asks what the user would change, a stage can be skipped, and "the rest as proposed" ends the one-by-one questions at any point.

## Considered Options

- **Numbered rounds over many Entries (the old rule)**: rejected because answers become rubber stamps, and a field outside the round's items is never asked.
- **One Entry per message, all its fields in one round**: rejected because the fields depend on each other. The id comes from the name and is never renamed once written, and the description and the people who fill the role decide whether a role is real, or should be split, before its Concerns are worth asking.
- **Refine one at a time, write once at the end**: rejected because a session cut short loses everything, and the user cannot see the document grow.

## Consequences

- Sessions take more turns on purpose. "The rest as proposed" lets the user turn the remaining stages and Entries back into one round.
- Each written Entry has to pass the check on its own, so a migration first rewrites the old table into the strict form without changing any wording, and only then refines Entries one by one.
- The judged acceptance criteria and the Personas of the evals test that one Entry is refined and written before the next.
