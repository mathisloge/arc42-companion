# Research: readable quality scenarios (chapter 10) and ADRs (chapter 9) that stay machine-checkable

Question: how can quality scenarios and ADRs be as readable as possible for their real readers (architects deciding, developers implementing, reviewers, newcomers, stakeholders skimming) while `arc42-check` still parses the fields its Check rules read?
Researched 2026-12-03 against primary sources: docs.arc42.org, quality.arc42.org, SEI technical reports, Nygard's ADR post, MADR, Olaf Zimmermann's posts, Joel Parker Henderson's ADR repository, the ThoughtWorks Technology Radar, AWS, Microsoft and GOV.UK ADR guidance, digital.gov plain-language guidance, cucumber.io, Asciidoctor and GitHub docs.
Compared against `origin/develop`: [skill-arc42-quality-scenarios.md](../spec/skill-arc42-quality-scenarios.md) sections 5–7 and 11, [documentation-structure.md](../spec/documentation-structure.md#chapter-9-adr-strict) "Chapter 9 ADR (strict)", [skill-arc42-quality-goals.md](../spec/skill-arc42-quality-goals.md) (draft ADRs), ADRs 0004, 0010 and 0011, `skills/arc42-quality-scenarios/references/chapter-10-form.md`, `skills/arc42-quality-goals/references/goals-form.md`, and the rendered examples on `prototype/quality-scenarios` (`docs/prototypes/quality-scenarios/`).
Terms follow `GLOSSARY.md`: **Quality scenario**, **Target**, **Floor**, **Headline measure**, **Fitness function**, **Check rule**, **Label**.

## TL;DR

- **The scenario form already matches the strongest primary source.** SEI's own scenario refinement table opens with a one-sentence scenario, then goals and quality attributes, then the six parts ([CMU/SEI-2003-TR-016](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/), Table 2/3). The spec's order (requirement title, Goal, Q42, Kind, six parts, Measure/Target/Floor) is the same order. Keep it. Do not collapse the six parts, do not merge Target and Floor into one row.
- **The biggest scenario gains are cheap guidance, not new form:** a title pattern with a length cap, a rule that the title's number is the Target, an "anti-scenario" finding (SEI TR-014), and load/scope named in Environment (Q42 checklist item 6).
- **One latent conflict:** the prototype puts the Floor's reason in the Floor cell ("≤ 500 ms (the Station's reply timeout, …)"). CR-QS-03 compares the Headline scenario's Floor to 1.2's Floor as text, so a reason in the cell breaks the rule. The reason must live elsewhere.
- **ADRs are where readability is weakest today.** The strict form fixes four fields and leaves "context, decision and consequences … in free text". Every ADR source agrees on a decision-first title, context, considered options with reasons for rejection, the decision, and *all* consequences. MADR adds **Confirmation**, which is exactly the link from an ADR to a fitness function. All of this fits in the free text as a **default** body form, without touching the Check-rule fields.
- **Two strict-form gaps** versus the sources: no `rejected` status (MADR, AWS) and no date (arc42 Tip 9-8, MADR, GOV.UK). Both need a spec PR. The spec examples also print empty `Superseded by` and `Deviates from` rows, which only add noise; leaving them out keeps the check working.

## 1. Who reads what, first

