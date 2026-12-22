<a id="section-technical-risks"></a>
## Risks and Technical Debts

<!-- arc42:todo -->
Open point: the priorities, and so the order, are proposed; the maintainer has not confirmed them.

<a id="risk-01"></a>
### RISK-01 Harbor's simulated user does not work with interview-led skills

| | |
|---|---|
| Kind | risk |
| Priority | high |
| Status | open |
| Source | [ADR-0005](../adr/0005-harbor-evals-with-simulated-users.md#adr-0005) |

Harbor's simulated user is from August 2026 and untried with these skills, and `evals/` holds the Fixtures and Personas but no Harbor task yet.

**Consequence.** Only [pre-tests](../spec/evaluation.md#8-pre-tests-during-development) on the maintainer's machine show whether a skill probes or invents, the headline of [QG-01](01-introduction-and-goals.md#qg-01). No baseline is compared, and release 1.0 waits on the suite.

**Measure.** Fall back to Personas whose answers stand in the prompt and check only the final files. <!-- arc42:todo --> Open point: no owner is named.

<a id="risk-02"></a>
### RISK-02 The Asciidoctor.js reader reports wrong line numbers

| | |
|---|---|
| Kind | risk |
| Priority | medium |
| Status | mitigated |
| Source | [ADR-0015](../adr/0015-tool-package-in-typescript-on-node.md#adr-0015) |

Asciidoctor.js 4.x is young and miscounts lines around conditionals, and every finding and place line rests on the line it gives.

**Consequence.** A finding points at the wrong line, or at the chapter of another skill, which breaks [QG-04](01-introduction-and-goals.md#qg-04) for AsciiDoc units.

**Measure.** The reader comments conditional directive lines out before parsing, and a regression page pins that behaviour. <!-- arc42:todo --> Open point: no owner is named.

<a id="risk-03"></a>
### RISK-03 The entry of the review pane is not typechecked in CI

| | |
|---|---|
| Kind | debt |
| Priority | medium |
| Status | open |
| Source | [ADR-0028](../adr/0028-the-pane-and-the-review-page-draw-one-review-view.md#adr-0028) |

The `claude-code` types that `hooks/register.tsx` needs exist only once an interactive session loads a dev mod.

**Consequence.** A change of the mod runtime's types shows only in the mod's tests or in the manual release check, where the user's yes and no are handled ([QG-02](01-introduction-and-goals.md#qg-02)).

**Measure.** Keep only the engine adapter, the buttons and git in that file, and test it with `claude plugin test` in CI. <!-- arc42:todo --> Open point: no owner is named.

<a id="risk-04"></a>
### RISK-04 A renderer older than the target D2 fails on a diagram

| | |
|---|---|
| Kind | risk |
| Priority | medium |
| Status | open |
| Source | [ADR-0008](../adr/0008-skills-target-latest-d2.md#adr-0008) |

The skills write the syntax of the newest D2 the plugin targets, and the newest Kroki release, which Antora sites render with, ships an older one.

**Consequence.** A diagram that passes the check is missing on the user's site, against [QG-03](01-introduction-and-goals.md#qg-03).

**Measure.** `arc42-setup` compares the renderer's version and names the remedy, a Kroki image built with the target version. Users who cannot run their own image have none. <!-- arc42:todo --> Open point: no owner is named.

<a id="risk-05"></a>
### RISK-05 The review pane runs unsandboxed code on the user's machine

| | |
|---|---|
| Kind | risk |
| Priority | medium |
| Status | open |
| Source | [ADR-0026](../adr/0026-skills-present-through-text-rules-and-the-cli-a-write-is-reviewed-unstaged.md#adr-0026) |

A mod runs as JavaScript without a sandbox, and this one runs git and the tool with the user's permissions.

**Consequence.** A defect in the pane reaches files outside the documentation, which [the security policy](../../SECURITY.md) counts as a vulnerability.

**Measure.** The pane runs git and the tool without a shell, no skill depends on it, and reports are answered within 14 days. <!-- arc42:todo --> Open point: no owner is named.

<a id="risk-06"></a>
### RISK-06 Units of one system drift apart, because links are not pinned

| | |
|---|---|
| Kind | risk |
| Priority | low |
| Status | open |
| Source | [ADR-0001](../adr/0001-links-not-includes-antora-opt-in.md#adr-0001) |

A link between repositories points at the latest version of the other unit, so a renamed anchor there breaks it without a change here.

**Consequence.** A reader follows a dead link until the next check that may fetch the other repository.

**Measure.** The check verifies every cross-document target, and with `--offline` it reports the ones it could not reach. <!-- arc42:todo --> Open point: no owner is named.

<a id="risk-07"></a>
### RISK-07 Every new D2 version rewrites the expected files

| | |
|---|---|
| Kind | debt |
| Priority | low |
| Status | open |
| Source | [ADR-0028](../adr/0028-the-pane-and-the-review-page-draw-one-review-view.md#adr-0028) |

The cases of `changes` hold each sketch's SVG text in full, so that the pane's layout is tested through `run`.

**Consequence.** A new D2.js, bundled style, overlay or view layout changes many expected files at once, and a [contributor](01-introduction-and-goals.md#sh-contributor) can miss a real regression among them.

**Measure.** <!-- arc42:todo --> Open point: no measure is decided.
