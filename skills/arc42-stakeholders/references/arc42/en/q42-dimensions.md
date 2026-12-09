<!--
Source: https://github.com/arc42/quality.arc42.org-site/tree/549dc6966d7d03e34f694458762f2b21f5399d94/_pages
Adapted from Q42, the arc42 quality model (quality.arc42.org), by the arc42 community.
Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ (LICENSE at the root of this reference folder).
Changes: the nine dimension pages (tag-*.md) condensed into one line each in own words; their "What stakeholders mean by" tables regrouped by stakeholder role and shortened to cues; the roles "Admin" renamed "Operations" and "Others" split into the auditor roles the pages name; definitions, quotations, response measures and examples left out.
-->

# Q42 dimensions and stakeholder hints

The nine Q42 dimensions, what each one claims, and which dimensions a stakeholder role usually cares about. Use it to propose Q42 tags and to turn stakeholder Concerns into candidate qualities. The characteristics below the dimensions (191 of them, with synonyms) come from the run command's `q42` subcommand, never from this file.

## Dimensions

| Tag | The system claims to be … |
|---|---|
| `#reliable` | available when needed and consistently correct; detects, survives and recovers from faults |
| `#flexible` | adaptable to a changed context: new environment, workload, integration, locale or configuration, without redesign |
| `#maintainable` | cheap and predictable to understand, change, test and upgrade for its own maintainers |
| `#efficient` | fast and frugal at runtime: latency, throughput, capacity, memory, energy, network |
| `#usable` | easy and pleasant for its users to learn and operate, accessible, consistent, with few errors |
| `#operable` | easy to build, deploy, monitor, configure and run in production, at a fitting operating cost |
| `#suitable` | offering the functions its users need, in a fitting quality and at a fitting cost |
| `#secure` | protecting data and functions from unauthorised access, leaks and attacks; compliant with privacy rules |
| `#safe` | never endangering human life, health, property or the environment, in use or in service |

A tag claims something. Put a tag on a goal only when its Statement makes that claim; a tag that one scenario of the goal touches belongs on that scenario.

## Stakeholder hints

Typical Concerns per role, and the dimension each one points to. Match a stakeholder of 1.3 to the closest role; a hint is a cue to propose, never a goal.

| Role | Cue in a Concern | Dimension |
|---|---|---|
| User | available when I need it, correct results | `#reliable` |
| User | instant reaction, few steps, long battery life | `#efficient` |
| User | easy to learn, accessible, consistent | `#usable` |
| User | the functions I need, in fitting quality | `#suitable` |
| User | my personal data never leaks | `#secure` |
| User | it can never hurt me | `#safe` |
| Product owner | new features land quickly and estimates hold | `#maintainable`, `#efficient` |
| Product owner | fitting functions, easy to extend | `#suitable` |
| Management | predictable cost of development and operations, return on investment | `#reliable`, `#operable` |
| Management | low risk of data breaches, privacy and licence compliance | `#secure` |
| Management | no liability, nobody gets hurt, no harm to the environment | `#safe` |
| Developer | changes without side effects, readable code, fitting technology | `#maintainable` |
| Developer | fast builds and tests, automated deployment | `#efficient`, `#operable` |
| Developer | development follows the required safety standards | `#safe` |
| Tester | testable, repeatable test results, tests find real bugs | `#maintainable`, `#reliable` |
| Operations | easy to deploy, configure and monitor, crisis procedures in place | `#operable` |
| Operations | reliable start, update and release | `#reliable` |
| Operations | small attack surface, least privilege, intrusion detection | `#secure` |
| Operations | runs on a new platform, region or workload | `#flexible` |
| Domain expert | complies with the domain's safety standards | `#safe` |
| Safety auditor, regulator | compliance with safety standards and law | `#safe` |
| Security auditor, data protection officer | compliance with security and privacy rules | `#secure` |
