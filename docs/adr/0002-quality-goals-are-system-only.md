<a id="adr-0002"></a>
# ADR-0002 Quality goals belong to the System documentation only; subsystems refine them through scenarios

| | |
|---|---|
| Status | accepted |

A Subsystem documentation never defines quality goals of its own. Its chapter 1.2 links up to the system's quality goals and lists, by goal id, the ones the subsystem helps meet. Refinement happens in the subsystem's optional chapter 10, which holds quality scenarios only, each citing the system goal id it refines; the quality tree stays in the System documentation and links down to those scenarios.

## Considered Options

- **Refining subsystem goals** (each citing a parent system goal), as the arc42 multi-repo synthesis suggested: rejected because a quality goal is by definition one of the *top* few concerns of the major stakeholders, so a subsystem "goal" is really a scenario, and a second goal tier would need its own consistency rules.
- **Free subsystem goals**: rejected because goals could then contradict or bypass the system's, and the system's top 3–5 would no longer be the whole answer to "what matters most".

## Consequences

- The quality-goal skill writes goals only into a Single-repo or System documentation.
- Subsystem-specific concerns (e.g. of a role defined only in that subsystem's 1.3) reach the architecture as scenarios under an existing system goal, or as a proposal to change the system's goals.
