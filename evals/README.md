# Evaluation data

The frozen inputs of the skill evaluations ([`docs/spec/evaluation.md`](../docs/spec/evaluation.md)). Harbor tasks and the pre-test harness read them; nothing here is part of a skill.

## Fixtures

`fixtures/<id>/` holds one **Fixture**:

| File | Holds |
|---|---|
| `NOTE.md` | what the Fixture exercises, where it comes from (pinned commits, or "written for the suite"), what it keeps and leaves out |
| `environment/` | the frozen tree. A case copies it to a fresh folder and runs the skill there. It is Harbor's `environment/` |
| `manifest.sha256` | the SHA-256 of every file in `environment/` |

| Id | Fixture |
|---|---|
| `cocktail-maker` | cocktail-maker and cocktail-maker-3d at pinned commits: the before case |
| `greenfield` | code and operations files, no documentation |
| `markdown-single-repo` | a small Markdown Single-repo documentation, late (it holds ADRs) |
| `non-english-brownfield` | a German AsciiDoc document without a Setup record |

A Fixture is frozen: its files are byte-for-byte what the manifest says. To change one on purpose, edit it, run `node scripts/check-eval-data.mjs --write-manifests` and review the manifest diff. The pre-commit hooks skip `evals/fixtures/`, because they would rewrite frozen bytes.

## Personas

`personas/<id>.md` holds one **Persona**: who the user is, an **Answer key** and exactly one trap. The header names the skill, the Fixture and the acceptance criteria of its skill the Persona serves, judged or structural; the trap names the judged criteria it tests. A Persona on `cocktail-maker` declares `Case: before`.

A Persona may name the readable chat criteria (AC-CHAT, [`docs/spec/README.md`](../docs/spec/README.md#readable-chat-criteria)), structural or judged, whatever its skill; it need not, because every case is graded on AC-CHAT-01 to 10.

**The skill under test never reads a Persona.** Personas stay outside every `environment/`. The repository root is also the plugin root, so a harness must deny reads of `evals/personas/` to the skill process and give the Persona file only to the process that plays the user.

## Readable chat

Every case is graded on AC-CHAT-01 to 10, without its Persona naming them:

- **AC-CHAT-01 to 08** by `scripts/grade-chat.mjs` over the run's transcript and the CLI log of the `npx` shim. Both formats are in the script's header.
- **AC-CHAT-09 and 10** by the judges in `judges/readable-chat.md`: each with its rubric, pass example and fail example.

A run records its CLI calls through `scripts/npx-shim.mjs`. The driver puts a two-line `npx` on the skill process's `PATH` (`#!/bin/sh` and `exec node <working tree>/scripts/npx-shim.mjs "$@"`) and sets `ARC42_CLI_LOG` to the log file. The shim runs the working tree's `build/cli/bin.js` for the skill's pinned run command and logs each call with its output. The driver also records `git status --porcelain` and `HEAD` in the transcript as `git` events, once before the run and once after it. Then it grades:

```text
node scripts/grade-chat.mjs <transcript.jsonl> --cli-log <log.jsonl> --format asciidoc --workspace <Fixture copy>
```

## Quizzes and pre-tests load the working tree's plugin

A skill quiz (`docs/agents/implementer-brief.md`, step 4) or a pre-test (`docs/spec/evaluation.md` section 8) runs the skill in a separate `claude -p --plugin-dir <working tree>` process on a scratch copy of a Fixture outside this repository. A subagent of your session is not enough: it shares the session's installed plugin, so a skill it loads by name (`arc42-glossary`) is the installed copy. The `--plugin-dir` copy replaces the installed `arc42-companion` silently, while `claude plugin list` still shows the installed one as enabled. Confirm the override once per run:

```text
claude -p --debug-file <scratch>/debug.log --plugin-dir <working tree> …
grep 'overrides installed' <scratch>/debug.log
# Plugin "arc42-companion" from --plugin-dir overrides installed version

claude --plugin-dir <working tree> plugin list
# arc42-companion@inline … Status: ✔ loaded
```

## Check

```text
node scripts/check-eval-data.mjs
```

It runs in CI through `pnpm test`. It fails on a missing note or Fixture, a changed, added or missing Fixture file, a binary file or agent configuration (`.claude`, `CLAUDE.md`, …) inside a Fixture, a Persona with no Answer key, no trap or two traps, an acceptance criterion that is not in the spec, a trap that tests a structural criterion of its skill (a readable chat criterion may be structural), a `cocktail-maker` Persona that is not a before case, and a judged readable chat criterion without its judge.
