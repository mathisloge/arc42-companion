# Research: how systems42 combines req42 and arc42

Ticket: #53, part of the wayfinder map #52 ("req42 joins arc42 in the companion").
Researched 2026-12-17 against primary sources: systems42.org and its site repository, the systems42 GitHub organization (method repository, dashboard, shop example), the systems42 issue tracker, docs.req42.de and faq.arc42.org.
Studied to learn from, not to rebuild.
Terms follow `GLOSSARY.md`: **System documentation**, **Subsystem documentation**, **Single-repo documentation**, **Documentation unit**.

**Fact or inference.** Every claim carries a source link. A claim marked *(inference)* is my reading, not something the source says.

**Pinned revisions.** systems42 is pre-release and changes daily (its metamodel went to 0.8 on 2026-12-11). Every repository link below is pinned to the commit read:

| Repository | Commit |
|---|---|
| [systems42-org/systems42](https://github.com/systems42-org/systems42) (formerly `meta`: the method, its skills, and Systems42's own spec) | `a27af25a` |
| [systems42-org/systems42-dashboard](https://github.com/systems42-org/systems42-dashboard) | `2346f9f0` |
| [systems42-org/shop-example](https://github.com/systems42-org/shop-example) | `d5ff58c5` |
| [systems42-org/systems42.org-site](https://github.com/systems42-org/systems42.org-site) | `e417e7a3` |

Repository links below point at those commits.

## TL;DR

- **One spec, 17 "drawers".** The req42 side has R1 to R5 (Vision & Goals, Functional Requirements, Supporting Models, Resources & Team(s), Roadmap). The arc42 side has A1 to A5 (Solution Strategy, Building Block View, Deployment View, Runtime View, Crosscutting Concepts). Seven commons hold what both share: C1 Scope & Context, C2 Quality Requirements, C3 Constraints, C4 Stakeholders, C5 Domain Terms, C6 Decisions, C7 Risks & Assumptions. Each shared item is stored once.
- **arc42 chapters 1–3 and 9–12 are shared and only 4–8 are architecture-only.** Goals belong to req42 (R1). arc42's quality goals (1.2) are not a separate concept: they are the highest-priority quality requirements. arc42 chapter 9 is "the architecture slice" of one decision register (`kind: architecture | business | undefined`). Risks and technical debt are Issues with `kind: risk`.
- **The spec is a typed page graph, not chapter documents.** It has one Markdown page per item, with YAML frontmatter, `TYPE-NNN` IDs and wikilinks. Diagrams such as the context diagram, white box, sequence diagram, deployment diagram, story map and goal tree are projected from typed links and never stored. A metamodel stored as data (types, relations, frameworks, projections, rules) is linted.
- **Requirements and architecture are joined by typed links.** `drivers:` runs from a building block, decision, solution strategy or concept to a goal, FR, QR or constraint. `building-blocks:` runs from an FR to a building block, and `realizes:` from a runtime scenario to an FR. Inverses ("addressed by") are projected. The authors are still deciding which of these overlapping links to keep (systems42#105).
- **Agent workflow: seven loops as harness-neutral skills.** They are Bootstrap, Capture, Inspect, Resolve, Implement, Recover and Report. Humans own an immutable `raw/` inbox, the agent owns `wiki/`, every claim links its source, and contradictions go to the human. Implement goes from an FR to a plan, a branch and one PR with `Implements: FR-NNN` trailers. Git-based delivery-drift detection marks a built FR `outdated` when its text changes.
- **Scaling: one living spec per system, in a "home repository"** that lists the code repositories it covers (DR-048, accepted 2026-12-11). A part with its own stakeholders and releases becomes a separate system with its own spec. **Links between two specs are unsolved** (systems42#47, open). IDs collide across wikis and Obsidian links do not cross vaults. systems42 has no Subsystem-documentation concept.
- **Licence:** the method content is CC BY-SA 4.0, because req42 and arc42 are CC BY-SA and the ShareAlike clause carries over. The code is MIT. The public release is planned for early 2027. Authors: Peter Hruschka, Peter Gerstbach, Gernot Starke.

## 1. What systems42 is

- systems42.org calls it "Agentic Engineering with req42 and arc42". The page says: "Requirements and architecture in one markdown spec of 17 sections. AI agents read, fill, check and implement it." Its stated split is "humans set goals, constraints and key decisions; agents handle writing, checking and implementation" ([systems42.org](https://systems42.org/)).
- The arc42 FAQ lists it in the "42 family" header as "Agentic engineering based on req42 and arc42" ([faq.arc42.org/allquestions](https://faq.arc42.org/allquestions/)).
- The authors are Peter Hruschka (founder of req42, co-founder of arc42), Peter Gerstbach (req42 contributor) and Gernot Starke (co-founder of arc42) ([about page source](https://github.com/systems42-org/systems42.org-site/blob/e417e7a312fc65890141deb6cbcf099467566906/_pages/about.md)).
- **Status:** "We are currently testing our approach with many examples … Our plan: early 2027." The first seminar is in Vienna on 2027-01-28/29 ([get-started page source](https://github.com/systems42-org/systems42.org-site/blob/e417e7a312fc65890141deb6cbcf099467566906/_pages/get-started.md)). The GitHub organization dates from 2026-09-16 (`gh api orgs/systems42-org`).
- **Technology:** a Markdown wiki after Karpathy's "LLM Wiki" pattern, made of three layers: `raw/` sources, a `wiki/` of typed pages, and a schema. Obsidian is the recommended reader ("Obsidian is the IDE; the LLM is the programmer; the wiki is the codebase"), and a read-only dashboard shows the wiki to everyone else ([README](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/README.md); [idea page source](https://github.com/systems42-org/systems42.org-site/blob/e417e7a312fc65890141deb6cbcf099467566906/_pages/idea.md); live demo <https://dashboard.systems42.org>).

## 2. Document structure: the 17 sections

Source of truth: the three framework pages in the metamodel, [`framework.req42.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.req42.md), [`framework.arc42.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.arc42.md) and [`framework.commons.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.commons.md). Each section names the content types that live in it. "Every wiki folder belongs to exactly one section across all frameworks" ([`meta-metamodel.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/meta-metamodel.md)).

| Drawer | Title | req42 § | arc42 § | Content type(s) (ID prefix) |
|---|---|---|---|---|
| R1 | Vision & Goals | 01 | (1, goals) | goal (GOAL), stereotype `vision` or `objective` (PAM) |
| R2 | Functional Requirements | 04 (formerly "Product Backlog") | – | functional-requirement (FR), stereotype `agile`, `use-case`, `ears` or `prose`, each with levels |
| R3 | Supporting Models | 05 | – | diagram (text syntax: PlantUML or Mermaid); the entity diagram is projected |
| R4 | Resources & Team(s) | 09 + 10 | – | resource |
| R5 | Roadmap | 11 | – | roadmap-entry (RDM) |
| A1 | Solution Strategy | – | 4 | solution-strategy (SOL) |
| A2 | Building Block View | – | 5 | building-block (BB) |
| A3 | Deployment View | – | 7 | deployment-node (DN) |
| A4 | Runtime View | – | 6 | runtime-scenario (RS) |
| A5 | Crosscutting Concepts | – | 8 | crosscutting-concept (CC) |
| C1 | Scope & Context | 03 | 3 | context, external-interface (EIF) |
| C2 | Quality Requirements | 06 | 10 (and 1.2) | quality-requirement (QR), Q42 dimensions plus a quality scenario |
| C3 | Constraints | 07 | 2 | constraint (CON) |
| C4 | Stakeholders | 02 | 1 (1.3) | stakeholder (STK) |
| C5 | Domain Terms | 08 | 12 | domain-term (DT) |
| C6 | Decisions | – | 9 | decision-record (DR), MADR |
| C7 | Risks & Assumptions | 12 | 11 | issue (ISS), above all `kind: risk`, plus `> [!assumption]` markers |

The req42 section numbers match the req42 docs, which list sections 01 to 12: Business Goals, Stakeholders, Scope, Product Backlog, Supporting Models, Quality Requirements, Constraints, Domain Terminology, Assets, Teams, Roadmap, Risks / Assumptions ([docs.req42.de/category_a](https://docs.req42.de/category_a/)). systems42 renames some of them (R2 "Functional Requirements" was "called Product Backlog until the 2026 edition"; [`framework.req42.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.req42.md)).

The commons page cites Hruschka: "some drawers are managed jointly". For each commons drawer it gives both the req42 and the arc42 docs URL ([`framework.commons.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.commons.md)).

### Where each arc42 chapter goes

From the arc42 anchor ([`anchors/arc42.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/anchors/arc42.md)), which says: "this wiki shares sections 1–3 and 9–12 with req42 (the commons area) and implements the architecture-only sections 4–8 as one content type each."

- **Chapter 1 has no page of its own.** Goals live in R1, which belongs to req42. Quality goals: "arc42's quality goals (section 1.2) are not a separate concept here: a quality goal is a quality requirement, and the most important ones are those with the highest `priority`" ([`type.quality-requirement.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/types/type.quality-requirement.md)). Stakeholders live in C4. Nothing corresponds to arc42 1.1 "Requirements overview": the req42 side *is* the requirements.
- **Chapter 3:** one context serves both requirements and architecture. Technical interfaces are ordinary external interfaces (DR-036 point 3: [`DR-036`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-036-arc42-building-blocks-and-drivers.md)). The context diagram is projected from `EIF.flows` and from `STK.provides`/`receives`, and is "never stored" ([`AGENTS.md` type table](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md)).
- **Chapter 9:** "decision records of kind architecture, business or undefined; arc42 section 9 is their architecture slice" ([`framework.commons.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.commons.md)). A team meeting on 2026-10-12 merged architecture and business decisions into one register ([`DR-034`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-034-decisions-as-madr-records-in-the-wiki.md)).
- **Chapter 11:** risks are Issues (`kind: risk`). "Technical debt stays with Issues" (DR-036 point 5).
- **Chapter 4:** a solution-strategy page "links the decision records, never restates them" ([`anchors/arc42.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/anchors/arc42.md)).

### Shape of a page

- One file per item, `TYPE-NNN-kebab-title.md`, created only through `new-page.py` from templates. The universal frontmatter fields are `id, type, title, status, created, updated, sources, related, tags`. The status lifecycle is `draft → review → accepted → deprecated`, and Issues use `open → in-progress → resolved → wontfix` ([`AGENTS.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md)).
- Every architecture page (BB, SOL, RS, DN, CC) carries `state: outdated | current | planned | target` and `superseded-by:`, "so current and target show in one diagram". `status` (maturity) is kept apart from `state` (as-is or to-be) ([`AGENTS.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md); [`type.building-block.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/types/type.building-block.md)).
- Diagrams: anything a projection can draw is never drawn by hand. A hand-drawn diagram lives only on a `diagram` page with `shows:` links, "and whoever changes one of them updates the diagram in the same commit" ([`AGENTS.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md)).
- *(inference)* This differs fundamentally from arc42-companion, whose units are chapter pages in AsciiDoc or Markdown under arc42's own outline. systems42 gives up the readable arc42 document and gains a queryable graph. Its dashboard rebuilds the views a human reads.

## 3. The bridge between requirements and architecture

The typed relations, each declared once with its allowed edges in [`metamodel/relations/`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/relations/):

| Field (relation) | From → to | Meaning |
|---|---|---|
| `drivers` (inverse `addressed-by`, projected) | decision-record, building-block, solution-strategy → goal, FR, QR, constraint; crosscutting-concept → QR, constraint | rationale: "the requirements it rests on / answers" ([`relation.drivers.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/relations/relation.drivers.md)) |
| `building-blocks` (relation `concerns`) | FR → building-block | assignment, "set at capture" ([`relation.concerns.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/relations/relation.concerns.md)) |
| `scope-building-block` | use-case FR → building-block or context | the use case's system under discussion ([`relation.scope-building-block.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/relations/relation.scope-building-block.md)) |
| `realizes` | runtime-scenario → FR | the scenario carries out the FR ([`relation.realizes.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/relations/relation.realizes.md)) |
| `goal` | FR → goal | the FR serves the goal; `[]` means an explicit enabler ([`type.functional-requirement.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/types/type.functional-requirement.md)) |
| `applies-to` | crosscutting-concept → building-block, deployment-node | where a concept holds; empty means all |
| `decisions` (relation `shaped-by`) | building-block → decision-record | the decisions that shaped the block |

- The rationale behind the design (DR-036): "Real traceability, but lightweight: no matrix, no mandatory links. One statement of the schema; inverses projected, never stored." The authors also record a weakness: "`drivers:` is only as good as its upkeep; nothing flags a block without drivers" ([`DR-036`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-036-arc42-building-blocks-and-drivers.md)).
- **Unsettled.** In practice the FR→BB `building-blocks:` and BB→FR `drivers:` links drift apart. Systems42's own wiki has 5 pairs with both links and 8 with only one. The dashboard wiki has 3 with both, 7 with only `building-blocks:` and 22 with only `drivers:`. The authors are weighing three options and have not decided ([systems42#105](https://github.com/systems42-org/systems42/issues/105), open, 2026-11-30).
- *(inference)* For arc42-companion this is the core lesson. Keep one direction per kind of link, project the other, and write down which relations count for "the requirements of a building block" before an implementer agent reads them.

## 4. Agent workflow

The site presents three loops ([idea page source](https://github.com/systems42-org/systems42.org-site/blob/e417e7a312fc65890141deb6cbcf099467566906/_pages/idea.md)):

- **Capture:** markdownify the input, cross-check and link it into sections, and ask questions or file Issues where it does not fit.
- **Inspect:** time-triggered or explicit. Check the spec against rules and guardrails, flag gaps, and add findings to the Issue backlog.
- **Resolve:** a human picks an Issue, discusses it with the AI until it is decided or explicitly "cannot decide yet", and the AI writes the outcome back.

The method repository has seven loop skills plus one project skill, in `.agents/skills/sys42-*/SKILL.md`. Claude Code reaches them through `.claude/skills` symlinks ("harness independence", QR-002) ([`AGENTS.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md) § Harnesses and skills):

| Skill | What it does |
|---|---|
| `sys42-bootstrap` | first 30 minutes: name the system, seed a vision, capture the first terms and stakeholder |
| `sys42-capture` | one raw source becomes 8–15 typed pages. It is gated by an *opening round*: one question at a time before any page is written. A *closing round* of numbered questions, each with a recommended answer, follows. Only unanswered questions become Issues. The source gets an `SRC-NNN` provenance record with a sha256, and the original is archived to `raw/captured/` ([`sys42-capture/SKILL.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/.agents/skills/sys42-capture/SKILL.md)) |
| `sys42-inspect` | checks for contradictions, stale claims, orphans, broken links, anchor conformance (SMART, PAM, INVEST, MoSCoW), untestable QRs, unsourced claims, source drift, delivery drift, stereotype conformance, coverage gaps and stale diagrams. It auto-fixes only mechanical findings and queues the rest as Issues ([`sys42-inspect/SKILL.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/.agents/skills/sys42-inspect/SKILL.md)) |
| `sys42-resolve` | decide one Issue with the human, then update the pages and diagrams ([`sys42-resolve/SKILL.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/.agents/skills/sys42-resolve/SKILL.md)) |
| `sys42-implement` | the human selects an FR, a use-case slice, a roadmap entry or a building block. Then come a readiness check (open Issues, QRs and constraints, each blocking or not), an approved plan, a build on branch `implement/<id>-<slug>` with `Implements: FR-NNN` commit trailers, criterion-by-criterion evidence (`pass`, `fail` or `not verified`), the `delivery` fields, and one PR that the human merges ([`sys42-implement/SKILL.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/.agents/skills/sys42-implement/SKILL.md)) |
| `sys42-recover` | "archeology": top-down from code to an abstraction report in the inbox. Every finding is labelled `observed`, `read` or `assumed`. The skill writes no wiki pages, never derives goals or rationale, and writes no decision records, because "code shows only the option that was chosen" ([`sys42-recover/SKILL.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/.agents/skills/sys42-recover/SKILL.md)) |
| `sys42-report` | derives a view over the wiki for a question or audience (open Issues, coverage, stakeholder matrix, traceability) and files it as a page when it has lasting value |
| `sys42-new-project` | creates a new wiki and syncs or harvests method changes |

Cross-cutting rules ([`AGENTS.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md)):

- **Provenance.** "every claim derived from a source links that source in `sources:`. If you state something with no source, raise an Issue or flag it inline as `> [!assumption]`."
- **Contradictions are never resolved silently**, and the agent never picks a side.
- **Decisions pass three tests:** cross-cutting, expensive to reverse, and a real choice between named alternatives. "A standing rule or wanted capability is a requirement (FR, QR, CON), even when it was arrived at by deciding." The same section has a rule that field additions and renames go into the changelog.
- **Anchors** (SMART, PAM, INVEST, MoSCoW, MADR, Q42, user-story format, acceptance criteria) are advisory checklists: "Flag and propose — never block or silently rewrite."
- **Commit policy.** Each loop run is one commit, `<Operation>: <subject> (<IDs>)`. Drafts go to `main`. Promotion to `accepted` goes through a PR that only the human merges. A 2026-12-10 proposal makes the branching strategy a per-project choice, because `main` is protected in code repositories ([`delivery-spec-changes-travel-with-the-code.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/raw/delivery-spec-changes-travel-with-the-code.md), not yet captured).
- **Delivery drift.** `delivery.py` compares an FR with its last `implemented` or `partial` baseline in Git. If the text has changed, it sets `delivery: outdated`. "A typo-only change still requires human review" ([`sys42-implement/SKILL.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/.agents/skills/sys42-implement/SKILL.md)).

## 5. Artifacts

- **The spec:** `sys42/spec/wiki/<type>/` pages plus `sys42/spec/index.md`, a catalog the agent updates on every capture ([`AGENTS.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/AGENTS.md)).
- **Sources:** `sys42/spec/raw/` (inbox), `raw/captured/` (archived originals), and `raw/sources/SRC-NNN` (provenance records with a sha256).
- **Issues backlog:** `wiki/issues/ISS-NNN`, a content type inside the spec, not in an external tracker. "There is no standing dashboard — ask for an open-issues report."
- **Method, installed and synced:** `sys42/method/` holds the schema `AGENTS.md`, `metamodel/`, `templates/<language>/`, `anchors/`, `scripts/` (`new-page.py`, `metamodel-lint.py`, `delivery.py`, `candidates.py`, …) and `writing-style.md`. Project-owned overrides go in `sys42/custom/` (`conventions.md`, stereotypes, templates, brand), which sync never overwrites ([`sys42/method/README.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/README.md)). Project identity lives in `sys42/sys42.yaml`: system name, language, brand and dashboard version ([`sys42.yaml`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/sys42.yaml)).
- **Metamodel as data:** seven constructs (type, stereotype, relation, framework, projection, anchor, rule), each a Markdown page with machine-readable frontmatter. Rules carry `check`, `confidence` and `action: auto-fix | ask | issue`. Projections declare what they `reads`, "so no drift by construction" is checkable ([`meta-metamodel.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/meta-metamodel.md)). The metamodel is at version 0.8 ([`metamodel-version.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/metamodel-version.md)).
- **Delivery evidence:** `delivery` and `delivery-checked` frontmatter on implementable FRs, `Implements:` commit trailers, and the PR description with its criterion table.
- **Dashboard:** a separate repository and release (Docker or uv), read-only over the wiki. It searches, traces and lists open Issues ([systems42-dashboard README](https://github.com/systems42-org/systems42-dashboard/blob/2346f9f082b6053c307a5a6c7392565ea0e10ee7/README.md)).
- **Not in the spec:** "Estimate/owner are deliberately not modelled in the wiki (that belongs to the tracker, e.g. JIRA); the wiki holds requirement facts: stereotype, hierarchy, priority, release, order" ([`DR-012`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-012-functional-requirement-stereotypes.md)). No integration with an external tracker (Jira, GitHub Issues, GitLab, Azure DevOps, OpenProject) exists in the method. A grep for these names in the method and spec found only DR-012, FR-003 and an `issue-discussion.md` capture pattern.

## 6. Scaling to several teams and repositories

- **Installing into a repository (DR-047, accepted 2026-12-11).** systems42 installs into one visible `sys42/` folder in an existing or empty repository. Before this decision each wiki owned its own repository. A standalone spec is now simply an install into an empty repository ([`DR-047`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-047-systems42-installs-into-a-repository.md), [`DR-049`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-049-systems42-lives-in-one-visible-sys42-folder-with-method-spec.md)).
- **One living spec per system, in a home repository (DR-048, accepted 2026-12-11).** "A system often spans several repositories, for example a frontend, a backend and infrastructure." The options considered were one spec per repository, one spec per system in a home repository, and one spec per system in a code-free repository. The second was chosen, "because a system's goals, quality requirements and decisions cut across its repositories". The third is treated as a special case of it. The spec lists the code repositories it covers (FR-053, `code-repos:`, draft). Implement and Recover work in the repository that an FR or building block names. A delivery record must name its repository when that is not the home repository (FR-054) ([`DR-048`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-048-one-living-spec-per-system-in-a-home-repository.md), [`FR-053`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/functional-requirements/FR-053-name-the-code-repositories-a-spec-covers.md)).
- **Open:** whether a covered code repository that is not the home repository gets anything installed, such as a pointer block in its `AGENTS.md` (FR-053 open point; [delivery-install-into-repository.md](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/raw/captured/delivery-install-into-repository.md) open question 1).
- **Several systems, each with its own spec.** "Two systems that reference each other are a different case." The dashboard has its own stakeholders and release line, so it keeps its own spec, and the method repository keeps the dashboard only as building block BB-001 ([`DR-048`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/wiki/decisions/DR-048-one-living-spec-per-system-in-a-home-repository.md) More Information). Merging the two wikis was rejected partly because "Merging the wikis collides IDs: the dashboard wiki has 74 FRs and about 200 pages, `meta` has 42 FRs" ([delivery-releases-with-a-manifest.md](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/raw/delivery-releases-with-a-manifest.md)).
- **Cross-spec references are unsolved.** The open issue says "Obsidian wikilinks do not reach across vaults", that `FR-010` means different things in the two wikis, and that the dashboard's goals "cannot name the meta objectives they serve". The options are qualified IDs (`upstream: ["meta:GOAL-002"]` with a per-wiki prefix), plain GitHub URLs, or mirror stub pages, and the issue leans towards qualified IDs ([systems42#47](https://github.com/systems42-org/systems42/issues/47), open since 2026-11-19). As a stopgap, BB-001's `location:` holds a repository URL, although the field is defined as "directory / module / package in the code" (comment on #47).
- **Teams.** req42 sections 09 and 10 become one `resource` type (R4) for budget, time, teams and infrastructure ([`framework.req42.md`](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/method/metamodel/frameworks/framework.req42.md)). No mechanism exists for team ownership of spec parts beyond a stakeholder as an Issue's `owner`.
- **Method distribution across projects.** `new-project.sh new|sync|harvest` pushes method fixes into projects and harvests method work back as a patch. The proposed replacement is a release with a manifest of file hashes, so upgrades detect local changes instead of overwriting them ([README](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/README.md); [delivery-releases-with-a-manifest.md](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/sys42/spec/raw/delivery-releases-with-a-manifest.md)). The authors rejected a harness plugin marketplace as the main channel: "a plugin carries skills but not `sys42/`, and depends on one harness".
- *(inference)* **Compared with arc42-companion's modes.** systems42's "system in a home repository listing its code repositories" matches the companion's System documentation, except that systems42 has no Subsystem documentation. A part either stays inside the one system spec or becomes a separate system with its own spec, and linking two specs is the open problem #47. The companion already solves that problem for arc42: references across units are *(document, page, anchor)*, with up-links, a system pointer and inherited settings ([`docs/spec/documentation-structure.md`](../spec/documentation-structure.md) sections 6–7). That is the companion's advantage for "really big projects", and req42 content should reuse it.

## 7. Licence

- From the method repository's `LICENSE`: code (`sys42/method/scripts/`, `dashboard.sh`, maintainer tooling) is MIT. "Everything else", meaning the method (`AGENTS.md`, skills, metamodel, templates, anchors, docs), the wiki and the brand files, is CC BY-SA 4.0. "Systems42 builds on req42 and arc42, which are CC BY-SA 4.0 as well, and the ShareAlike clause applies to content derived from them" ([LICENSE](https://github.com/systems42-org/systems42/blob/a27af25aad54fe272cb8face1ed45504fd1c7c5d/LICENSE)). It was decided 2026-12-02 in [systems42#85](https://github.com/systems42-org/systems42/issues/85), whose comment adds: "before companies use Systems42 commercially, a lawyer should check the split by folder."
- The website content is CC BY-SA 4.0 ([systems42.org](https://systems42.org/) footer). The shop-example and dashboard repositories use the same MIT and CC BY-SA split (their `LICENSE` files at the pinned commits).
- *(inference)* arc42-companion is MIT ([`LICENSE`](../../LICENSE)). The companion may learn from systems42's ideas freely. Copying its skill text, templates, metamodel pages or anchors would bring CC BY-SA obligations into the companion. That is a further reason to study the method and not reuse its text, as the map already intends.

## 8. What arc42-companion can take from this

All *(inference)*, offered as input to the map, not decisions.

1. **Shared items have one home.** systems42's commons list fits arc42-companion's chapters almost one-to-one: context (3), quality requirements and goals (1.2/10), constraints (2), stakeholders (1.3), glossary (12), decisions (9), risks (11). The companion's existing skills already own most of these. req42 work would then add only the req42-only sections: goals and vision, functional requirements, supporting models, resources and teams, and roadmap.
2. **arc42 1.1 becomes a pointer.** With req42 present, arc42 1.1 shrinks to a summary and a link into the req42 side, as systems42 has no separate requirements overview. The companion's `arc42-purpose` already writes "where its requirements live".
3. **Decide the decisions question explicitly.** systems42 keeps one register with a `kind` field (architecture or business). The companion's `arc42-decisions` owns architecture decisions only. Business decisions from req42 work need a home: the same register with a kind, or a separate one.
4. **Quality goals are top-priority quality requirements.** This matches ADR 0002's rule that quality goals live in System or Single-repo documentation. req42 §06 and arc42 §10 can be one set of scenarios, with arc42-quality-scenarios as their only writer.
5. **Traceability by typed links, inverses projected.** Pick one direction per link kind, from architecture to requirement as `drivers`, and from FR to building block as an assignment. Define which relations count, because systems42 shows that two overlapping links drift (#105).
6. **Implementation evidence and drift for the software factory.** `Implements: FR-NNN` trailers, per-criterion evidence and Git-baseline drift on requirement text are a ready pattern for agents that build from the spec.
7. **Keep effort and ownership in the tracker.** systems42 leaves estimates and owners to the tracker (DR-012) and keeps its own open-question backlog inside the spec. With the companion's goal of linking Jira, GitHub, GitLab, Azure DevOps and OpenProject, the split "requirement facts in the doc, work items in the tracker, linked by ID" is the natural boundary. systems42 has not built that link.
8. **Use the companion's multi-unit model.** For System and Subsystem modes, the companion's existing cross-unit link model covers the gap that systems42 has left open (#47). req42 content in a Subsystem documentation should only add and link up, never restate, like the companion's chapters 2, 4, 8 and 9.
9. **Keep in mind that systems42 is a moving target.** It has no public release before early 2027, a 0.x metamodel, and accepted decisions that are days old (DR-047 to DR-049, 2026-12-11). Aligning the companion's structure with systems42's drawer IDs or file layout now would be premature. Aligning with req42 and arc42 themselves is stable.

## Sources not reached or not used

- `docs.systems42.org`: the repository holds only a README stub ("user guide and reference documentation", commit `b2cd6e32`), so no user guide exists yet.
- No talks, papers or articles about systems42 by its authors were found beyond the website and one blog post about the dashboard ([`_posts/2026-11-21-the-systems42-dashboard.md`](https://github.com/systems42-org/systems42.org-site/blob/e417e7a312fc65890141deb6cbcf099467566906/_posts/2026-11-21-the-systems42-dashboard.md), not needed for the question).