| Reader | Needs first | Where the sources say so |
|---|---|---|
| Stakeholder skimming | One line per item: what is required, how much; one line per decision: what was decided | AWS: "Project members skim the headlines of each ADR to get an overview of the project context" ([AWS ADR process](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html)); arc42 10.1 overview "each line contains a category or topic and a short description" ([docs.arc42.org section 10](https://docs.arc42.org/section-10/)) |
| Architect deciding | Trade-off, rejected options, consequences, which goal won | arc42 Tips 9-2, 9-3, 9-6 ([section 9](https://docs.arc42.org/section-9/)); Nygard "All consequences should be listed here, not just the 'positive' ones" ([Nygard 2011](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions)) |
| Developer implementing | Stimulus, environment, response, the number, and how it is checked | SEI: "a scenario must, at the very least, have a clear stimulus and response" plus "a clear response measure" (TR-016 §2); MADR Confirmation ([MADR template](https://github.com/adr/madr/blob/develop/template/adr-template.md)) |
| Reviewer | Is each part present, measurable, does a failure have a consequence | Q42 acceptance-criteria checklist, 7 items ([Q42 article](https://quality.arc42.org/articles/specify-quality-requirements), "Writing Effective Acceptance Criteria"); Zimmermann's 7 review questions ([ADR review](https://www.ozimmer.ch/practices/2023/04/05/ADRReview.html)) |
| Newcomer | Why it is so, in full sentences | Nygard: write "as if it is a conversation with a future developer", full sentences, not bullet fragments (Nygard 2011) |

Result: **both artefacts need a skimmable first line** (the title) **and a complete, checkable body**. The spec already gets the first line right for scenarios (AC-QS-08) and for its ADR example ("ADR-07 Stop every pump on any Pod fault"), but only the scenario title is a rule.

## 2. Quality scenarios

### 2.1 What the sources say

**SEI.** The QAW report lists the six parts as "stimulus – the condition that affects the system; response – the activity that results from the stimulus; source of stimulus …; environment …; artifact stimulated …; response measure – the measure by which the system's response will be evaluated" ([CMU/SEI-2003-TR-016](https://www.sei.cmu.edu/documents/716/2003_005_001_14249.pdf), §3.8 Step 8). Its refinement template (Table 2) has the rows *Scenario(s)*, *Business Goals*, *Relevant Quality Attributes*, then the scenario components, then *Questions* and *Issues*. Artifact is labelled "Artifact (If Known)". The worked example (Table 3) shows the shape at its best:

> Scenario(s): When a garage door opener senses an object in the door's path, it stops the door in less than one millisecond.
> Business Goals: safest system; feature-rich product · Relevant Quality Attributes: safety, performance
> Stimulus: An object is in the path of a garage door. · Stimulus Source: object external to system, such as a bicycle · Environment: The garage door is in the process of closing. · Artifact (If Known): system's motion sensor, motion-control software component · Response: The garage door stops moving. · Response Measure: one millisecond

The same report: "Simply saying 'modify the system to incorporate the new discrete event generator' would not describe how well the architecture accommodated the modification. Given enough time and money, any modification is possible" (§2). That is the case for a measure in every change scenario.

**SEI, ATAM.** Utility-tree leaves are one-line scenarios with their number ("Storage latency on customer database no more than 10 ms. on average"), prioritised by (importance, risk) on High/Medium/Low because "stakeholders cannot reliably and repeatably make finer distinctions" ([CMU/SEI-2000-TR-004](https://www.sei.cmu.edu/library/atam-method-for-architecture-evaluation), §5.3). **Malformed and anti-scenarios:** "To be well formed, scenarios must clearly state the stimulus, the environmental conditions, and the measurable or observable response". An *anti-scenario* states the unwanted outcome ("… and system cannot respond"); it must be rewritten either as a change scenario or by negating the response ([CMU/SEI-2001-TR-014](https://www.sei.cmu.edu/documents/654/2001_005_001_13868.pdf), §2.3.3).

**arc42.** Scenarios "make quality requirements concrete and allow to decide whether they are fulfilled. Ensure that your scenarios are specific and measurable." Short form (Q42): context, source/stimulus, metric/acceptance; long form (SEI): id, name, the six parts ([section 10](https://docs.arc42.org/section-10/)). Tips 10-5, 10-6, 10-7 ask for usage, change and failure scenarios; Tip 10-7's example: "The system recognizes within 60 seconds if an external payment provider becomes unavailable. It will then notify an administrator within 60 seconds." ([Tip 10-7](https://docs.arc42.org/tips/10-7/)). Tip 10-1: keep 1.2 short and move details to 10, which can hold "more than 100 different quality scenarios" ([Tip 10-1](https://docs.arc42.org/tips/10-1/)). Only 10.1 is recommended as a table ("a simple table in which each line contains a category or topic and a short description", or a mind map).

**Q42.** Two tiers: Tier 1 *Requirement* ("One clear statement of what must be achieved") + 1–3 *Acceptance Criteria*; Tier 2 *Context* (1–3 sentences) + *Trigger* + 4 or more criteria. "We recommend starting with Tier 1 for most requirements." Checklist for criteria: be specific, measurable, include units, use thresholds, be testable, **state the scope** (load, data volume, user count), **define the failure path**. Anti-patterns: "System should be fast", thresholds without load ("p95 response time < 250 ms" with no concurrent user count), limits without a failure path, "available 7x24h 99%" without window. Q42's own criticism of the full SEI template: time-consuming, and "redundancy across Source, Artifact, and Environment" ([Q42 article](https://quality.arc42.org/articles/specify-quality-requirements), sections "Why the Full SEI Template Can Be Impractical", "Writing Effective Acceptance Criteria"). Q42 titles are short noun phrases ("Quick Unit Tests", "Access Control Enforcement"); the requirement sentence is separate.

**Gherkin, as a phrasing comparison.** Given = "the initial context of the system", When = "an event, or an action", Then = "an expected outcome", observable from outside; "we recommend 3-5 steps per example" ([Gherkin reference](https://cucumber.io/docs/gherkin/reference/), Keywords > Steps, Example). Mapping: Given = Environment (+ Artifact), When = Source + Stimulus, Then = Response + Measure. The order of the SEI parts in the spec reads the same way.

**Fitness functions.** A fitness function "provides an objective integrity assessment of some architectural characteristics" and lets architects "communicate, validate and preserve architectural characteristics in an automated, continual manner" ([ThoughtWorks Radar, Architectural fitness function](https://www.thoughtworks.com/radar/techniques/architectural-fitness-function), Trial, Nov 2017 / May 2018). The ADR side of the same idea is MADR's *Confirmation*: "Is there any automated or manual fitness function? If so, list it and explain how it is applied" ([MADR template](https://github.com/adr/madr/blob/develop/template/adr-template.md)).

### 2.2 Comparison with the spec

| Topic | Sources | Spec (`skill-arc42-quality-scenarios.md` §5–6, ADR 0010) | Verdict |
|---|---|---|---|
| First line | SEI Table 2/3 opens with a one-sentence scenario; ATAM leaves are one-liners with a number; Q42 Tier 1 *Requirement* | Heading = QS id + Q42 Tier 1 requirement sentence with its number (§6, AC-QS-08) | **Agrees**, and is stronger than Q42's noun-phrase titles: the number is visible in the tree and in any table of contents |
| Field order | SEI: scenario, goals, quality attributes, then stimulus…measure | Goal, Q42, Kind, Headline, Source…Response, Measure, Target, Floor, State, See | **Agrees**. Metadata first, then the story in Given/When/Then order, then the number |
| Six parts required | SEI requires stimulus, environment, response, measure; Artifact "(If Known)"; Q42 calls Source/Artifact/Environment redundant | All six required (CR-QS-01) | **Differs slightly**: SEI allows an unknown artifact. See Open questions |
| Measure split | SEI: "response measure"; Q42: thresholds + units + scope | Measure (what, unit, statistic, sample) + Target + optional Floor | **Agrees and goes further**. Q42 "State the Scope" (load, data volume) is not named: the spec's sample covers repetitions, not load |
| Failure path | Q42 checklist item 7 | Per-goal fitness function table, Failure path never empty (CR-QS-05) | **Agrees**; the table puts the failure path once per check instead of per scenario, which reads better than Q42's per-requirement criterion |
| Usage/change/failure | arc42 Tips 10-5, 10-6, 10-7 | Kind field; kind-coverage finding | **Agrees** |
| Prioritisation | ATAM (importance, risk) H/M/L per leaf | Goals ranked; one Headline per goal; no per-scenario priority | **Differs** by design (ADR 0004 ranks goals, not scenarios). Fine for v1 |
| Anti-scenarios | SEI TR-014 §2.3.3 | Not named; vague-title covers adjectives only | **Gap**, cheap to close |
| 10.1 overview | arc42: table or mind map of category + short description | Generated D2 tree goal → Q42 tag → scenario, full titles | **Agrees** (mind-map variant); the full titles carry the numbers |
| Procedure | Q42 Tier 2 puts "measured by …" into the criterion | Procedure moves out through `See`; the fitness function names the check | **Agrees in spirit**; keeps the scenario short |

### 2.3 Showing Target and Floor without clutter

- **Keep two adjacent rows.** CR-QS-03 compares Target and Floor separately with 1.2 ([check-rules.md](../spec/check-rules.md#qs-quality-scenarios)); a combined "≤ 200 ms / ≤ 500 ms" cell would need a new parser. Adjacent rows under Measure already read as "measure → aim → limit".
- **The title carries the Target, never the Floor.** The spec's examples do this (QS-02: "within 200 ms", Target ≤ 200 ms, Floor ≤ 500 ms). Nothing enforces it; a title number that drifts from the Target is the most misleading error a skimmer can meet. This is decidable by script (Recommendation 3).
- **No reasons inside the value cells.** The prototype's Floor "≤ 500 ms (the Station's reply timeout, [Reply Times](…))" reads well, but CR-QS-03 compares the Headline scenario's Floor with 1.2's "without markup and with runs of spaces collapsed". A reason in the cell makes the values differ. Put evidence in Measure's second sentence or in `See`. (AC-QS-10 asks for evidence "where it exists", but says nothing about where it is written.)
- **One statistic per Measure.** Q42's anti-pattern "p95 < 250 ms with no concurrent user count" and the spec's AC-QS-09 agree: the Target cell is then a bare operator + value + unit, which the reader can compare at a glance.

### 2.4 One-sentence rendering of the six parts

SEI Table 3 is the model: *When <stimulus> [during <environment>], <artifact> <response> within <Target>.* The spec's title already plays this role. A fixed pattern is not needed, but two title shapes cover nearly all scenarios and read well:

- usage/failure: "*<Who/what> <response> within <Target> of/after <stimulus>*" (spec QS-02, QS-03; arc42 Tip 10-7: "recognizes within 60 seconds if an external payment provider becomes unavailable");
- change: "*<Change> is done in at most <Target>*" (spec worked example B: "A new payment provider is integrated in at most 5 person-days"; SEI TR-016: "in less than two person-weeks").

Length: the controlled Writing guide caps a description sentence at 25 words ([conventions-and-diagrams.md](../spec/conventions-and-diagrams.md#2-writing-guide), after ASD-STE100's rules). The longest spec title (QS-02) has 16 words. The tree wraps titles at 32 characters, so a 25-word title becomes a six-line node.

### 2.5 Linking scenario ↔ goal ↔ fitness function ↔ ADR

Today ([skill-arc42-quality-scenarios.md §7](../spec/skill-arc42-quality-scenarios.md#7-links)): scenario → goal (Goal field), goal section → fitness function table (QS ids in rows), ADR → goal (*Winning goal*) and may name scenario ids, scenario → ADR only through `See`; "Nothing links back, so each link is stored once."

- MADR's *Confirmation* section is the natural home for "this decision is confirmed by fitness function X measuring QS-02". This makes the ADR → scenario link part of the decision, not an afterthought.
- Microsoft: when a decision changes, "write a new record that supersedes the original and link the two together" ([Azure Well-Architected, ADR](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record), "Implement an ADR"). That is a two-way link, written once in each record, because each side is read alone.
- For scenario ← ADR, a back link stored by hand would drift. If readers need it, it should be generated (like the tree), not written. See Open questions.

### 2.6 Rendering facts

- AsciiDoc `[horizontal]` renders as an HTML table (`<div class="hdlist"><table>`; verified with Asciidoctor 2.0.26). Widths are set with `labelwidth`/`itemwidth` as percentages ([Asciidoctor, horizontal lists](https://docs.asciidoctor.org/asciidoc/latest/lists/horizontal/)).
- Asciidoctor `[%collapsible]` renders as `<details>/<summary>`; `%open` expands it by default; outputs without support render it as a plain block ([Asciidoctor, collapsible blocks](https://docs.asciidoctor.org/asciidoc/latest/blocks/collapsible/)). GitHub Markdown supports `<details>`/`<summary>` and `<details open>` ([GitHub docs, collapsed sections](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections)).
- GitHub alerts (`> [!NOTE]` …): "Use alerts only when they are crucial for user success", "limit them to one or two per article", not consecutively, not nested ([GitHub docs, basic formatting, Alerts](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)). So one alert per scenario is out; at most the chapter's rules paragraph could be one.
- GitHub's markup library renders AsciiDoc with Asciidoctor and sanitises the HTML, removing "inline-styles, and `class` or `id` attributes" ([github/markup](https://github.com/github/markup)), so CSS-based column widths or role styling do not survive on GitHub.
- Collapsing the six parts would hide exactly what reviewers check, and the parser would have to read inside `<details>`. Not recommended.

## 3. ADRs (chapter 9)

### 3.1 What the sources say

**Nygard (2011).** Sections Title, Context, Decision, Status, Consequences. Titles are "short noun phrases" ("ADR 1: Deployment on Ruby on Rails 3.0.10"). Context is "value-neutral … simply describing facts"; Decision "is stated in full sentences, with active voice"; Consequences lists all of them, not only the positive ones. "The whole document should be one or two pages long." Numbers are sequential and never reused; a reversed decision stays and is marked superseded ([Nygard](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions)).

**MADR 4.0.0** ([adr.github.io/madr](https://adr.github.io/madr/), [template](https://github.com/adr/madr/blob/develop/template/adr-template.md)). Title: "short title, representative of solved problem and found solution". Mandatory: Context and Problem Statement ("two to three sentences … You may want to articulate the problem in form of a question"), Considered Options, Decision Outcome ("Chosen option: '…', because …"). Optional: Decision Drivers, Consequences ("Good, because … / Bad, because …"), Confirmation, Pros and Cons of the Options, More Information (including "if/when it should be re-visited"). Status values "proposed | rejected | accepted | deprecated | … | superseded by ADR-0123"; date "when the decision was last updated". Zimmermann's primer: "We see three to five elements as the essence of an ADR"; list "the chosen option first"; options "on the same level of abstraction" ([MADR primer](https://www.ozimmer.ch/practices/2022/11/22/MADRTemplatePrimer.html)).

**Y-statement** (Zimmermann). One sentence of six parts: context, facing (a non-functional concern), the decision, the neglected options, the benefit, the accepted drawback; optionally a "because" clause; split if long. The article's example: "In the context of the Web shop service, facing the need to keep user session data consistent and current across shop instances, we decided for the Database Session State Pattern and neglected Client Session State or Server Session State to achieve cloud elasticity, accepting that a session database needs to be designed, implemented, and replicated." ([Architectural decision making](https://www.ozimmer.ch/practices/2020/04/27/ArchitectureDecisionMaking.html)). It is a complete ADR summary in one sentence, which is what a skimming reader wants.

**Good practice and anti-patterns** ([How to create ADRs — and how not to](https://www.ozimmer.ch/practices/2023/04/03/ADRCreation.html)): scale length to the problem, disclose confidence, split long-term decisions into stages. Anti-patterns: *Fairy Tale* (only pros), *Sales Pitch*, *Free Lunch Coupon* (consequences hidden), *Dummy Alternative*, *Sprint* (one option), *Tunnel Vision*, *Maze*, *Blueprint or Policy in Disguise*, *Mega-ADR*, *Novel/Epic*, *Pseudo-accuracy* (weighted scores). Review questions include "Is the chosen solution described in an actionable way? Can it be traced back to requirements?" and whether the ADR has a review date ([ADR review](https://www.ozimmer.ch/practices/2023/04/05/ADRReview.html)).

**Joel Parker Henderson** ([architecture-decision-record](https://github.com/joelparkerhenderson/architecture-decision-record), quoted by [arc42 Tip 9-9](https://docs.arc42.org/tips/9-9/)): rational, specific ("one AD, not multiple"), timestamps, immutable ("amend … or supersede"); file names are "a present tense imperative verb phrase" (`choose-database.md`). His teams found "mutability has worked better", adding dated notes.

**arc42 section 9** ([docs.arc42.org](https://docs.arc42.org/section-9/)): "Important, expensive, large scale or risky architecture decisions including rationales"; form "list or table, ordered by importance and consequences" or separate sections per decision. Tips 9-2 criteria, 9-3 reasons, 9-6 "include rejected alternatives together with the reasons why these were rejected" ([Tip 9-6](https://docs.arc42.org/tips/9-6/)), 9-8 timestamps.

**Large-org guidance.** AWS: accepted ADRs are immutable; change means a new ADR that supersedes; a rejected ADR gets "a reason for the rejection to prevent future discussions"; reviews start with 10–15 minutes of silent reading ([AWS](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html)). Microsoft: append-only log, link superseding records both ways, record the confidence level, "Keep records pithy, assertive, on-topic, and factual", link design detail out but "the decision must be clear and stand alone" ([Azure Well-Architected](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record)). GOV.UK: title, date, status, context, decision, consequences, stakeholders consulted, links ([ADR framework](https://www.gov.uk/government/publications/architectural-decision-record-framework/architectural-decision-record-framework)). ThoughtWorks: lightweight ADRs, Adopt, stored "in source control, instead of a wiki or website" ([Radar](https://www.thoughtworks.com/radar/techniques/lightweight-architecture-decision-records), May 2018).

**Plain language.** "Active voice makes it clear who should do what"; present tense is "the simplest and strongest form of a verb"; avoid hidden verbs ([digital.gov, Writing](https://digital.gov/guides/plain-language/writing)); "use tables to make complex relationships clear", "Use lists for easy scanning" ([digital.gov, Design](https://digital.gov/guides/plain-language/design)). The ASD-STE100 site refused automated access (HTTP 403); the project's controlled Writing guide already states its rules (20/25 words, one topic per sentence).

### 3.2 Comparison with the spec

| Topic | Sources | Spec ([documentation-structure.md](../spec/documentation-structure.md#chapter-9-adr-strict) "Chapter 9 ADR (strict)", goals-form §5) | Verdict |
|---|---|---|---|
| Title | MADR: problem and solution; JPH: imperative verb phrase; Nygard: noun phrase | Example "ADR-07 Stop every pump on any Pod fault" (imperative, decision-first); no rule | **Agrees in the example**, not stated as a rule |
| Fields | Status in all; date in MADR, GOV.UK, arc42 9-8 | Status, Superseded by, Winning goal, Deviates from | **Differs**: no date |
| Statuses | MADR/AWS: proposed, rejected, accepted, deprecated, superseded | proposed, accepted, superseded, deprecated | **Differs**: no `rejected` |
| Supersede | Nygard, AWS: old marked superseded; Microsoft: link both ways; MADR: in status | *Superseded by* on the old ADR, CR-LNK-07 checks it resolves and has no cycle | **Agrees** on the old side; the new ADR's back link is not asked for |
| Empty fields | n/a | Example shows `Superseded by` and `Deviates from` rows empty | **Noise**: most ADRs will show two empty rows. The check reads an ADR as a sub-heading "followed by at least one of the ADR form's four fields" ([documentation-structure.md](../spec/documentation-structure.md) "Numbers"), so empty rows can be left out. The scenario form already says "optional rows left out when empty" |
| Body | Context, options with reasons for rejection, decision, all consequences, confirmation | "Context, decision and consequences follow in free text" | **Gap**: no default structure, no considered options, no confirmation |
| Goal link | ADR traces to requirements (Zimmermann review Q7) | *Winning goal* (ADR 0004), CR-QG-10/12 | **Agrees and is stronger**; but "winning" is only meaningful with the loser and its Guarantee, which the body does not ask for |
| Length | Nygard 1–2 pages; Microsoft "pithy"; Zimmermann scale to problem | none | **Gap**, cheap guidance |
| Draft ADR in hand-off | n/a | "Trigger: … Replayed ADRs to review: …" one line | **Thin**; the same default body would make drafts reviewable |

### 3.3 A readable ADR that keeps the strict fields

The strict part stays exactly as specified (fields read by CR-QG-10, CR-QG-12, CR-LNK-05, CR-LNK-07). Only the free text gets a default shape, distilled from MADR (mandatory parts + Consequences + Confirmation), Nygard (full sentences) and arc42 Tip 9-6 (rejected options with reasons). The content below extends the spec's ADR-07 example and is invented for illustration:

```markdown
<a id="adr-07"></a>
#### ADR-07 Stop every pump on any Pod fault

| | |
|---|---|
| Status | accepted |
| Winning goal | [QG-01](01-introduction-and-goals.md#qg-01) |

We stop every pump of every Pod when any Pod reports a fault, to keep Guests safe, and accept that the event pauses until the Operator clears the fault.

**Context.** A Pod fault can leave a pump running while the Station waits for a reply. Guests stand next to the pumps. (2–3 sentences, facts only.)

**Considered options.**
- *Stop every Pod* (chosen).
- *Stop only the faulty Pod*: rejected, because a fault in the shared link is not always visible to the other Pods.

**Decision.** Chosen: stop every Pod, because it is the only option that holds QS-02 when the link itself fails. QG-01 wins over QG-03; QG-03 keeps its Guarantee: ready to serve again within 2 min of the Operator clearing the fault.

**Consequences.** Good: one stop path, testable on the rig. Bad: a single faulty Pod pauses the whole event.

**Confirmation.** HIL stop test on every release candidate ([fitness functions of QG-01](10-quality-requirements.md#fitness-functions-qg-01)), measuring QS-01 and QS-02.
```

- The **first line** is a Y-statement (decision, goal achieved, downside accepted). It is what a skimmer reads after the title.
- **Empty optional rows are left out.** `Superseded by` appears only when status is `superseded`; `Deviates from` only on deviation ADRs.
- The **Decision** paragraph names the loser and its Guarantee from the 1.2 pairwise table, so *Winning goal* explains itself.
- **Confirmation** is the ADR → fitness function → scenario link (MADR).
- Bold lead words instead of sub-headings keep chapter 9's heading tree one level per ADR and do not create anchors the check might mistake for ADRs.

## 4. Anti-patterns to name in skills and rubrics

| Anti-pattern | Source | Applies to |
|---|---|---|
| Adjective instead of number ("fast", "in time") | Q42 article; spec vague-title | scenario title |
| Threshold without load/scope | Q42 checklist item 6 | Environment, Measure |
| Anti-scenario ("<stimulus> and the system cannot respond") | SEI TR-014 §2.3.3 | scenario |
| Limit without failure path | Q42 checklist item 7 | fitness function |
| Procedure in the measure | spec procedure-in-measure | Measure |
| Title number ≠ Target | (this research) | scenario |
| Reason text inside Target/Floor | CR-QS-03 comparison | scenario |
| Fairy Tale / Free Lunch Coupon (only pros, hidden consequences) | Zimmermann 2023; Nygard | ADR |
| Dummy Alternative / Sprint (one real option) | Zimmermann 2023; arc42 Tip 9-6 | ADR |
| Mega-ADR / Novel (design doc inside the ADR) | Zimmermann 2023; Microsoft "Avoid making decision records design guides" | ADR |
| Pseudo-accuracy (weighted score matrix) | Zimmermann 2023 | ADR |
| Bullet fragments instead of sentences | Nygard | ADR body |

## Recommendations

Ordered by value per cost. "Default" means it changes only prose, rubrics, skill references or free text and keeps every Check-rule field as is. "Spec PR" means a strict form or a Check rule changes.

1. **Leave out empty ADR rows.** Change the examples in [documentation-structure.md](../spec/documentation-structure.md#chapter-9-adr-strict) "Chapter 9 ADR (strict)" and `goals-form.md` §5 to drop empty `Superseded by` / `Deviates from` rows, and add the sentence the scenario form has: "optional rows left out when empty". Keeps the fields (an ADR is recognised by any one field; CR-QG-12 already treats a missing *Winning goal* like an empty one). **Default-form change**, though it edits a spec example, so it rides on the next spec PR.
2. **Default ADR body.** Add to the chapter 9 form: Y-statement first line; *Context* (2–3 sentences); *Considered options* with the reason each was rejected; *Decision* ("Chosen: X, because …", naming the losing goal and its Guarantee); *Consequences* (good and bad); *Confirmation* (fitness function and QS ids). One to two pages. Use the same body for draft ADRs in the hand-off (`skill-arc42-quality-goals.md` §4, `goals-form.md` §5). Keeps every field. **Default-form change** (replaces "Context, decision and consequences follow in free text").
3. **Title number equals the Target.** New warning rule (CR-QS-10): a non-withdrawn scenario whose title contains a value with a unit that differs from its Target value. Decidable by script, catches the most misleading drift. Until then, add it to AC-QS-08's rubric. **Spec PR** for the rule; rubric change is default.
4. **No reasons inside Target/Floor cells.** Add to §6 of [skill-arc42-quality-scenarios.md](../spec/skill-arc42-quality-scenarios.md#6-scenario-form) and `chapter-10-form.md` §5: "Target and Floor hold operator, value and unit only; evidence goes into Measure or See." Prevents CR-QS-03 failures on Headline scenarios. Fix the prototype pattern before it reaches the skill. Keeps fields. **Default-form change.**
5. **Anti-scenario and scope findings.** Extend the Findings table (§4) with `anti-scenario` (SEI TR-014) and add "the load, data volume or user count the number applies to" to Environment's guidance and to AC-QS-09's rubric (Q42 item 6). Keeps fields. **Spec PR** (findings table and rubric are spec text, no Check rule changes).
6. **ADR title rule.** State in the chapter 9 form: the title is the decision as an imperative phrase ("Stop every pump on any Pod fault", not "Pump stop strategy"), MADR's "problem and solution" in one line. Judged, not checked. **Default-form change.**
7. **Title patterns and length.** Add the two title shapes of §2.4 and "at most 25 words" to `chapter-10-form.md` §5 as guidance. **Default-form change.**
8. **`rejected` status.** Add `rejected` to the strict ADR statuses with a required one-line reason, so turned-down proposals stop being re-proposed (AWS, MADR). Touches the parsed Status values and CR-SET-06 recognition. **Spec PR** (strict form).
9. **ADR date.** Add an optional `Date` field (Label `adr.date`, ISO date of the last status change), per arc42 Tip 9-8, MADR and GOV.UK. Optional so existing ADRs stay valid. **Spec PR** (strict form, new Label).
10. **Supersedes back link.** Ask the new ADR to name the one it replaces in its free text ("Supersedes ADR-03"), per Microsoft. Default now; a checked *Supersedes* field that CR-LNK-07 compares with *Superseded by* would be a **Spec PR**.

Not recommended: collapsing the six parts into `<details>` (hides what reviewers check, needs a parser change); a combined Target/Floor cell (breaks CR-QS-03); an alert per scenario (GitHub's own limit is one or two per article); weighted scoring matrices in ADRs (Zimmermann's Pseudo-accuracy).

## Open questions

1. **Artifact unknown.** SEI labels Artifact "(If Known)" and Q42 calls it redundant. Should CR-QS-01 accept `Artifact: not yet known` for a `proposed` scenario, or is forcing a named artifact part of the value?
2. **Back links from scenarios to ADRs.** Readers of a scenario cannot see which decisions rely on it. A generated "Decisions" line (like the tree) would keep "each link stored once" by hand; is the cost worth it for v1?
3. **Chapter 9 decision log table.** arc42 asks for a "list or table, ordered by importance and consequences"; AWS readers "skim the headlines". A hand-written index duplicates Status and drifts; a generated one needs a tool subcommand. Is the heading list in the page's table of contents enough?
4. **Per-goal scenario overview.** The tree shows ids and titles, but not State or Floor. Do stakeholders need an "agreed vs proposed" overview, or is that a Check report concern?
5. **Empty header row in the Markdown two-column form.** `| | |` gives a table with an empty header row. A header such as "Field | Value" would need two new Labels and a recognition change. Is the current look acceptable?
6. **Immutability.** Nygard, AWS and Microsoft treat accepted ADRs as immutable; Henderson's teams add dated notes. The spec only governs the fields. Should the Writing guide say which one the plugin follows?
7. **Field values in English.** `usage`, `proposed`, `withdrawn` stay English in every language (documentation-structure.md, Label files). For a German document this is a readability cost; is a display Label for values worth the parser work later?
