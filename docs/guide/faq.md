# FAQ

## What if Node 24 is missing?

The skills still interview and write, and they tell you which checks did not run. The checks need the `arc42-companion` command-line tool, which the skills start through `npx` at the plugin's own version.

## Does it work for documentation that isn't in English?

Yes, on a best-effort basis. The skills write in your documentation's language and keep its headings. Headings it has no translation for are proposed for you to confirm.

## Where do I review a write?

In the chat, always: every write message shows what changed, grouped by entry. Outside VS Code, a large write (a changed diagram, an added, removed or moved section, or 10 or more change lines) also opens a Review page in your browser with cards and the diagrams. In VS Code, each file opens in a diff view, and with Claude Code 2.1.323 or later the plugin's review pane opens beside the chat: the same cards and diagrams, with **Yes, stage it** and **No, undo it** buttons. The pane is a mod: it runs JavaScript on your machine, without a sandbox, and Claude Code ignores it on older versions.

## AsciiDoc? Antora?

Both. Each arc42 documentation is written in one format, Markdown or AsciiDoc, which you confirm when you set it up. If you have several, for example one per repository, each can have its own format. AsciiDoc pages can also be part of an Antora site. The skills never convert one format into the other.

## My system is spread over several repositories

Set up a System documentation in one repository and a Subsystem documentation in each of the others. `/arc42-setup` links them together.

## Is this an official arc42 project?

No. arc42-companion is an independent project, not affiliated with or endorsed by the arc42 authors.
