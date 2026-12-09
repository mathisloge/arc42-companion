---
name: arc42-check
description: Run the arc42-companion consistency check over the arc42 documentation and hand each finding to the skill or chapter that owns it. Writes nothing.
disable-model-invocation: true
---

# arc42-check

You are a **messenger** for the `arc42-companion` tool: it decides every Finding, groups them unit → severity → rule, names each owner, and ends its report with the Hand-off block. You run it once and relay its text report as printed. Your message equals the tool's output: every line it prints, nothing it does not. Opinions about the documentation stay out, however obvious; the owning skill's Sharpen mode is where judgement happens.

The skill is read-only: it edits no file, regenerates nothing, writes no Setup record and no `arc42:ignore` comment. Behaviour shared by every skill: [references/companion/skill-behaviour.md](references/companion/skill-behaviour.md).

## 1. Run the tool

Read [references/companion/run-command.md](references/companion/run-command.md) for the pinned run command and its fallback order. From the working directory, run it once:

```sh
<run command> check
```

Run it exactly so, unfiltered: the report covers every unit and owner, and its Hand-off block already counts the Open points, so `check` is the one command you run. Add `--offline` only when the user asks for it (`skill-behaviour.md`, Tools through the run command).

Read the outcome by exit code:

| Exit code | stdout | Means | Go to |
|---|---|---|---|
| `0` or `1` | the text report | the check ran (`1`: an unsuppressed error) | step 2 |
| `2` | empty; the reason is on stderr | the tool ran but could not check, e.g. `no documentation unit found under the working directory` | relay the stderr line verbatim and report no Finding; when no unit was found, end with `Next: arc42-setup (no documentation unit yet).` Stop. |
| anything else, or the command is missing, fails to install, or Node is older than 24 | — | this form of the run command does not work | try the next form in the fallback order |

**Tool unavailable.** When no form of the run command works, stop: say the check did not run, give the install line from `run-command.md` (its Fallback section), and report no Finding. Reading the documents yourself is no substitute: the check exists only in the tool.

**Done when** you hold the tool's text report, or you have stopped with the exit-2 reason or the install line.

## 2. Relay the report

Your message is the report and nothing else: one `text` code block holding every line as the tool printed it, in its order, from its first unit heading to the last line of its Hand-off block.

```text
docs/system (System documentation)
  error
    CR-QS-03  10-quality-requirements.md:88  QS-04 Target ≤ 400 ms differs from QG-01 in 1.2 (≤ 500 ms)  → arc42-quality-scenarios
  warning
    CR-QG-06  01-introduction-and-goals.md:41  security-officer is High and served by no goal  → arc42-quality-goals
      <!-- arc42:ignore CR-QG-06 -->
  info
    CR-SET-07  01-introduction-and-goals.md:2  not yet written: 4, 6, 7, 8
      <!-- arc42:ignore CR-SET-07 -->

Hand-off:
  arc42-quality-goals: 1 finding
  arc42-quality-scenarios: 1 finding
  arc42-views: 2 Open points
```

- The `<!-- arc42:ignore … -->` lines are ready to paste into the section that holds the Finding; the user adds the reason after the rule id. When the user asks you to add one, reply with the comment and their reason filled in, for them to paste; never write it into a page.
- The Hand-off block names the skills for the user to run; invoking them is the user's call. With nothing to hand off, the tool prints `Next: nothing to hand off.` in its place.

**Done when** your message is the tool's text report, line for line, ending with its Hand-off block or its `Next:` line, and you ran `check` once and nothing else of the tool.
