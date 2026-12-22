<a id="adr-0023"></a>
# ADR-0023 Shared elements have one home in the System documentation

| | |
|---|---|
| Status | accepted |

A system spread over several units shows the same things in several places. A subsystem is a block in the system's chapter 5 and the subject of its own documentation. A communication partner or an interface appears in the system's context and again in a subsystem's. If the system calls a subsystem "B" and the subsystem calls itself "C", or the data ports carry different names, no diagram can be trusted. Ids were unique only within their unit, and CR-STY-14 compared labels only inside one unit.

Every **Shared element** (a subsystem, an external communication partner, an interface between them, a shared deployment node) has its home in the **System documentation**:

- a subsystem: its level-1 block in the system's chapter 5;
- an external communication partner: the system's chapter 3;
- an interface: an `if-<key>` entry at the system's level 1 or chapter 3;
- a shared node: the system's chapter 7.

Another unit that shows the element uses the same key and the same name and links to the home. It never defines its own.

- **A subsystem's name** is the label of its level-1 block. Its Setup record, its title and the system's `bb-<key>` label agree. `arc42-setup` writes all of them from one name when it attaches a subsystem or scaffolds the shell (ADR 0022).
- **Interfaces:** the interface name labels the edge in every diagram that shows it. The data that crosses it (Input and Output) lives only at the home; subsystems link to it.
- **Renames happen only at the home.** `arc42-views` then offers the same rename in every subsystem in reach, keeps the old anchor as an alias, and lists the subsystems out of reach in its hand-off.
- **Check:** *Shared element matches its home* is an error, since the document contradicts itself. A subsystem element with no home yet is a warning, because under bottom-up work the system may lag behind. Both are undecided (CR-LNK-08, info) while the System documentation is out of reach.

## Considered Options

- **Each unit names its own elements, linked by anchor only**: rejected because readers meet two names for one thing, and nothing catches it.
- **A plugin-wide registry file of shared elements**: rejected because it is a second source for facts the System documentation already owns (ADR 0009), and Subsystem documentations in other repositories would need it too.
- **The subsystem as the home of its own name**: rejected because the system's level 1 is where a reader meets all subsystems side by side, and a subsystem-first unit already gets its level-1 entry from setup (ADR 0022).

## Consequences

- Cross-unit checks compare names, not just anchors.
- A rename is a system-level act with an explicit propagation step.
- Bottom-up work shows a warning until the system adopts the element, through its *from subsystems* round.
- **Amendment (spec gaps of #146):** a subsystem's title is where `arc42-setup` writes it: on a plain Site the level-1 heading of the unit's navigation page, under Antora the `title` in `antora.yml`. A plain unit's chapter pages carry no level-1 title, so a title read from chapter 1 would never be compared. A unit without either has no title, and the title comparison is undecided. An interface edge keeps its verb phrase and names the interface after `via` (`requests card payment via Card payment (REST)`); edge labels are not compared with the home.
