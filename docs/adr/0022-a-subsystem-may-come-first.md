<a id="adr-0022"></a>
# ADR-0022 A subsystem may come first: setup scaffolds the System documentation shell

| | |
|---|---|
| Status | accepted |

Architects work top-down, bottom-up or both, and no direction is shown to be better ([design direction research](https://github.com/mathisloge/arc42-companion/blob/research/design-direction-and-diagram-coevolution/docs/research/design-direction-and-diagram-coevolution.md)). v1 assumed top-down. A Subsystem documentation needs a system pointer that resolves (CR-LNK-02) and an up-link to a level-1 entry in the System documentation (CR-LNK-03), both errors. Its scenarios must cite a system goal (ADR 0002). An architect who starts with one subsystem got two errors and could write no scenario.

The structure stays top-down, and the content may come in any order:

- **The shell.** When `arc42-setup` starts a Subsystem documentation and no System documentation exists, it offers to scaffold one, in the same repository by default or wherever the architect picks, with every chapter Not yet written. It writes the subsystem's level-1 entry in the shell's chapter 5 (name, anchor, down-link: the existing strict form). Every link resolves, every Check rule stays as it is, and the empty system chapters are info gaps (ADR 0013).
- **Moving a unit.** `arc42-setup` Revise gains *move unit*: the shell, or any unit, moves to another folder or repository, and every pointer and link to it is updated.
- **The Why gate** applies to the unit being worked on. A subsystem-first architect writes the subsystem's own Why. The system's 1.1 stays Not yet written until someone reaches it; `arc42-purpose` offers it once in its hand-off.
- **Scenarios before system goals.** ADR 0002 stands. When the system has no goal yet, `arc42-quality-scenarios` hands the subsystem's concern to `arc42-quality-goals` on the system unit, which proposes a system goal from it. ADR 0011's challenge applies only once system ADRs exist. Until the goal exists, the scenario's intent is an Open point in the subsystem's chapter 10.
- **Growing the system from its subsystems.** No new skill. An owner skill run on a System documentation with subsystems in reach adds a *from subsystems* candidate round, each candidate with its source quoted:
  - stakeholders: a role in two or more subsystems' 1.3;
  - views: level-1 entries and context neighbours;
  - glossary: shared terms;
  - constraints: constraints shared across subsystems.

  A promoted item gets one home: the system holds it, and the subsystem replaces its copy with a link.

## Considered Options

- **A pending system pointer** (`system: pending`), with CR-LNK-02 and CR-LNK-03 lowered to info: rejected. It adds a state to the Setup record and three rules, and the subsystem's scenarios still have no goal to cite.
- **Start as Single-repo documentation and split later**: rejected. The split is a migration (goals move up, scenarios re-link, anchors change), the expensive step design-first should avoid.
- **Subsystem goals until a system exists**: rejected. It breaks ADR 0002 and needs a second migration later.

## Consequences

- A subsystem-first unit passes the check with only info findings for the empty system chapters.
- `arc42-setup` Start and Revise change. Attach and the Check rules do not.
- The owner skills need a *from subsystems* round in their System documentation mode, specified with each skill.
- **Amendment (spec gaps of #146):** the round's threshold is per skill. Roles, constraints, terms and deployment nodes are candidates when two or more subsystems define them, because one subsystem's own role or term is legitimately local. `arc42-views` also promotes from a single subsystem: each subsystem not yet at level 1 (a structural defect, CR-LNK-04, not a shared fact) and each partner or interface a subsystem defines with no home, because ADR 0023 makes a homeless element a warning whose only remedy is this round. An item the system already holds while a subsystem keeps its own copy is a candidate for replacement only. A subsystem is in reach when its unit folder is in this repository or in a local checkout the user names when asked once.
