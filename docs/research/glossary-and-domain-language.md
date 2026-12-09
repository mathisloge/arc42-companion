# Research: glossaries, domain terms and a path to Domain-Driven Design

Ticket: archived issue #78 (`arc42-glossary`, spec PR #82 on branch `docs/spec-arc42-glossary`). Issue and PR numbers in this note refer to the project's earlier repository, which is not public.
Researched 2026-12-03 against primary sources: docs.arc42.org, faq.arc42.org, the arc42 template repository, Eric Evans' *DDD Reference*, Martin Fowler's bliki, the DDD Crew repositories, contextmapper.org, ISO/IEC Directives Part 2, the NORDTERM *Guide to Terminology*, docs.asciidoctor.org, the GFM spec and GitHub's own Markdown renderer.
Terms follow `GLOSSARY.md`: **System documentation**, **Subsystem documentation**, **Single-repo documentation**, **Documentation unit**, **Check rule**. "The spec" means the branch `docs/spec-arc42-glossary`: `skill-arc42-glossary.md`, the *Chapter 12 term (strict)* form in `documentation-structure.md`, and CR-LNK-06, CR-STY-04 and CR-GLO-01/02 in `check-rules.md`.

## TL;DR

- **The v1 form is right in substance.** arc42 asks for a table with Term and Definition, sorted alphabetically, compact (10 to 30 terms), with optional extra columns for translations. The spec's `Term | Definition | Avoid` table, its domain-terms-only rule and its "one concept, one term" rule match arc42, ISO terminology practice and the `domain-modeling` skill.
- **Two spec details block later growth.** (1) CR-LNK-06 reads a table as a term table only when its header is *exactly* `Term | Definition [| Avoid]`. A brownfield glossary with arc42's own translation columns (Tip 12-4), or a later `Context` column, would stop being read. (2) The spec says nothing about row order; arc42 says alphabetical.
- **The spec has one internal gap.** A Subsystem documentation may define a local term that is listed in an Avoid cell of the System documentation. Capture explicitly allows this ("When the user says it is a different concept, treat it as a new term"). CR-STY-04 then reports every use of the subsystem's own term in its prose.
- **DDD conflicts with CR-LNK-06, but only by degree.** DDD expects the same word to mean different things in different bounded contexts (Evans, Fowler). ISO allows such homonyms as separate entries, each marked with its domain. CR-LNK-06 is a warning, and warnings can be suppressed with a reason. So v1 can keep the rule as long as the skill states that a deliberate local meaning is allowed and must be recorded.
- **For DDD later, no v1 glossary needs migration** if three things hold now: anchors never change (already in the spec), readers find columns by header Label rather than position, and the system glossary is the shared vocabulary of the whole system. Context names, the context map and translations between contexts can be added later, beside the term table and in chapters 5, 8 and 9.

## 1. What arc42 says about chapter 12

### Template help text

Source: <https://github.com/arc42/arc42-template/blob/main/EN/adoc/12_glossary.adoc> (branch `main`, read 2026-12-03).

- **Contents:** "The most important domain and technical terms that your stakeholders use when discussing the system." "You can also see the glossary as source for translations if you work in multi-language teams."
- **Motivation:** all stakeholders "have an identical understanding of these terms" and "do not use synonyms and homonyms".
- **Form:** "A table with columns <Term> and <Definition>. Potentially more columns in case you need translations."
- Anchor `[[section-glossary]]`. Table `[cols="e,2e" options="header"]` with header `|Term |Definition`.

