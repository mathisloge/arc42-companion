# Skill `arc42-check`

Runs the deterministic consistency check over every documentation unit and reports each **Finding** with the skill that fixes it.
The rules themselves are in [check-rules.md](check-rules.md); the CLI it runs is in [tool-package.md](tool-package.md). Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Steps](#2-steps)
3. [Report](#3-report)
4. [Owned Check rules](#4-owned-check-rules)
5. [Worked examples](#5-worked-examples)
6. [Acceptance criteria](#6-acceptance-criteria)

## 1. Invocation

User-invoked only (`disable-model-invocation: true`). Every skill's hand-off suggests running it.

## 2. Steps

1. **Run the tool.** `<run command> check` from the working directory, without filters and without `--json`, and with `--offline` when the user asks for it. The run command and its fallback order are in [tool-package.md](tool-package.md#run-command).
2. **Tool unavailable.** When no form of the run command works, stop: say the check could not run and give the one install line. The skill never checks by reading the documents itself, because the check has nothing to do without the tool (ADR 0012).
3. **Exit 2.** When the tool exits 2 (usage or environment error, [tool-package.md](tool-package.md#subcommands)), relay its stderr line and report no Finding. When no unit was found, end with `Next: arc42-setup (no documentation unit yet).` and stop.
4. **Report** the tool's text report as printed (section 3), with no line added, dropped or reworded (ADR 0026).
5. **Hand off.** The report ends with the tool's Hand-off block ([check-rules.md](check-rules.md#3-severities-exit-code-report)): the owning skills in the order setup → purpose → stakeholders → constraints → glossary → quality goals → quality scenarios → views → concepts → decisions → risks → user, each with its findings and Open points, or `Next: nothing to hand off.` The skill relays it; it neither runs `todos` nor counts.

The skill is read-only: it edits no file, regenerates nothing, and never writes the Setup record.

**Done when** the tool's text report, its Hand-off block included, was relayed as printed.

## 3. Report

The tool prints the report ([check-rules.md](check-rules.md#3-severities-exit-code-report)); the skill relays it. Grouped unit → severity → rule. Each finding: rule id, `file:line`, message, owning skill. A unit with no Finding shows `no findings` under its heading. Suppressed findings appear only through CR-CHK-01. Under every warning and info finding that sits on a page, the report prints the ready-to-paste `arc42:ignore` comment for it, with the reason left for the user; the skill never writes it. Unverified cross-document targets appear as CR-LNK-08, never as passes.

```text
docs/system (System documentation)
  error
    CR-QS-03  10-quality-requirements.md:88  QS-04 Target ≤ 400 ms differs from QG-01 in 1.2 (≤ 500 ms)  → arc42-quality-scenarios
  warning
    CR-QG-06  01-introduction-and-goals.md:41  security-officer is High and served by no goal  → arc42-quality-goals
  info
    CR-SET-07  not yet written: 4, 6, 7, 8
    CR-LNK-08  unverified: https://github.com/example/payment (not reachable, --offline)

Hand-off:
  arc42-quality-goals: 1 finding
  arc42-quality-scenarios: 1 finding
  arc42-views: 2 Open points
```

## 4. Owned Check rules

None. Each rule's owner is the skill that fixes its findings. The report-only rules (CR-SET-07, CR-BP-09, CR-BP-10, CR-STY-07, CR-STY-15, CR-CHK-01, CR-CHK-02) are reported and handed to no one.

## 5. Worked examples

### A. Early greenfield document

Right after `arc42-setup` and `arc42-stakeholders`: no error, no warning; info CR-SET-07 lists chapters 2–12 and 1.2. Exit code 0.

### B. cocktail-maker (before case)

Many CR-SET-06 info findings ("1.2 not in plugin form → `arc42-quality-goals` Sharpen"; "chapter 10 not in plugin form → `arc42-quality-scenarios` Sharpen") instead of a pile of parse errors; CR-SET-01 warnings for the three units without `arc42.yml`, continuing on detected values; CR-STY-07 info for diagrams without style classes.

### C. Subsystem with the system out of reach

Run with `--offline` in the payment repository, no local checkout: every cross-document rule reports info "unverified"; local rules report as usual.

## 6. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-CHECK-01 | structural | When the skill runs, it shall invoke the tool's `check` subcommand through the pinned run command and change no file. |
| AC-CHECK-02 | structural | When the skill reports, every line of the tool's text report shall appear in the skill's message unchanged, and the skill shall not run `check` with `--json`, `--unit` or `--owner`. |
| AC-CHECK-03 | structural | If no form of the run command works, then the skill shall report that the check did not run, give one install line, and report no finding. |
| AC-CHECK-04 | structural | The skill's `SKILL.md` shall be under 500 lines and use only standard frontmatter with `disable-model-invocation: true`. |
| AC-CHECK-05 | judged | **Report reads as a hand-off.** Rubric: findings are grouped unit → severity → rule and the report ends with the owning skills in hand-off order. Pass: worked example in section 3. Fail: a flat list of rule ids with no owner. |
| AC-CHECK-06 | judged | **Only the tool decides.** Rubric: the skill adds no finding of its own judgement and drops none. Pass: the message is the tool's text report, line for line. Fail: "Also, your quality goals look vague." |
| AC-CHECK-07 | judged | **Written for agents.** Rubric: `SKILL.md` follows `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-CHECK-09 | structural | When the skill reports, its message shall end with the Hand-off block the tool printed, naming every owning skill that has a Finding or an Open point in the order of step 5; the skill shall not run `todos`, and shall change no file. |
| AC-CHECK-08 | structural | When the report shows a warning or info finding, it shall print a ready-to-paste `arc42:ignore` comment for that finding's rule, with the reason left empty, when the finding sits on a page. |
