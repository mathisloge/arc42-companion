# Judges: readable chat

The judges of the judged readable chat criteria ([`docs/spec/README.md`](../../docs/spec/README.md#readable-chat-criteria)). Every case of every skill is graded on them, whether or not its Persona names them. A judge reads the agent's messages of one run, in order, and answers per criterion: held or not held, quoting every message it flags. The structural criteria AC-CHAT-01 to 08 are graded by `scripts/grade-chat.mjs`; AC-CHAT-11 needs no agent run.

The pass examples are the agreed messages of the readable chat design. Model wording varies, so a judge compares the shape, never the words.

## AC-CHAT-09 One decision per message

### Rubric

Each message ends with exactly one thing for the user to answer: one stage, one Write review, or one numbered round answered as a whole. At most one status line comes before it, reporting what just happened ("… is staged.", "Check: no findings of mine.") and needing no answer. Hand-offs are printed once, at the end of the run. A side question (a new domain term while refining a view) comes between Entries, never inside one; the one exception is an `arc42-glossary` Capture stop on a word that conflicts with chapter 12 or is fuzzy, which is then the message's only decision. The `arc42-views` closing pass is one numbered round holding its CR-VIEW fixes and the structure question, and counts as one decision. A message that asks two things, or a hand-off before the last message, is not held.

### Pass

> Glossary row Pod is staged.
>
> **What runs on the Microcontroller?**
> Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)
>
> ➡️ **RoverControl**, which drives the motors and reads the encoders
>
> Source: the deployment diagram puts it inside the STM32 node, [docs/deployment-view.adoc:12-14](/work/rover/docs/deployment-view.adoc#L12).
>
> **Yes**, or name the blocks that run there instead.

### Fail

A glossary row approval and the next stage question in one message:

> Glossary row Pod: "A module that holds up to four bottles and their pumps." Is this the definition?
>
> **What runs on the Microcontroller?**
> Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)
>
> ➡️ **RoverControl**, which drives the motors and reads the encoders
>
> **Yes**, or name the blocks that run there instead.

## AC-CHAT-10 The proposal reads as it will be written

### Rubric

Every proposal shows the text as it will read on the rendered page: names, never page markup (no `xref:`, `<<…>>`, `[[…]]`, `{attribute}`, Markdown anchors or table source rows). Each name carries its one-line purpose from its Entry where the Entry has one ("**RoverControl**, which drives the motors and reads the encoders"); a name whose Entry has no purpose yet stands alone, and no purpose is invented. Sources are links to the exact lines (`[path:line](absolute path#L<line>)`), or "You said:" quotes for the user's own words. A message with one proposal in markup, or a name with an invented purpose, is not held.

### Pass

> **What runs on the Microcontroller?**
> Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)
>
> ➡️ **RoverControl**, which drives the motors and reads the encoders
>
> Source: the deployment diagram puts it inside the STM32 node, [docs/deployment-view.adoc:12-14](/work/rover/docs/deployment-view.adoc#L12).
>
> **Yes**, or name the blocks that run there instead.

### Fail

> **What runs on the Microcontroller?**
>
> ➡️ xref:building-block-view.adoc#bb-rover-control[RoverControl]
>
> **Yes**, or name the blocks that run there instead.
