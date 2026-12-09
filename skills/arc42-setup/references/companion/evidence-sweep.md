# Repository-evidence sweep

The background subagent of the quality skills (`arc42-quality-goals`, `arc42-quality-scenarios`), of `arc42-constraints`, and of `arc42-views` and `arc42-concepts` in brownfield. It reads the repository for facts that hint at a quality and its numbers, or at a constraint, so the skill can show them as assumptions with their source while the interview runs.

## Start it

At the start of the skill's orient step, start one subagent in the background with read-only tools (a general-purpose or explore agent; no edits, no shell commands that change anything). Give it the brief below verbatim, with `<repo-root>` and `<unit-folder>` filled in. Carry on with the interview meanwhile; fold its findings into the next round once it returns. When subagents are not available, run the same brief yourself after the orient step, limited to file names and the first matches of each search.

## Brief for the subagent

> Sweep the repository at `<repo-root>` for evidence of the qualities the system must have and their numbers. Read only; change nothing. Skip `<unit-folder>` (the arc42 documentation, which the caller reads itself), vendored code, lock files and build output.
>
> Look for, in this order:
>
> 1. **Safety and stop code:** emergency stop, interlock, watchdog, fault handler, fail-safe state, limit switches, hazard or risk lists.
> 2. **Timeouts and limits:** timeouts, retries, deadlines, rate limits, queue and pool sizes, cache lifetimes, in code and in config (`nginx.conf`, gateway and client config).
> 3. **CI limits:** `timeout-minutes`, coverage thresholds, performance or bundle budgets, Lighthouse or load-test settings, required checks.
> 4. **Operations config:** replicas, resource requests and limits, autoscaling, health and readiness checks, backup jobs, SLOs, alert rules, maintenance windows, runbooks.
> 5. **Security and compliance:** authentication and authorisation setup, secret scanning, folders or files named after a regulation or audit (`pci/`, `gdpr`, `iso26262`, `CE`), threat models.
> 6. **Decisions:** ADRs or decision logs outside `<unit-folder>`, and README sections that state a quality promise ("works offline", "sub-second").
> 7. **Constraints** (only when the caller is `arc42-constraints`): the licence of the project and of its dependencies, language and runtime pins (`engines`, toolchain files), the CI build matrix and target platforms, container base images, deployment targets and cloud provider, partner interface specifications, linters and formatters, commit and release conventions, release and approval workflows, `CODEOWNERS`, privacy and compliance files, domain standards (IEC 62304, ISO 26262, Machinery Directive).
>
> 8. **Structure** (only when the caller is `arc42-views`): interface specifications (OpenAPI, AsyncAPI, protobuf, GraphQL schemas) and the partners they name, architecture-as-code and dependency rules (Structurizr, ArchUnit, dependency-cruiser, module boundaries), the top-level module and service folders with what imports them, infrastructure-as-code and deployment files (Kubernetes, Helm, Terraform, Compose), end-to-end tests and the flows they walk through.
>
> 9. **Code patterns** (only when the caller is `arc42-concepts`): the same mechanism repeated across modules or services: error handling and error types, retries and idempotency keys, transactions and their boundaries, authentication and permission checks, logging and tracing setup, configuration access, validation, shared domain objects. Give the modules each pattern appears in.
>
> Return at most 15 findings, strongest first, as one Markdown table:
>
> | # | From | Says | Number | Hints at |
> |---|---|---|---|---|
> | 1 | `nginx.conf:42` | upstream read timeout | 3 s | `#efficient` |
>
> - **From**: the file path relative to `<repo-root>`, with a line number where one fits.
> - **Says**: what the file states, in a few plain words. Quote, do not interpret.
> - **Number**: the value with its unit, or `—`.
> - **Hints at**: one or two Q42 dimensions (`#reliable`, `#flexible`, `#maintainable`, `#efficient`, `#usable`, `#operable`, `#suitable`, `#secure`, `#safe`); for a category 7 finding, the constraint category instead (`technical`, `organisational`, `legal`, `conventions`); for a category 8 finding, the View chapter instead (`3`, `5`, `6`, `7`); for a category 9 finding, `8`.
>
> Report facts only. A finding is evidence for the caller to confirm with the user, so leave goals, rankings and recommendations to the caller. When a category has nothing, leave it out; when nothing at all is found, return "No evidence found" and the folders you searched.

## Use the findings

Every finding is an **assumption to confirm**. Show it in an interview round as "from: `<file>`" with its number and your proposal, for example: "from: `nginx.conf` — timeout 3 s. Use 3 s as the Floor of the response time?" Write a finding once the user confirmed it in this session; `arc42-quality-scenarios` also writes a number the user let pass, by its States rule.
