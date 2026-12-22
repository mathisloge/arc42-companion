<a id="adr-0026"></a>
# ADR-0026 Skills present through text rules and the CLI; a write is reviewed unstaged

| | |
|---|---|
| Status | accepted |

**Partly supersedes ADR 0017** (the Entry shown as a diff before it is written) **and ADR 0020** (each move shows the source diff); everything else in both stands.

**Partly superseded by ADR 0027:** the Change summary is grouped by Entry; `changes --open` opens the editor's diff view only inside VS Code and elsewhere opens a Review page for a large write; the review-pane mod draws on every surface except the terminal; the terminal pass of the release check reads the Review page. Everything else stands.

**Partly superseded by ADR 0028:** besides its one run-command call per write, the review-pane mod imports the review view's types, an import erased before it runs. Everything else stands.

In a real brownfield session with `arc42-views` and `arc42-decisions`, the chat was hard to read:
- proposals came as page markup (`xref:building-block-view.adoc#bb-rover-control[RoverControl]`);
- diffs came as long table-source lines, some cut short by hand;
- a stage did not say where in the page it landed;
- the agent asked the architect to judge a diagram nobody had rendered;
- the full diff sat behind a scratchpad path;
- one message mixed an approval with the next question;
- the agent filtered `check --json` with Python one-liners in front of the user.

The architect approved text they had not really read.

Claude Code in VS Code and in the terminal are the required hosts; the plugin goes to other agent hosts later. What every host renders in common is GitHub-flavoured Markdown, a shell and tool calls (what agent hosts can render, archived issue #242). No host shows a diff of a *proposed* change, and an MCP image reaches the user only as a thumbnail in the VS Code tool row and as `[Image]` in the terminal (what a Claude Code plugin can show, archived issue #250).

**The core is text rules in the skills plus the tool package's CLI.** No MCP server ships.

- **A stage stays in chat.** Its message has:
  - the question in plain words;
  - the proposal as it will read (names with their one-line purpose, never markup);
  - its place as `Page › section — [path:line](…#L<n>)`, which `place` prints (a terminal hides a link's target, so the path and line form the link's label);
  - its sources as links.
- **Every write is reviewed unstaged.**
  - The skill writes the page and leaves the change unstaged. Earlier approved writes are staged, so the unstaged change is exactly the proposal.
  - The editor's diff view and preview open on their own.
  - Yes runs `git add`, no runs `git restore`. The skill never commits.
  - The chat shows the **Change summary** that `changes` prints, by Entry and field, and never a source diff.
  - This replaces "show the full diff, then write".
- **Workspace fallback.** Without a git repository, or when the page already has changes the skill did not make, the proposal is shown in chat before the write, and the skill never stages or restores that page.
- **Diagrams.**
  - `d2 preview` renders the change with D2.js and rasterises it to PNG with resvg-wasm and one bundled font.
  - The agent reads the PNG before it asks; the user opens it in an editor tab.
  - When rasterising fails, the change comes as text lines.
- **Tool output is read as printed.** `check` and `todos` filter by `--unit` and `--owner` themselves. A skill never runs `--json` and never pipes a subcommand into another program.

**Claude Code gets one extra: a review-pane mod.** It draws the Change summary and the diagram's After and Before beside the chat, with Yes and No buttons that run `git add` or `git restore` and start the next turn.
- The skill calls its `review_write` tool with the paths of the written files when the tool is present, never in the workspace fallback. The mod runs `changes` and `d2 preview` itself, so its summary is the chat's.
- Nothing depends on it: without it, the chat message and the git review are the same. It needs Claude Code 2.1.323 or later and runs unsandboxed JavaScript.
- The plugin's components were skills only (packaging §1). They now include this one mod.

## Considered Options

- **An MCP server for presentation** (rendered Entries, diffs and images as tool results): rejected while no required host shows MCP images or MCP Apps in the reply. It would also add a component kind every provider must run. Reconsider when a required host renders them.
- **Show the full source diff in chat, then write (the old rule)**: rejected because a table row or an AsciiDoc block reads as markup, and long diffs got cut short by hand.
- **A source diff in a scratch file that the user opens**: rejected because nobody opened it, and the editor already has a better diff view of the real file.
- **`AskUserQuestion` with previews for stages**: rejected because it is Claude-only, and the core must not depend on a Claude-only feature.
- **A place written as a Markdown link with the section as its label**: rejected because a terminal with OSC 8 hyperlinks hides the path and line, and a relative target does nothing on click (terminal file links, archived issue #254).

## Consequences

- The tool package gains `changes`, `place`, `markup` and `d2 preview`, plus `--unit` and `--owner` on `check` and `todos`. It bundles Source Sans 3 (OFL).
- Previews go to the git-ignored `.arc42/sketch/`. The agent can now judge a rendered layout, so the earlier rule that the eye check is the architect's alone goes.
- A View chapter's transcription is no longer an exception: it is an unstaged write like any other, and "no" restores the page with git.
- Readable chat is graded on every eval case by one shared set of criteria (AC-CHAT). The review-pane mod is a third test seam, tested by `claude plugin test`.
- Terminal rendering and the mod are checked by hand at each release.
