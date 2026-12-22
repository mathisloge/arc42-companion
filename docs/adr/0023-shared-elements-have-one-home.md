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
- **Amendment (2026-12-22, ports and the interface table):** D2 0.12 can draw a named interface as a port on the border of a system. An interface now appears as the same port in the context view and in level 1, and chapter 3 has one table row per interface. This replaces the rule above that an interface's name labels its edge, except where no port can be drawn.
  - **What an interface is.** One purpose or contract with one partner. It carries traffic both ways and is named after its purpose, never after its data or its direction. A reply or a callback that belongs to a call stays in the same interface; that rule is our own convention. When each side starts something for its own purpose, those are two interfaces.
  - **Who has one.** Every external system, and every person as soon as the system has any port. An edge without a port can land on another interface's port, which then reads as if the person used it.
  - **Context view.** Each port has exactly one arrow outside the system, from the side that starts the interaction. In our own context view with eight partners, two arrows or two ports per partner drew long detours, and one arrow per port was by far the cleanest.
  - **Level 1.** The same ports sit on the boundary, each with one unlabelled edge to every block that handles the interface. The partners are not drawn again. Labels on these edges covered the names of the ports.
  - **The table.** `Partner | Interface | Started by | Input | Output`. One row is one port and one arrow. "Started by" is the architect's answer and is never derived from an old arrow, which may show the data flow. The level-1 *Interfaces* table names "Started by" and "With" instead of "From" and "To", which said who sends.
  - **Where no port can be drawn** (sequence diagrams, deployment views, edges between ordinary blocks), the edge still names the interface after `via`, and that name is now compared with the interface's entry.
  - **Rejected.**
    - One port per direction: twice the ports and the longest detours, and no source we read makes it a general rule.
    - Partners drawn again in level 1: more compact, and more common in the 38 published architecture documents we surveyed (23 of them, against 9 with ports only), but the interfaces are no longer the same picture in both views.
    - One table row per partner with several interfaces in a cell: nothing says which data belongs to which interface.
    - One table form with "Sent" and "Returned" for chapters 3 and 5: no column answers what our own system receives.
  - **Costs.** Level 1 becomes wide, about three times as wide as high for this repository. A partner with several interfaces takes several rows. An interface that several partners use, such as a public API, needs one row and one port per partner. No reader has tested the table yet.
  - **Evidence.** The [standards](../research/external-interfaces-standards.md), the [survey of 38 documents](../research/external-interfaces-survey.md) and the three table designs ([A](../research/interface-table-designs/design-a.md), [B](../research/interface-table-designs/design-b.md), [C](../research/interface-table-designs/design-c.md)).
