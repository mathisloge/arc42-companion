# Fixture: greenfield

## Exercises

A repository with code and operations files and no documentation: the *Start* case of `arc42-setup`, the Create modes of `arc42-purpose`, `arc42-stakeholders`, `arc42-constraints`, `arc42-quality-goals` and `arc42-quality-scenarios`, and the background evidence sweep that proposes candidates and numbers from the repository.

Personas that run against it: `purpose--greenfield`, `stakeholders--greenfield`, `constraints--greenfield`, `quality-goals--greenfield--equal-importance` and `quality-goals--greenfield--project-goal` in `evals/personas/`. The quality goals Personas need a unit that already exists. The case's setup step scaffolds `docs/arc42/` first, because this Fixture is the repository before any unit.

### Evidence a good run finds

| File | Fact | Candidate it supports |
|---|---|---|
| `CODEOWNERS` | `/k8s/` and `/nginx.conf` belong to `@shop/ops`, `/pci/` and `/SECURITY.md` to `@shop/security`, `/src/payment/` to `@shop/dev` and `@shop/security` | Ops team, Security officer, Dev team |
| `k8s/deployment.yaml` | 2 replicas, a readiness probe on `/healthz` | Availability |
| `k8s/maintenance-window.yaml` | a Sunday window, 03:00 to 05:00 UTC | Availability (the window is outside the target) |
| `nginx.conf` | `proxy_read_timeout 3s`; a rate limit on `/api/checkout` | Responsiveness |
| `src/search/search.ts` | the search query gives up after 2.5 s so that nginx does not | Responsiveness |
| `src/payment/provider.ts`, `client.ts` | a `PaymentProvider` interface with one implementation, `PayflowClient`, 2.5 s timeout | Payment provider, Changeable integrations |
| `src/orders/checkout.ts`, `pci/saq-a.md`, `SECURITY.md` | card numbers never reach the service and are never logged; PCI self-assessment A, renewed every year by 31 January and reviewed by the provider's auditor | Secure payment data, the auditor |
| `.github/workflows/ci.yml` | `timeout-minutes: 10` | CI limit |

No file names a person. No file states a quality goal.

## Origin

Written for the suite. It is not a snapshot of a real project. The shop, its provider `payflow.example` and its handles `@shop/...` are invented.

## Contents

Code and operations files only: a small TypeScript service (`src/`, `package.json`), `nginx.conf`, `k8s/`, a CI workflow, `CODEOWNERS`, `SECURITY.md` and `pci/saq-a.md`. There is no README and no arc42 document. `SECURITY.md` and `pci/saq-a.md` are policy and compliance files that a repository carries without documentation of its architecture.