docs.arc42.org repeats the same Content, Motivation and Form (<https://docs.arc42.org/section-12/>).

### Tips 12-1 to 12-6

| Tip | Says | Source |
|---|---|---|
| 12-1 Take the glossary seriously | A shared understanding of business and technical terms; "better explicit than implicit". | <https://docs.arc42.org/tips/12-1/> |
| 12-2 Document the glossary as a table | "Document the glossary as an alphabetically sorted table of the most important terms". Include business or requirements terms "if these are not defined elsewhere". Normative translations are allowed. "The glossary might be identical or similar to the „ubiquitous language" from Domain-Driven-Design (and therefore can also be contained in arc42 section 8 (crosscutting concepts))". | <https://docs.arc42.org/tips/12-2/> |
| 12-3 Amend the glossary by a (graphical) model | Explain the relationships of important terms in a diagram and base the definitions on it. | <https://docs.arc42.org/tips/12-3/> |
| 12-4 Include translations in the glossary | "Simply add one column to your glossary table for every language that you need to support". Example header: `Term (EN) | Definition | Translation DE`. | <https://docs.arc42.org/tips/12-4/> |
| 12-5 Keep the glossary compact, avoid trivia | "10-30 terms were often sufficient". Leave out general terms readers can look up elsewhere. | <https://docs.arc42.org/tips/12-5/> |
| 12-6 Make the product owner responsible | The product owner, or in traditional settings the project manager, maintains the glossary. | <https://docs.arc42.org/tips/12-6/> |

### Chapter 8 and the domain model

- **Tip 8-5** (<https://docs.arc42.org/tips/8-5/>): document business or domain models in section 8. "These elements and their relationships (the 'domain model') are the foundation of the so called *ubiqitous language*, a core pillar of DDD." Draw it as a diagram for an overview.
- **Tip 8-6** (<https://docs.arc42.org/tips/8-6/>): put "a graphical overview of your business or domain model within arc42 section 8 (concepts)" and "defer the textual definitions to section 12 (glossary)".
- **FAQ C-8-4** (<https://faq.arc42.org/questions/C-8-4/>): lists five ways to describe the domain model, the most advanced being "Create a ubiquitous domain language with several bounded contexts, model business entities and aggregates", and adds "You should always define the meaning of the most important business terms in a glossary." It does not explain DDD further.
- **FAQ C-12-1 and C-12-2** (<https://faq.arc42.org/questions/C-12-1/>, <https://faq.arc42.org/questions/C-12-2/>): table form, relevant terms only, product owner responsible. Nothing beyond the tips.

### What arc42 does not cover

- No arc42 source says how a system glossary and subsystem glossaries relate. FAQ J-1 (see `docs/research/arc42-multi-repo.md` on branch `research/arc42-multi-repo`) puts shared content in a common document but does not name chapter 12. That research's table marks "12 Glossary: shared domain terms / local terms only" as *inference*.
- docs.arc42.org has no keyword for DDD, bounded context or context map (<https://docs.arc42.org/keywords/>). faq.arc42.org has none for DDD or terminology (<https://faq.arc42.org/keywords/>). **arc42 has no official place for a context map.**

## 2. Rules for writing definitions

### Terminology standards

ISO 704 (principles) and ISO 1087 (vocabulary) are paywalled, and the ISO Online Browsing Platform refused automated access. I used two freely available sources from the standards and terminology bodies instead:

- **ISO/IEC Directives, Part 2** (9th edition, 2021), clause 16 *Terms and definitions*. Official page: <https://www.iso.org/sites/directives/current/part2/index.xhtml>. It returned 403 to automated access, so I read the 2021 redline PDF hosted by CTA (<https://www.cta.tech/media/1ebl2xah/iso-iec-directives-part-2.pdf>). Clause 16.5.2 says entries follow ISO 10241-1 and that "General principles and methods for terminology work are specified in ISO 704."
- **NORDTERM 8, *Guide to Terminology*** (Heidi Suonuuti, Finnish Centre for Technical Terminology, 2nd ed. 2001), which follows ISO 704 and ISO 10241: <https://internt.slu.se/globalassets/mw/stod-serv/kommmarkn.for/text-sprak/guide_to_terminology.pdf>.

Rules from these sources, and what each means for chapter 12:

| Rule | Source | For chapter 12 |
|---|---|---|
| **Intensional definition:** start from the nearest broader concept, then add the delimiting characteristics that set the concept apart from its neighbours. | NORDTERM 2.1.1, 2.2 | Adopt. "A dispensing unit that holds up to four bottles…" already has this shape (broader concept *dispensing unit*). |
| **Substitution:** the definition can replace the term in a sentence. | ISO Dir. 2, 16.5.6; NORDTERM 2.4 | Adopt as a test in Sharpen. It also rules out "X is…" and "a term used for…". |
| **No circular definition**, also not across two entries. | ISO Dir. 2, 16.5.6; NORDTERM 2.5.1 | Already a Sharpen anti-pattern. Add the across-entries case. |
| **Say what it is, not what it is not**, unless the absence of a characteristic is essential. | NORDTERM 2.5.2 | Not in the spec. Add as anti-pattern. |
| **No hidden definitions:** a definition describes one concept only; another concept that needs explaining gets its own entry. | NORDTERM 2.5.4 | Not in the spec. Add as anti-pattern; it is also how Capture finds new terms. |
| **Concise:** only what places the concept; extra information and examples go into a note. | NORDTERM 2.3; ISO Dir. 2, 16.5.7 and 16.5.9 | The spec's "one or two sentences" fits. Recommendation: the first sentence is the definition; the optional second one is a note or example. |
| **Only terms used in the document** are listed; common terms a qualified reader knows are not defined. | ISO Dir. 2, 16.5.4 and 16.5.5 | Matches the spec's "domain terms only" and the anti-pattern "a term the documentation never uses". |
| **Preferred, admitted, deprecated terms.** Admitted terms are accepted synonyms; deprecated terms are "no longer in use or whose use is discouraged". | ISO Dir. 2, 16.5.5; NORDTERM 3.3 | The spec's Avoid column is the ISO *deprecated* term. The spec has no *admitted* synonym. Keep it that way in v1 (see open points). |
| **One term, several concepts:** one entry per concept, with the domain in angle brackets before the definition (`die` ‹extrusion› …, `die` ‹moulding› …). | ISO Dir. 2, 16.5.6 | This is ISO's form for homonyms. The domain marker plays the role a bounded context plays in DDD (section 4). |
| **Cross-references** between entries are allowed; terms defined elsewhere in the vocabulary are highlighted. Only preferred terms are used inside definitions. | ISO Dir. 2, 16.5.4; NORDTERM 6.1 f) and g) | Matches the spec's "a definition that names another term links that term's anchor". The Avoid words must not appear in definitions either; CR-STY-04 does not check them there because "Chapter 12 term tables are not prose". |
| **Referencing another vocabulary:** "the terms and definitions given in [external document] and the following apply." | ISO Dir. 2, 16.5.3 | The standards' own pattern for a subsystem glossary that builds on the system glossary. |
| **Order:** systematic order preferred; "Alphabetical order is the least preferred order" (ISO); systematic "whenever possible", alphabetical permitted (NORDTERM 6.3). | ISO Dir. 2, 16.4; NORDTERM 6.3 | **Conflicts with arc42 Tip 12-2 (alphabetical).** For an arc42 table that grows one row at a time, alphabetical is the practical choice. The systematic view goes into the chapter 8 domain-model diagram (Tips 8-6, 12-3). |
| ISO-only typography: lower-case term, no leading article, no full stop. | ISO Dir. 2, 16.5.5 and 16.5.6; NORDTERM 6.1 | Do not adopt. arc42 glossaries are read as prose, and the spec's examples use sentences. |

### The `domain-modeling` skill (prior art for the interview)

Source: `mattpocock/skills` 1.3.2, `skills/engineering/domain-modeling/GLOSSARY-FORMAT.md` and `SKILL.md` (MIT).

- Rules: be opinionated and list the other words under `_Avoid_`; one or two sentences; "Define what it IS, not what it does"; bold other glossary terms in a definition; only project-specific terms; "Group terms under subheadings when natural clusters emerge."
- **Multiple contexts:** a `GLOSSARY-MAP.md` lists the contexts, where each `GLOSSARY.md` lives, and a **Relationships** section (`Ordering → Fulfillment: Ordering emits OrderPlaced events…`; `Ordering ↔ Billing: Shared types for CustomerId and Money`). This is a context map in prose, with one glossary per context.
- The spec already adopts the rules. The glossary map is the part it has not taken over; section 5 uses it.

## 3. Display form

### Table, not description list

| Option | Pros | Cons | Source |
|---|---|---|---|
| Table `Term \| Definition \| …` | arc42's own form (template, Tip 12-2). Same form in AsciiDoc and Markdown. Extra columns (translations, Avoid, later Context) fit without changing the shape. | GFM cells hold inline content only: "Block-level elements cannot be inserted in a table." No lists or second paragraph in a cell. | arc42 template; GFM spec 4.10 <https://github.github.com/gfm/#tables-extension-> |
| AsciiDoc `[glossary]` description list | Asciidoctor's native glossary: section style `glossary` plus block style `glossary` on the list. Descriptions can hold any AsciiDoc element. | No Markdown equivalent. Differs from the arc42 template. Extra fields have no natural place. | <https://docs.asciidoctor.org/asciidoc/latest/sections/glossary/>; <https://docs.asciidoctor.org/asciidoc/latest/lists/description/> ("Mixing lists") |
| Bold term plus `_Avoid_` paragraphs (`GLOSSARY-FORMAT.md`) | Easy to read in raw Markdown. | No anchors, and harder to parse for a Check rule. | `GLOSSARY-FORMAT.md` |

GFM has no description-list syntax: GitHub's renderer turns `**Pod**` followed by `: definition` into a plain paragraph. Raw `<dl><dt id="…">` survives sanitising (rendered through GitHub's REST endpoint `POST /markdown`, <https://docs.github.com/en/rest/markdown/markdown>, on 2026-12-03). That works but is not readable as Markdown source.

**Conclusion:** keep the table. Examples and notes stay a short second sentence in the Definition cell. An Examples column would break arc42's compactness (Tip 12-5) and is not in any arc42 source.

### Anchors in table cells

- **AsciiDoc:** "You can assign an ID to a table cell by placing an inline anchor at the start of the cell." (<https://docs.asciidoctor.org/asciidoc/latest/attributes/id/>, "On a table cell"). For list items and terms, "only the first anchor is registered for use as an xref within the document. The remaining anchors are auxiliary and are used for making deep links" ("On a list item").
- **Tested with Asciidoctor 2.0.26** on `| [[term-pod]][[term-module]]Pod | …`: both ids appear in the HTML, but `<<term-module>>` logs `INFO: possible invalid reference: term-module`. So **aliases serve old URL fragments; links must target the first anchor.** A bare `<<term-pod>>` renders as `[term-pod]`. With reftext, `[[term-pod,Pod]]`, it renders as `Pod`.
- **GitHub Markdown:** the docs describe `<a name="…">` as "Custom anchors" and do not mention `<a id>` (<https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax>, "Custom anchors"). The github/markup README says sanitising removes `id` attributes (<https://github.com/github/markup>, step 2). In practice, `POST /markdown` keeps `<a id="term-pod">` inside a table cell and rewrites it to `id="user-content-term-pod"`, the same treatment it gives `name`. That a `#term-pod` fragment then scrolls to it is GitHub page behaviour I could not test through the API; it is the same mechanism that serves heading links.
- **Non-ASCII terms** (`term-größe`) survive in both renderers. They are percent-encoded in URLs, so ASCII-folded anchors are more robust for non-English documents. This is inference, not a renderer limit.

### Order, grouping and status

- **Order:** alphabetical (Tip 12-2). Grouping under subheadings (`GLOSSARY-FORMAT.md`, and Kleanthous' "Structure by BC's" below) is the later path for contexts, not a v1 need.
- **Deprecated terms:** the Avoid column. ISO prints them in the same entry, marked `DEPRECATED:`. The spec's cell is the table equivalent, and keeping old anchors as aliases is the link-level equivalent.
- **Term status** (proposed, agreed, deprecated as a whole) has no arc42 source and no ISO entry field beyond the term types. Not needed: a removed concept is a removed row, and a renamed one keeps its anchor.

### Several languages

- arc42's answer is translation columns in one table (Tips 12-2 and 12-4, template help). The term in the document's language stays primary.
- The spec has one language per unit, and a Subsystem documentation reads its system's `labels:` (documentation-structure.md, section 10). The Avoid words are matched in that language. Nothing in v1 conflicts with arc42 except that a `Translation DE` column makes the table unreadable to the check (finding F1 below).

## 4. Domain-Driven Design: what the sources say

### Ubiquitous language and bounded context

From Evans, *Domain-Driven Design Reference* (2015, CC BY 4.0), <https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf>:

- **Definitions (p. vi):** *ubiquitous language* is "A language structured around the domain model and used by all team members **within a bounded context**". *Bounded context* is "A description of a boundary (typically a subsystem, or the work of a particular team) within which a particular model is defined and applicable." *Context* is "The setting in which a word or statement appears that determines its meaning."
- **Bounded Context (p. 2):** "Explicitly define the context within which a model applies… keep model concepts and terms strictly consistent within these bounds, but don't be distracted or confused by issues outside."
- **Ubiquitous Language (pp. 3–4):** "Within a bounded context, use the same language in diagrams, writing, and especially speech. Recognize that a change in the language is a change to the model."

From Fowler's bliki:

- *BoundedContext* (2014-01-15, <https://martinfowler.com/bliki/BoundedContext.html>): a utility company's "meter" meant different things to different departments; "Customer" and "Product" are similar polysemes. Contexts have "both unrelated concepts" and shared ones, model shared concepts differently, and map between them. "It's usually worthwhile to depict these using a context map."
- *UbiquitousLanguage* (2006-10-31, <https://martinfowler.com/bliki/UbiquitousLanguage.html>): "building up a common, rigorous language between developers and users". The page does not mention bounded contexts.

**Consequence:** strictly, DDD has **no system-wide ubiquitous language**. There is one language per bounded context, plus what contexts deliberately share. A "system-wide ubiquitous language" in DDD terms is the **shared kernel and published languages** together with the context names.

### Context map and its patterns

DDD Reference, part IV (pp. 29–38):

- **Context Map (p. 29):** "Identify each model in play on the project and define its bounded context… Name each bounded context, and **make the names part of the ubiquitous language**. Describe the points of contact between the models, outlining explicit translation for any communication, highlighting any sharing, isolation mechanisms, and levels of influence. Map the existing terrain."
- **Shared Kernel (p. 31):** "Designate with an explicit boundary some subset of the domain model that the teams agree to share. Keep this kernel small." It "shouldn't be changed without consultation with the other team."
- **Published Language (p. 36):** "Use a well-documented shared language that can express the necessary domain information as a common medium of communication, translating as necessary into and out of that language." It is often combined with an Open-host Service (p. 35).
- **Anticorruption Layer (p. 34):** "create an isolating layer to provide your system with functionality of the upstream system in terms of your own domain model… the layer translates in one or both directions as necessary between the two models."
- **Conformist (p. 33):** adhere to the upstream model; "you will share a ubiquitous language with your upstream team."
- Partnership (p. 30), Customer/Supplier (p. 32), Separate Ways (p. 37) and Big Ball of Mud (p. 38) are relationships between teams or models with no vocabulary of their own.

The DDD Crew *context-mapping* repository (<https://github.com/ddd-crew/context-mapping>, cheat sheet CC BY 4.0) summarises the same nine patterns.

### Tools and canvases

- **Bounded Context Canvas** (<https://github.com/ddd-crew/bounded-context-canvas>): one section *Ubiquitous Language*, "What are the key domain terms that exist within this context, and what do they mean?", next to Name, Purpose, Inbound and Outbound Communication and Business Decisions. So DDD practice keeps **one term list per context**.
- **DDD Starter Modelling Process** (<https://github.com/ddd-crew/ddd-starter-modelling-process>): context maps appear in *Decompose* and *Organise*. It does not say where the output is documented and does not mention a glossary.
- **Context Mapper CML** (<https://contextmapper.org/docs/context-map/>, <https://contextmapper.org/docs/bounded-context/>): a `ContextMap` has `type` (`SYSTEM_LANDSCAPE`, `ORGANIZATIONAL`), `state` (`AS_IS`, `TO_BE`), `contains` and relationships such as `OrderContext [U,OHS,PL]->[D,ACL] BillingContext` or `[SK]<->[SK]`. A `BoundedContext` has `domainVisionStatement`, `responsibilities` and so on, but **no glossary or term attribute**. CML's sample architecture document uses arc42 but leaves chapters 3 and 12 as template text (<https://contextmapper.org/ddd-cm-tla-sample-application/architecture>).

### arc42 and DDD together (practitioners, not arc42-owned)

- **Michael Plöd**, "Better software architecture documentation with Domain-driven Design" (2021-01-27, <https://speakerdeck.com/mploed/better-software-architecture-documentation-with-domain-driven-design>): slide 38 "Bounded Contexts are great candidates for the 1st level of the building block view in arc42"; slide 42 the Bounded Context Canvas "can also be your first bit of documentation for your building blocks"; slide 43 "The Ubiquitous Languge [sic] and parts of the Business Decisions should be a key element of the glossary"; slide 49 domain message flows fit the runtime view. The transcript does not place a context map.
- **Savvas Kleanthous**, "An introduction to arc42" (2020-05-28, <https://skleanthous.github.io/presentations/20200528-an-intro-to-arc42/presentation.html>): chapter 12 is "A place for our Ubiquitous Language", "Structure by BC's"; chapter 5 should "Clearly mark Bounded Contexts"; arc42 "doesn't cater for DDD-specific expectations by default".

## 5. How system and subsystem glossaries relate

### Today's spec against DDD

| Spec rule (branch `docs/spec-arc42-glossary`) | DDD / ISO view | Verdict |
|---|---|---|
| System chapter 12 defines terms shared across the system; a subsystem defines local terms only (skill §2 "Multi-repo"; documentation-structure §4 row "12 Glossary"). | Shared kernel and published language are the shared vocabulary; each context's own terms are local (DDD Ref. pp. 31, 36; Bounded Context Canvas). | **Fits.** A Subsystem documentation is the natural bounded context ("typically a subsystem", DDD Ref. p. vi). |
| A subsystem "never redefines a system term" (skill §2; CR-LNK-06, warning). | The same word may mean different things in two contexts (Fowler's "meter"). ISO allows homonyms as separate entries marked with their domain (Dir. 2, 16.5.6). | **Conflicts in principle.** Harmless in v1 because CR-LNK-06 is a warning, and warnings can be suppressed with a reason (`check-rules.md`, `arc42:ignore`). The skill text should say so instead of "never". |
| "The system's Avoid words apply in its subsystems as well" (skill §2), enforced by CR-STY-04 in the subsystem. | A word deprecated system-wide can be a valid term in one context (for example the system avoids `module` for `Pod`, while a CAD subsystem has its own `Module`). | **Conflicts, and the spec is inconsistent with itself.** Capture step 1 lets the user declare an avoided word a different concept and "treat it as a new term". In a subsystem that row is then reported by CR-STY-04 on every use. No rule decides which wins. |
| CR-GLO-01: one row per term in a unit. | One language per context. | Fits as long as a unit is one context. A Single-repo documentation holding several contexts (a modular monolith) needs (context, term) as the key later. |
| Anchors `term-<kebab-case term>`, unique per unit, never removed. | — | Fits. Cross-unit links are *(document, page, anchor)*, so `term-pod` in the system and `term-pod` in a subsystem never collide. |

### Where a context map would live in arc42

No arc42 source names a place (section 1). Candidates, with their evidence:

| Chapter | Argument | Evidence |
|---|---|---|
| 3 Context and scope | Context relationships to *external* systems (conformist to a payment provider, ACL to a legacy system) are business-context content. | arc42 section 3 is about neighbours; nothing about DDD. |
| **5 Building block view, level 1 (System documentation)** | When bounded contexts are the level-1 building blocks, the level-1 whitebox *is* the context map, and its interfaces carry the relationship patterns. | Plöd slide 38; FAQ J-1 puts level 1 in the shared document; Kleanthous "Clearly mark Bounded Contexts". |
| **8 Cross-cutting concepts** | When contexts do not line up with building blocks, a "domain model and contexts" concept holds the map as a diagram, and chapter 12 holds the definitions. | Tips 8-5 and 8-6; Tip 12-2 allows the ubiquitous language in section 8. |
| 9 Architecture decisions | The *choice* of a relationship (build an ACL rather than conform) is a decision. | arc42 section 9; DDD Ref. p. 34 frames the ACL as a response to a trade-off. |
| **12 Glossary** | Context names are terms ("make the names part of the ubiquitous language", DDD Ref. p. 29). A translation between two contexts' terms is a terminology table, like the Q42 tags table the spec already puts in chapter 12. | DDD Ref. p. 29; spec *Chapter 12 Q42 tags table*. |

**Synthesis (inference):** the map's *picture* goes in chapter 5 level 1 of the System documentation, or in chapter 8 when contexts and building blocks differ. Context *names* and *term translations* go in chapter 12. The *reasons* for each relationship go in chapter 9. This needs no new chapter and fits the System/Subsystem split: the System documentation owns the map; each Subsystem documentation owns its context's language and the translations it performs as the downstream side.

## 6. Findings for #78

- **F1. Header match is too strict for arc42's own form.** CR-LNK-06 (and through it CR-GLO-01, CR-GLO-02 and CR-STY-04) reads only tables whose header is exactly Term, Definition and optionally Avoid. arc42 Tip 12-4 and the template add translation columns. A brownfield glossary in that form is "not in plugin form" (CR-SET-06), and a later `Context` column would make every v1 reader blind to it.
- **F2. Row order is unspecified.** arc42 says alphabetical (Tip 12-2). Capture adds rows one at a time and needs a rule for where they go.
- **F3. Subsystem term against system Avoid word** is undecided between Capture step 1 and CR-STY-04 (section 5).
- **F4. "Never redefines a system term"** is stronger than its own rule (a warning) and than DDD and ISO practice.
- **F5. Alias anchors are deep-link targets only** in Asciidoctor: links must use the first anchor. The spec says aliases are kept "so links into chapter 12 never break", which holds for URL fragments, while `xref` to an alias logs a possible invalid reference.
- **F6. The definition rules miss two ISO/NORDTERM anti-patterns:** hidden definitions and negative definitions. The substitution test is a cheap, checkable form of "say what it is".

## Recommendations for #78 now

Each is small and names the spec line it would change. All are spec changes, so they belong in PR #82 (or a follow-up spec PR), not in the implementation.

1. **Read columns by Label, ignore unknown columns** (F1). `check-rules.md`, CR-LNK-06, sentence "Only a table whose header cells are exactly the Term and Definition Labels, optionally followed by the Avoid Label, holds terms." → "A table whose first two header cells are the Term and Definition Labels holds terms; an Avoid column is found by its Label anywhere after them, and other columns (translations, Tip 12-4) are ignored." Mirror it in `documentation-structure.md`, *Chapter 12 term (strict)*: "with an optional third column `Avoid`" → "with an optional column `Avoid`; further columns are kept and not read". The skill keeps such columns when it writes and fills them with empty cells for new rows.
2. **Alphabetical rows** (F2). `skill-arc42-glossary.md` §4, after "**Strict.**": add "Rows are sorted alphabetically by term (arc42 Tip 12-2); a new row is inserted in order." Capture step 3 "new rows only, in the strict form" stays true. Not a Check rule: brownfield order is not rewritten.
3. **Local term beats inherited Avoid word** (F3). `check-rules.md`, CR-STY-04, second paragraph: add "A word that is a term of the unit's own chapter 12 is not reported from the System documentation's Avoid cells." In `skill-arc42-glossary.md` §2 "Multi-repo", "The system's Avoid words apply in its subsystems as well" → "…apply in its subsystems as well, except a word the subsystem defines as its own term." Capture step 1 in a subsystem then writes the new row and names the overlap in the hand-off list "for the System documentation".
4. **Say what CR-LNK-06 protects, and allow a deliberate local meaning** (F4). `skill-arc42-glossary.md` §2 "Multi-repo": "never redefines a system term (CR-LNK-06)" → "does not redefine a system term (CR-LNK-06). When a word deliberately means something else in this subsystem, the row's definition says so and links the system term, and the skill proposes an `arc42:ignore CR-LNK-06` comment with that reason for the user to add." (Suppressions are written by the user, never by a tool, `check-rules.md` §4. Their scope is the whole section, so one comment covers every CR-LNK-06 finding in chapter 12. That is coarse, and it is a reason for step 4 of the DDD path.) `documentation-structure.md` §4 row "12 Glossary": "never redefines a system term" → "a system term is redefined only on purpose (CR-LNK-06)". Rule and severity unchanged.
5. **Links target the first anchor; AsciiDoc anchors carry reftext** (F5). `skill-arc42-glossary.md` §2 "Anchors stay": add "Links always use the row's first anchor; aliases serve old links only." *Chapter 12 term (strict)*, AsciiDoc example: `[[term-pod]]Pod` → `[[term-pod,Pod]]Pod`, so `<<term-pod>>` renders as `Pod`. This is optional; drop it if it complicates the CR-GLO parser.
6. **Two more anti-patterns and the substitution test** (F6). `skill-arc42-glossary.md` §2 Entry model, Definition row: after "what the concept *is*" add "starting from the nearest broader concept, then what sets it apart (it can replace the term in a sentence)". §3 *Anti-patterns*: add "a definition that explains another concept inside it (that concept gets its own row); a definition that says what the concept is not". Fits the existing AC-GLO-08 rubric; no new AC needed.
7. **Optional, one line:** §2 "Domain terms only": add "A glossary of 10 to 30 terms is typical (arc42 Tip 12-5)" as guidance for Create, not a rule.

Not recommended for v1: an Examples or Status column, a description-list form, ISO typography, admitted synonyms, a Context column.

## Path to DDD later

Ordered steps. Each one keeps v1 glossaries valid, because anchors never change, extra columns are ignored by v1 readers (recommendation 1), and new structures sit beside the term table.

1. **v1 as above.** The System documentation's chapter 12 is the system's shared vocabulary; each Subsystem documentation's chapter 12 is its context's local language. Nothing about DDD is named.
2. **Name the contexts.** A bounded context defaults to a Documentation unit: a Subsystem documentation, or a Single-repo documentation with one context. Its name becomes a term in the System documentation's chapter 12 (DDD Ref. p. 29). Where the name is stored is open: `arc42.yml` (ADR 0009 forbids duplicating facts owned elsewhere) or the chapter 5 level-1 entry the subsystem already links up to.
3. **Context map in the System documentation.** Chapter 5 level 1 when contexts are the level-1 blocks (Plöd), otherwise a chapter 8 concept "Domain and contexts" (Tips 8-5, 8-6). The relationship patterns (U/D, OHS, PL, ACL, CF, SK, P, SW) become D2 classes in the Diagram guide. CML's relationship syntax is the reference vocabulary. Each relationship that was a real choice gets an ADR in chapter 9.
4. **Declared homonyms.** A subsystem row that redefines a system term links the system term in the same cell, for example "*Differs from* [Pod](…#term-pod)". CR-LNK-06 then changes from "redefines" to "redefines without declaring it", with the same id. v1 rows that used suppression comments are found by the comment and need one edit at most. That edit is optional, not a migration.
5. **Translations between contexts.** A second strict table in the downstream unit's chapter 12, modelled on the Q42 tags table, such as `Own term | Upstream term | Upstream context | Relationship`. It records what an ACL or a conformist relationship translates. Published-language terms live in the System documentation's chapter 12, since they are shared by definition (DDD Ref. p. 36).
6. **Several contexts in one unit** (modular monolith). Option A: an optional `Context` column, read by Label, so CR-GLO-01 compares (context, term). Option B: one term table per context under a subheading (`GLOSSARY-FORMAT.md`; Kleanthous). Either way, a homonym added in a second context gets the anchor `term-<context>-<term>`, and the existing `term-<term>` stays on the first one. ISO's `‹domain›` marker (Dir. 2, 16.5.6) supports option A's semantics.
7. **Optional tooling:** import or export Context Mapper CML, and seed a context's term list from a Bounded Context Canvas' *Ubiquitous Language* section.

### Open questions

- Is a bounded context always a Documentation unit? Evans says "typically a subsystem, or the work of a particular team" (DDD Ref. p. vi), so a team-based split can cut across repositories.
- Context map in chapter 5 or chapter 8 by default? It depends on whether contexts are level-1 blocks. Needs a decision when step 3 is specified.
- Team relationships (Partnership, Customer/Supplier) are organisational. arc42 has no chapter for team structure; chapter 2 (organisational constraints) is the closest.
- Admitted synonyms and abbreviations: ISO has them, the spec does not. A unit that writes both "Quality goal" and "QG" in prose has no way to say "QG" is fine. Ids such as `QG-01` are not prose words, so v1 is unaffected.
- Should the System documentation's glossary carry translation columns (Tip 12-4) for multilingual subsystems, or should units stay one language each as v1 assumes?
- ASCII folding for anchors of non-English terms (`term-groesse` versus `term-größe`): both render; the spec's "kebab-case term" leaves it open.

## Open points / not found

- No arc42-owned source (docs, FAQ, template) covers bounded contexts, context maps or multi-unit glossaries. Everything DDD-specific here comes from Evans, Fowler, DDD Crew, Context Mapper and two practitioner talks.
- ISO 704 and ISO 1087 themselves were not read (paywalled; ISO OBP refused automated access). The rules above come from ISO/IEC Directives Part 2, 2021 redline copy, clause 16, which defers to ISO 704 and ISO 10241-1, and from NORDTERM 8, which summarises them.
- GitHub fragment scrolling to `user-content-` ids is client-side behaviour that the markdown API cannot show; the API only shows that the id survives.
- No Antora glossary feature was found. Antora only matters here through cross-component `xref:` to `#term-…` anchors, which the spec's link contract already covers.
