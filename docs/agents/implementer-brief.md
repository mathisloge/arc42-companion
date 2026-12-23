# Implementer brief

For an agent that builds one ticket of the `arc42-companion` v1 spec on the **integration branch** your orchestrator names (`implement-spec` creates it from a freshly fetched `origin/develop` and collects every ticket there in one PR).

## Read first, in this order

1. Your ticket: `gh issue view <n> --comments`. It names the spec files and the CR / AC ids you implement.
2. `docs/spec/README.md` (guardrails, test seams), `docs/architecture/05-building-block-view.md` (the modules, what each hides and how to extend it) and `docs/architecture/08-concepts.md` (import rules, testing), then the header comments of the modules your ticket touches and the spec sections it links.
3. `GLOSSARY.md` for terms; ADRs in `docs/adr/` when a spec line cites one.
4. `git log --oneline origin/<integration branch>` and the code already there: reuse its modules and test harness instead of building parallel ones.

## Rules

- `docs/spec/`, `docs/adr/`, `GLOSSARY.md` and `docs/architecture/` are read-only. If the spec is wrong or silent on something you must decide, choose the smallest reasonable option and list it under "Spec gaps" in your ticket comment.
- How a module works inside goes into the comment of the file it concerns, never into `docs/architecture/`. When your ticket changes a module's responsibility, interfaces, what it hides, the cut between modules or the steps of an "Adding a …", chapter 5 is out of date: say so under "Spec gaps". One exception to read-only: when you move or rename a file that a page under `docs/architecture/` links, update that link and nothing else, because the documentation site fails on it.
- Glossary terms in code, tests and messages; no synonyms.
- Test only through the seams: the CLI's `run(argv, io)` (each Check rule's good case passes, its bad case yields exactly the expected findings), a CI or release script's command line (`tests/scripts/`) and, for packaging, the CI checks. A skill is checked by the quiz (Workflow, step 4) until Harbor runs.
- Keep it lean: no speculative features, no work from other tickets.
- Hooks run on every commit; fix what they report. A suppression comment needs a one-line reason. Never bypass hooks.
- Every tracked file stays at or below 256 KiB.
- Never put personal data (names, emails) into code, fixtures or commits beyond what the spec shows.
- `/tmp` is a small tmpfs shared by parallel agents: keep test temp files inside your worktree (`TMPDIR=$PWD/.tmp-tests`) and delete them when done.

## Workflow

1. Confirm your worktree is based on the freshly fetched integration branch; if not, reset onto it.
2. Call the Skill tool with `mattpocock-skills:tdd` and build the ticket test-first. If the ticket changes a `SKILL.md` or anything under `shared/`, also call it with `mattpocock-skills:writing-for-agents` before writing skill text.
3. Conventional-commit messages, each ending with the co-author line your harness's attribution reminder gives.
4. **Quiz the skill** (tickets that change a `SKILL.md`). Until Harbor runs, a quiz is the skill's first verification. The skill runs in a **separate `claude -p --plugin-dir <worktree>` process**, never in a subagent: a subagent shares your session's installed plugin, so a skill it loads by name (`arc42-glossary`, through "Load the glossary") would be the installed copy, not your worktree's. A quiz is not the pre-test of `docs/spec/evaluation.md` §8: that harness keeps its own permission mode and `npx` shim.
   - **Scratch copy.** Copy a Fixture's `environment/` (`evals/README.md`) to a folder outside this repository, adapt it to the ticket's worked example when needed, and commit it there, so `git diff` shows what the skill changed.
   - **CLI.** `pnpm build`, then put a two-line wrapper named `arc42-companion` on the process's `PATH`: `#!/bin/sh` and `exec node <worktree>/build/cli/bin.js "$@"`. It prints the pinned version, so the skill's run command takes it (`run-command.md`, Fallback 3). Say in the opening prompt that the CLI is on `PATH`; otherwise the skill may stop at a denied `npx`.
   - **Process.** In the scratch copy, one call per turn: the first with `--session-id <uuid>`, later ones with `--resume <uuid>`; open with the skill's slash command (`/arc42-companion:arc42-setup …`):

     ```sh
     PATH=<bin>:$PATH claude -p --session-id <uuid> --debug-file <scratch>/debug.log \
       --plugin-dir <worktree> --permission-mode acceptEdits \
       --allowedTools "Read,Glob,Grep,Edit,Write,Skill,Bash(arc42-companion:*),Bash(ls:*),Bash(git status:*),Bash(git diff:*)" \
       --output-format json "<message>" | jq -r .result
     ```

     Keep `--allowedTools` narrow and add only what the skill's step 0 reads (`Bash(git remote:*)`, …). Never use `--permission-mode bypassPermissions`: the auto-mode classifier blocks it.
   - **Verify the override** once per run: the debug log of the first turn holds `Plugin "arc42-companion" from --plugin-dir overrides installed version`, or `claude --plugin-dir <worktree> plugin list` shows `arc42-companion@inline`.
   - **Architect.** Write the architect's answers before the run, from the ticket and the spec's worked examples, and send them turn by turn (you, or a subagent playing the architect from that script).
   - **Grader.** A separate subagent grades from the transcript, the scratch copy's `git diff` and the check output. Give it the ticket's AC ids, each with its rubric, and never your own reading of them.

   Done when the override line or `@inline` row was seen for the run, the grader has reported every AC id of the ticket as held or not held, each with a quoted excerpt, and every not-held id is fixed and quizzed again.
5. Before reporting: fetch and merge the integration branch tip, resolve conflicts, rerun the checks of `AGENTS.md` (Development).
6. Post one comment on your ticket: the commands you ran and their trimmed output (build guardrail 3), the quiz report for skill tickets with the override line it saw, then `## Spec gaps`, one line each. Do not close the ticket or open a PR.

## Report back

At most 15 lines:

```
Branch: <name>   Commits: <range>
Verify: <command> → <pass summary>
Covered: <CR/AC ids or acceptance criteria>
Reuse: <one line per module later tickets should build on, if any>
Spec gaps: <count>, see ticket comment <url>
Blocked/unverified: <one line each, if any>
```
