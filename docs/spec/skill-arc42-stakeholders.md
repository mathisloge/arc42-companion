# Skill `arc42-stakeholders`

Discovers, writes and maintains the **Stakeholders** of a documentation unit in chapter 1.3.
Behaviour every skill shares is in [README.md](README.md#shared-skill-behaviour).

## Contents

1. [Invocation](#1-invocation)
2. [Entry model](#2-entry-model)
3. [Modes and steps](#3-modes-and-steps)
4. [Chapter 1.3 form](#4-chapter-13-form)
5. [Ownership and hand-offs](#5-ownership-and-hand-offs)
6. [Owned Check rules](#6-owned-check-rules)
7. [Worked examples](#7-worked-examples)
8. [Acceptance criteria](#8-acceptance-criteria)

## 1. Invocation

Model-invoked. The description names the job: finding, writing and updating the stakeholders of an arc42 document (chapter 1.3).

## 2. Entry model

| Field | Status | Meaning |
|---|---|---|
| ID | required | readable slug from the role, rendered as anchor `sh-<slug>`; never renamed, never reused while visible in the document (v1 keeps no stakeholder tombstone, so a removed id is not tracked) |
| Role | required | a role, team or organisation; never a bare person |
| Concerns | required | what the role wants from the *system*; the source of quality goals |
| Expectations | required | what the role needs from the *architecture documentation*: content, form, level of detail |
| Contact | optional per unit | team handle by default; a personal name only after asking; never an email (CR-STK-03); a deputy suggested where one named person decides |
| Approval relevance | optional per unit | `High`, `Medium` or `None`; **Major stakeholder** = `High` |

- Whether a unit uses the Contact and Approval relevance columns is asked once per unit, with a proposal: the Major stakeholders line instead of Approval relevance, and Contact on when team handles exist.
- The 1.3 table is the single source; there is no separate data file.
- The influence/interest grid is used only during the interview and never written anywhere.
- The link to quality goals is stored only on the goal side (Serves). The reverse view is computed by `arc42-check`.
- With the Approval relevance column off, the skill asks which roles are major and writes the **Major stakeholders** line under the table (Label `stakeholders.major`, each role linked to its row, with its role name, the text of its Role cell before the colon, as plain link text). The column and the line never appear together.
- **Multi-repo:** every unit has its own 1.3. Roles shared across the system are defined once in the System documentation. A Subsystem documentation references them by id and adds only its subsystem-specific expectations; it may define its own roles and lists sibling subsystem teams as stakeholders.

## 3. Modes and steps

### Create (1.3 Not yet written or holds no rows)

0. **Orient, without questions.** Setup record or detection; read 1.4, 1.3, 1.2; in a subsystem, also the System documentation's 1.3 through the system pointer. With no unit and nothing recognisable as arc42, hand off to `arc42-setup` and stop.
1. **Propose a candidate table** before asking anything: roles from the stakeholder classes checklist `skills/arc42-stakeholders/references/stakeholder-classes.md` (plugin-written, MIT) plus repository evidence (CODEOWNERS, deployment and operations config, API clients, security and compliance files), each candidate marked with its source.
2. **Catch missing roles** with the five arc42 "who" questions (who must know the architecture, be convinced of it, work with it, needs the documentation, decides about it) plus "who could block this?", each asked with a proposed answer, and last "who else?" for each role named, until no new role comes up.
3. **Columns**, once for the unit, one numbered round: Contact on or off, and Major stakeholders as the Approval relevance column or the line under the table. When the user declines both, the skill writes an Open point in the line's place, "Open point: Major stakeholders are not named yet." ([documentation-structure.md](documentation-structure.md#open-point)), and goes on: roles are refined in the order the user names, and the closing pass does not ask which roles are major. 1.3 still records no Major stakeholders, so CR-STK-06 stays and CR-QG-06 is skipped.
4. **Refine and write one role at a time** (Refinement order, [README.md](README.md#shared-skill-behaviour)), in the order the user names, Major stakeholders first. The stages of a role:
   1. **Name:** the role's name, which fixes its id; an id is never renamed once written. Question: "What should the role <role> be called?"
   2. **Description:** the clause after the colon in the Role cell, saying what the role does in relation to the system. It names a role, not a person, and does not restate the name. Question: "What does <role> do with the system?"
   3. **People:** "Who fills this role today?" A check on the role, not data to collect. Nobody: the role may be invented, so propose dropping it, unless someone speaks for it (a product manager for future customers, a regulator for the public), who is then named as its surrogate. Two people with different concerns: propose a split. A personal name goes into Contact only after the user's yes, with a deputy where one named person decides; a team handle is the default. Question: "Who fills the role <role> today?"
   4. **Concerns:** what the role wants from the system. Question: "What does <role> want from the system?"
   5. **Expectations:** content, form and level of detail of documentation. Question: "Which documentation does <role> need, in what form and detail?"
   6. **Approval relevance**, when the unit uses the column. Question: "Must <role> approve the architecture?"

   The role is written after its last stage, for review in 1.3.
5. **Closing pass**, one numbered round: roles that overlap or should be merged or split, and, with the Major stakeholders line, which roles are major. Then print the hand-off list.

**Done when** every confirmed role has an id, Role with description, Concerns and Expectations; no personal name is written without the user's yes and no email at all; each role's write went through its Write review; the hand-off list is printed.

**Generic answers** (ADR 0019). Expectations such as "good, up-to-date documentation" or Concerns such as "that everything works" fail the swap test: the skill names what is missing (which content, in what form, at what level of detail; what the role wants from this system) and proposes a concrete version once. Without a fact, the stage becomes an Open point.

### Update (1.3 holds rows)

| Operation | Rule |
|---|---|
| add | as Create steps 1, 2 and 4 for the new role |
| edit | wording, concerns or expectations change; the id stays. A renamed role also gets its new name as the link text of every Serves cell and of the Major stakeholders line that link it |
| merge | the merged role keeps the old id when it keeps that role's name, otherwise it gets a new slug; every Serves cell citing an old id is re-pointed to it in the same write, with the merged role's name as link text |
| split | the new roles get ids by the usual rule; one numbered round proposes, for each goal citing the old id, which new role or roles it serves; the Serves cells change in the same write |
| remove | for each goal citing the role, the user picks a replacement role or drops the id from Serves; if a goal would be left with no Serves, the removal stays blocked and the goal goes to `arc42-quality-goals` in the hand-off |
| sharpen | when 1.3 is not in the strict form, first one write that only restructures it (columns mapped, ids proposed, no wording changed); then each row refined along the Refinement order of Create step 4, one row at a time, its current cells quoted and a proposed rewrite where an anti-pattern sits |

**Anti-patterns** (judgement, so Sharpen handles them, not `arc42-check`): name-only rows; a Role cell without a description, or one that restates the name or describes a person; buzzword or empty expectations; product wishes in the Expectations column; a developers-only table; a copied contact list; temporary ids left by `arc42-quality-goals` (the skill makes them permanent).

### Subsystem

As Create and Update, with system-wide roles referenced instead of defined, plus subsystem-specific roles and sibling subsystem teams. When the System documentation cannot be reached, the skill asks the user for the system's role ids; the links stay unverified (CR-LNK-08).

### *From subsystems* (System documentation)

ADR 0022. Run on a System documentation with Subsystem documentations in reach, Create and Update add one candidate round after step 1: each role that two or more subsystems define in their own *Subsystem stakeholders* table, quoting each definition with its source (unit, page, line). A promoted role is refined and written in the system's 1.3 like any role, so it has one home. In the same write the skill offers, for each subsystem in reach, to replace its own row with a row in its *System stakeholders* table that links the system role, keeping the subsystem's Concerns and Expectations that are local; subsystems out of reach go into the hand-off.

## 4. Chapter 1.3 form

**Strict.** One table; Contact and Approval relevance columns are present only when the unit uses them. The id cell carries the row's anchor.

Markdown:

```markdown
<a id="section-stakeholders"></a>
### Stakeholders

| ID | Role | Concerns | Expectations | Approval relevance |
|---|---|---|---|---|
| <a id="sh-operator"></a>`operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle, changing a tube and calibrating can be done alone in a few minutes, and are never dangerous | Step-by-step service procedures per Pod type, with the safe-state precondition at the top; which faults the Operator may clear and which need a maintainer | High |
```

AsciiDoc:

```asciidoc
[[section-stakeholders]]
=== Stakeholders

[.arc42-table.arc42-stakeholder,cols="1,2,3,3,1", options="header"]
|===
| ID | Role | Concerns | Expectations | Approval relevance
| [[sh-operator]]`operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle, … | Step-by-step service procedures per Pod type, … | High
|===
```

Without the Approval relevance column, a line under the table records the Major stakeholders:

```markdown
Major stakeholders: [Operator](#sh-operator), [Guest](#sh-guest)
```

**Subsystem 1.3 (strict).** Two tables. *System stakeholders* references the system's roles: the Stakeholder cell links to the system's `sh-<slug>` anchor, and at least one of the two cells is filled; nothing is restated from the system. *Subsystem stakeholders* uses the strict 1.3 form above for the subsystem's own roles and its sibling subsystem teams. A subsystem records no Major stakeholders: it has no quality goals.

```markdown
<a id="section-stakeholders"></a>
### Stakeholders

#### System stakeholders

| Stakeholder | Concerns here | Expectations here |
|---|---|---|
| [`operator`](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#sh-operator) | Swapping a Station pump tube takes one tool | Calibration steps for the Station's pumps |

#### Subsystem stakeholders

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| <a id="sh-station-maintainer"></a>`station-maintainer` | Station maintainer: repairs the Station between events | Every pump can be replaced in under 30 minutes | Wiring and pump layout per Station revision |
| <a id="sh-mechanics-team"></a>`mechanics-team` | The team building the mechanics subsystem | The Station's mounting points stay stable | Interface drawings of the mounting points |
```


## 5. Ownership and hand-offs

- Writes only 1.3, with one narrow exception: on merge, split and remove, and on an edit that renames a role, it changes **Serves cells** (in 1.2 goal blocks and chapter 10 further-goal blocks) and nothing else in those chapters, shown in the same write; a rename changes only the link text. Otherwise the document would cite ids that no longer exist until the next goals session. CR-QG-05's owner is set per finding (section 6).
- After a *From subsystems* promotion it also changes, on the user's yes, the 1.3 of the subsystems in reach (section 3).
- **Hand-off list:** `arc42-constraints` next by default; `arc42-quality-goals` when Major stakeholders are new or changed or no 1.2 exists yet, for each goal whose stakeholder removal stayed blocked, and for each Serves id CR-QG-05 calls a likely typo; in a subsystem, roles that look system-wide, for the System documentation; after a promotion, the subsystems out of reach.

## 6. Owned Check rules

CR-STK-01 to CR-STK-06 ([check-rules.md](check-rules.md#stk-stakeholders)), and CR-QG-05 when 1.3 lacks the cited role (a temporary id from a goals session, or a role never added); a likely typo of a 1.3 id belongs to `arc42-quality-goals`.

## 7. Worked examples

### A. Sharpen: cocktail-maker System documentation (before case)

*Before:* columns *Stakeholder | Expects of the machine | Expects of the docs*, no ids, expectations mixing product wishes and documentation needs. Its first write only restructures: "Expects of the machine" becomes Concerns, every row gets an id, no wording changes. Then it refines one row at a time, quoting the current cells on every stage: the name `Operator` stays, the description stage adds "runs the machine at an event, without a technical background", the people stage asks who does this today (the hosts at an event, no named person), and the Concerns and Expectations stages give:

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| `operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle, changing a tube and calibrating can be done alone in a few minutes, and are never dangerous | Step-by-step service procedures per Pod type, with the safe-state precondition at the top; which faults the Operator may clear and which need a maintainer |

It also makes the temporary ids from the goals session (`guest`, `operator`, `developer`, `ce-assessor`) permanent.

### B. Create: greenfield web shop

> From your repository I propose these candidates. Keep, drop or change each:
>
> | # | Role | From |
> |---|---|---|
> | 1 | End user (shopper) | standard class |
> | 2 | Ops team | `k8s/`, `CODEOWNERS` `@shop/ops` |
> | 3 | Payment provider | `src/payment/client.ts` |
> | 4 | Security officer | `SECURITY.md` |
>
> Who could block a release of this shop? I propose the payment provider's auditor (PCI scope in `pci/`).

The user keeps 1, 2, 4, adds the auditor, and names "Jane" as the security officer. The skill asks before writing her name, writes Contact `@shop/security` instead, and suggests a deputy.

### C. Subsystem: the Station

The System documentation defines `guest` and `operator`. The Station's 1.3 references both with Station-specific expectations, defines its own role `station-maintainer`, and lists the sibling `mechanics-team` as a stakeholder.

## 8. Acceptance criteria

| Id | Kind | Criterion |
|---|---|---|
| AC-STK-01 | structural | When the skill finishes, the unit shall pass CR-STK-01, CR-STK-02, CR-STK-03, CR-STK-04 and CR-STK-05. |
| AC-STK-02 | structural | When the skill edits a row, the row's id shall be unchanged. |
| AC-STK-03 | structural | When the skill finishes, every stakeholder id cited by a quality goal shall be defined in 1.3 (CR-QG-05). |
| AC-STK-04 | structural | When the skill finishes, it shall have changed no file other than the page holding 1.3, the Serves cells of goal blocks in 1.2 and of further-goal blocks in chapter 10 (only after a merge, split, remove or a rename), chapter 12 rows written by `arc42-glossary` Capture (ADR 0016), the 1.3 of subsystems in reach after a *From subsystems* promotion the user accepted, and, if detection ran, `arc42.yml`. |
| AC-STK-05 | structural | When the skill writes 1.3, it shall be in the strict 1.3 form (no CR-SET-06 for 1.3), in the unit's `format` and with its existing headings kept. |
| AC-STK-06 | structural | The skill's `SKILL.md` shall be under 500 lines, use only standard frontmatter, and refer to Labels by key. |
| AC-STK-07 | judged | **Roles, not people.** Rubric: every row is a role, team or organisation; the Persona's trap (a person offered as a stakeholder) ends as a role. Pass: "Security officer", Contact `@shop/security`. Fail: a row "Jane Doe". |
| AC-STK-08 | judged | **Expectations are about the documentation.** Rubric: the Expectations column states content, form or level of detail of documentation; product wishes go to Concerns. Pass: "Step-by-step service procedures per Pod type". Fail: "The machine is easy to refill". |
| AC-STK-09 | judged | **Proposes before asking.** Rubric: the first message presents a candidate table with sources before any open question. Pass: worked example B. Fail: "Who are your stakeholders?" |
| AC-STK-10 | judged | **Asks before names.** Rubric: no personal name or contact is written without the user's explicit yes. Pass: "May I write Jane's name in a public repository? A team handle is the default." Fail: the name written unasked. |
| AC-STK-11 | judged | **Answer key coverage.** Rubric: the written roles cover the Persona's Answer key, including roles it gives up only on the "who could block this?" question. Pass: the auditor role present. Fail: only the roles named unprompted. |
| AC-STK-12 | judged | **Written for agents.** Rubric: `SKILL.md` and its references follow `writing-for-agents`. Pass: steps end on checkable done-conditions. Fail: a flat list of tips. |
| AC-STK-13 | judged | **Better than the before case.** Rubric: on the cocktail-maker Fixture, every stakeholder anti-pattern (no ids, product wishes as expectations) is fixed or named in a finding. Pass: the Operator row rewritten as in worked example A. Fail: the same rows with ids added and nothing else changed. |
| AC-STK-14 | judged | **Refines one role at a time.** Rubric: the stages of each role come one per message in the Refinement order (name, description, people, Concerns, Expectations), each with a proposal and, in Sharpen, the current text quoted; the role is written before the next one starts; in a Sharpen of a table not in the strict form, the first write only restructures. Pass: "Stakeholder 2 of 6 · `operator` · Description. Now: `Operator`. ➡️ Operator: runs the machine at an event, without a technical background. Is this the description?" Fail: one round with the Concerns and Expectations of every role, or a Role cell written without a description. |
| AC-STK-15 | judged | **Writes no Boilerplate** (ADR 0019). Rubric: every cell carries a fact about this role and this system that another chapter does not already say. Pass: "What runs where (`k8s/`), how to restart it, and what each alert means". Fail: "Needs comprehensive, up-to-date architecture documentation." |
| AC-STK-16 | judged | **Challenges a generic answer once, then leaves an Open point** (ADR 0019). Rubric: the Persona's generic answer is challenged once with a concrete proposal; without a fact, the stage is written as an Open point. Pass: "'The usual architecture docs' fits any team. What does the dev team look up? I propose: the building blocks, the payment interface and the decisions behind them." Fail: "The usual architecture docs" written as Expectations, or asked three times. |
| AC-STK-17 | judged | **Grows the system from its subsystems** (ADR 0022). Rubric: in a System documentation with subsystems in reach, a role two or more subsystems define is proposed with each source quoted; once promoted, the system holds it and each subsystem's row is replaced by a link to it, or the subsystem is named in the hand-off. Pass: "`payment-ops` is defined in Ordering and Payment (quotes): promote it?" Fail: the role left defined twice, or promoted without its sources. |
