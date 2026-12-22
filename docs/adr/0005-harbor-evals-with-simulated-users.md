<a id="adr-0005"></a>
# ADR-0005 Skills are evaluated with Harbor, against simulated users holding a hidden answer key

| | |
|---|---|
| Status | accepted |

Every eval of the plugin's skills is a Harbor task: a frozen fixture repo as the environment, the plugin's skills registered through Harbor's skill support, structural graders as scripts and judged criteria as rubric judges. The interview-led skills (stakeholders, quality goals) run end to end against a Harbor simulated user whose persona file the skill never sees. The persona holds who the user is, an **Answer key** of facts it gives up only when asked well, and one trap the skill must catch. Every case also runs without the skills as a baseline.

## Considered Options

- **`claude plugin eval`** (Claude Code's built-in plugin evals): native plugin loading, baseline arm and CI exit codes, but runs never pause for user input and there is no simulated user. Interview-led skills could only be tested with all answers given up front or one replayed turn at a time, which tests neither probing nor follow-up. Rejected for that.
- **Both harnesses** (plugin eval for single-turn, Harbor for dialogues): rejected because two eval formats drift apart and double the upkeep.
- **Our own persona harness**: rejected as a build of its own when Harbor already ships one.

## Consequences

- Harbor does not document loading a Claude Code plugin, only skills. That is enough because the plugin ships only skills (no hooks, no commands); a separate packaging smoke test in CI covers `plugin.json`.
- Simulated-user trials are slow (up to ~50 min) and cost real model calls, so the full suite runs on demand and before each release, not on every PR.
- Harbor's simulated user is new (August 2026) and untried with these skills. Fallback named in the spec: persona answers given in the prompt up front, final files checked; probing checks are lost.
