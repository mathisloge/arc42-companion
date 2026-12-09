# Stakeholder classes and evidence

The checklist for the candidate table (Create step 1) and the questions that catch missing roles (step 2). Walk every class; a class becomes a candidate when the repository shows evidence of it or when nearly every system has it (marked "standard class").

## Classes

| Class | Evidence that suggests it | Typical Expectations (of the documentation) |
|---|---|---|
| End users, customers | standard class; UI code, public API, a shop or app | rarely read it; what the system does with their data, in plain words, reusable elsewhere |
| Operations, on-call | deployment and operations config: `k8s/`, `helm/`, `terraform/`, `docker-compose*`, `*.service`, `nginx.conf`, runbooks, alerting rules; `CODEOWNERS` entries for them | what runs where, how to restart it, what each alert means |
| Developers, maintainers | standard class; `CODEOWNERS`, `CONTRIBUTING.md`, CI workflows | building blocks, interfaces, the decisions and their reasons |
| Product owner, sponsor, management | roadmap files, `README` goals, release process | the drivers, the quality goals, the risks and costs of options |
| Security, data protection | `SECURITY.md`, threat models, secret scanning, `CODEOWNERS` for security paths, privacy notices | data flows of sensitive data, trust boundaries, what is in and out of scope |
| Auditors, assessors, regulators, certification bodies | compliance folders (`pci/`, `iso27001/`, `gdpr/`, CE or safety files), attestation or certificate dates | evidence: the scope, the data flow, what changed since the last assessment |
| External partners and providers | API clients and SDKs (`src/payment/client.ts`), webhooks, contracts | the interface, its error handling, the versions in use |
| Neighbouring systems and teams | consumers of the API, shared libraries, sibling repositories, in a subsystem the sibling subsystem teams | the interface, change and release coordination |
| Testers, QA | test folders beyond unit tests, test plans, simulators | the testable quality scenarios, test environments |
| Support, service, field staff | support docs, service procedures, hardware maintenance files | step-by-step procedures, fault meanings, who may clear which fault |
| New team members | onboarding docs | the overview: context, building blocks, how to start |

## Candidate table

One row per candidate, numbered, with its source: the file and the fact (`CODEOWNERS` `/k8s/` → `@shop/ops`), or "standard class". Ask once: "Keep, drop or change each."

## Who questions

Ask in one numbered round, each with your proposed answer drawn from the evidence; a proposal of "nobody beyond the table" is fine when the evidence shows none.

1. Who must **know** the architecture?
2. Who must be **convinced** of it?
3. Who **works with** the architecture or the code?
4. Who **needs the documentation** for their work?
5. Who **decides** about the system or its development?
6. Who **could block** a release or the project? Propose the outside parties here: auditors, assessors, regulators, a provider's review, a works council, a customer's acceptance.

When the answer names a person, ask for the role or team behind the person and continue with that role.

## Influence and interest

To propose which roles are Major stakeholders you may place the roles on an influence/interest grid in the conversation. The grid is never written to any file (CR-STK-04).
