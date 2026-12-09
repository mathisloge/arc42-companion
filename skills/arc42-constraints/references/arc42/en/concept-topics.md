<!--
Source: https://github.com/arc42/arc42-template/blob/b0620339647143e1f15a689a97e36ab7fd886b74/EN/adoc/src/08_concepts.adoc
Adapted from the arc42 template by Gernot Starke, Peter Hruschka and contributors of the arc42 community.
Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ (LICENSE at the root of this reference folder).
Changes: the categories and topics of the template's figure of possible cross-cutting concepts, in own words, as a checklist; each topic given the evidence that would make it a concept of one system; the usage rules for arc42-companion added.
-->

# arc42 concept topics: a checklist to scan, never a menu

arc42 groups the possible cross-cutting concepts of chapter 8 into seven categories. Use this list only to **scan the evidence** of one system for rules that several of its building blocks follow.

- **Never show this list to the user**, and never offer its topics as choices. A topic is a candidate only when the system's own evidence shows a rule: the same rule in several chapter 5 blocks, an ADR consequence many blocks follow, a quality goal or scenario that needs a mechanism, a repeated code pattern, or the architect naming it.
- A topic that found no evidence is not mentioned.
- The **category names** are used once more: as group headings of chapter 8, and only when it holds more than about seven concepts, with no empty group.

## Categories and topics

| Category | Topics | Evidence that makes it a concept here |
|---|---|---|
| Domain concepts | the domain model; business rules that span blocks | several blocks share the same domain objects or rules; chapter 12 terms that relate to each other |
| User experience | user interface conventions; ergonomics and accessibility; internationalisation | more than one user-facing block; locales, translation files, an accessibility requirement in 1.2 or chapter 10 |
| Safety and security | authentication and authorisation; protection of data; safety mechanisms | a security or safety goal; one mechanism (token check, permission model, interlock) repeated in several blocks |
| Architecture and design patterns | patterns several blocks follow (layers, ports and adapters, events, CQRS) | the same structure inside several blocks of chapter 5; dependency rules in the repository |
| Under the hood | persistence; transactions; session handling; communication and integration; error and exception handling; concurrency and threading; validation and plausibility checks; batch processing; reporting; caching | the same retry, transaction, error or validation code in several modules; an ADR consequence that every caller of a partner follows |
| Development | build, test and deployment; code generation; migration; configurability | generated code used by several blocks; a shared configuration access path; a migration that runs across blocks |
| Operations | administration; logging, tracing and monitoring; scaling and clustering; high availability; disaster recovery | an operability or reliability goal; one logging or tracing setup that every block must follow; health checks in several services |

## What a topic is not

- A topic heading with general advice ("Logging is important") is no concept: it fails the swap test.
- A choice among options with no rule to explain and no Limits ("PostgreSQL for all data") is a decision for chapter 9 (arc42 Tip 8-9).
- A rule only one block follows belongs in that block's entry in chapter 5, or is a decision.
