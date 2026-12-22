<a id="adr-0027"></a>
# ADR-0027 The Change summary is grouped by Entry, and a large write opens a Review page outside VS Code

| | |
|---|---|
| Status | accepted |
| Date | 2026-12-10 |

**Partly supersedes ADR 0026**: the editor's diff view opening on every host, the review-pane mod drawing in the terminal, the flat Change summary "by Entry and field", and the manual terminal check reading only the chat. Everything else in ADR 0026 stands: every write is reviewed unstaged, yes runs `git add` and no runs `git restore`, the chat holds the Change summary and never a source diff, and nothing depends on a view.

**Partly superseded by ADR 0028:** the CLI lays out one review view, which the review pane and the Review page both draw; renderers decide only each block's look and their interaction, and the Review page has no collapsed sections. Everything else stands.

In a brownfield restructure of chapter 10 (a page not in plugin form rewritten into quality goals with their scenarios), the review pane showed a flat list of `Added:` and `Removed:` lines:
- the same scenario appeared as a removed table row and an added Entry;
- a renamed id (`QS02` → `QS-02`) appeared as a Removed/Added pair;
- every line repeated its place;
- the removed template paragraph took as much room as the new goals.

The architect could not tell what the write had done to each Entry. This is the failure ADR 0026 set out to fix.

The view was also tied to one host. In the Claude Code terminal, a required host, the pane draws no diagrams, and `changes --open` opened nothing. A large write had only the chat text and file paths.

What the hosts can draw (map #14, tickets #15 and #16):
- A Claude Code mod draws only the engine's elements, not HTML.
- `Svg` is drawn on every mod surface except the terminal (VS Code, the desktop app, mobile).
- A mod cannot serve HTTP.
- Agent hosts cut off a blocking command after 10 to 30 seconds, so no tool call can wait for a click in a browser.

**One grouped Change summary, worked out once by `changes` and shown three ways that never disagree.**

- **The model.** `changes` groups the change by Entry, nesting each child Entry under the Entry whose heading holds it. It reports a rename only when the old and new Entry share an anchor, never by similar text. It splits a changed field into word-level segments.
  - **A restructure** (old side not in plugin form, new side in plugin form) reads each side in its own form. Old text that reappears unchanged inside a new Entry is matched to that Entry.
  - **Old text found nowhere** is listed under "Removed or reworded" and never hidden.
  - **Renderers decide presentation only:** layout, collapse and badges. They never decide what changed. `--json` carries this model in place of the flat list.
- **In chat**, on every host:
  - a counts line, then the Entries as a nested list;
  - renames as `(was X)`;
  - a changed field as its changed words in context;
  - any long text cut at about 100 characters, ending in `… (n words more)`.
- **In the review pane**, on every Claude Code surface except the terminal (VS Code, the required host, and the desktop app and mobile, which are not tested):
  - Yes and No at the top, then one card per Entry;
  - removed text and diagrams collapsed behind a button.
  - In the terminal the mod opens no pane, and the user answers in chat.
  - The CLI cannot tell whether the mod is loaded. In the desktop app, which is not VS Code, a large write therefore also opens a Review page next to the pane. This duplicate is accepted on a host that is not required.
- **In a Review page**, outside VS Code and only for a large write (a diagram changed; a section was added, removed or moved; or the chat text has 10 or more change lines):
  - **The page.** `changes --open` writes one self-contained HTML file into the git-ignored `.arc42/review/` and opens it in the browser (`$BROWSER` first). It prints the page's path as the last line of the Change summary.
  - **Display only.** The page shows everything in full, with the diagrams' before and after. It has no buttons and no server: the answer is always given in chat.
  - **A small write** opens nothing, because it is easy to follow in chat.
- **The CLI chooses what opens**, by host and by size, in tested code. Skill text never checks the host. A skill still runs `changes <file>… --open` on every write, copies its output line for line (the `Review page:` line included), and calls `review_write` when the tool is present.
- **The shared skill reference changes in two places:**
  - its description of `changes --open` ("elsewhere it opens nothing") gives way to the host and size rule;
  - the workspace fallback passes `--open` too, so a large proposal also gets a Review page.

## Considered Options

- **Yes and No buttons in the browser, through a detached local server that the agent polls next turn** (ticket #16): rejected. It needs a server, a decision endpoint, a per-run token, Host and Origin checks, an exception from the sandbox, and a rule for an answer given in both places. The chat already takes the answer on every host.
- **A read-only local server with live reload**: rejected. The review pane already covers VS Code, and a terminal over SSH has no browser to reach it.
- **One self-reloading `latest.html` instead of one page per write**: deferred. A timed reload resets collapsed sections and flickers. It is a later improvement.
- **The package renders HTML for both the pane and the page**: rejected because a mod cannot show HTML.
- **A client-rendered JavaScript bundle reading `--json`**: rejected. It is an asset to ship, needs a browser to test, and is a second rendering of the model.
- **Keeping the flat `changes[]` beside the grouped model**: rejected. That is two shapes for one consumer, the mod, which ships in lockstep.
- **Renames by similar text above a threshold**: rejected, because a Change summary the user must trust does not guess.
- **The skill detects the host and passes `--html --open`**: rejected because host checks in skill text are untested.
- **The pane and the page together in the terminal**: rejected. The CLI cannot tell whether the mod is loaded, and the terminal pane cannot draw diagrams.
- **A page for every write, or a Setup record setting to switch it**: rejected. One tab per small write is noise, and the fixed size trigger keeps small writes quiet.
- **Accepting single Entries of one write**: rejected because it breaks "one write, one review, `git add` or `git restore`".

## Consequences

- `changes` gains the grouped model, the restructure matching, the counts line, the cut rule and the Review page. `--json` replaces its flat `changes[]` with the grouped Entries (not a breaking change by ADR 0014). The CLI gains a `browser` adapter beside `editor`. There is no new runtime dependency: word segments use the package's own sequence code, and the page is built from strings.
- The summary's English fixed words grow by `restructured`, `reworded`, `Removed or reworded`, `was`, `words more`, `section text changed`, `template text` and `Review page`. They are still not Labels in v1.
- The review pane draws the grouped model on every surface except the terminal. Its minimum Claude Code version stays 2.1.323.
- `shared/companion/` changes as above, and the skills' copies are rebuilt.
- The glossary gains **Review page**.
- The manual release check's terminal pass reads the Review page of the transcript's large writes. Pre-tests set `BROWSER` to a no-op, so eval runs never open tabs.
- Old Review pages stay in `.arc42/review/` like the sketches in `.arc42/sketch/`; nothing cleans them up.
- The Review page works on any host with a shell and a browser, but only Claude Code is tested.
