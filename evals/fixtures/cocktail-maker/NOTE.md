# Fixture: cocktail-maker

## Exercises

The before case for the interview-led skills and for adopting a real multi-repository system. It is never a model of good content: its weak goals, stakeholders and scenarios are weak on purpose and stay weak.

- **Adopt** (`arc42-setup`): three Antora units, no `arc42.yml` anywhere, the chapter map to be detected, `diagram-conventions.adoc` and `naming-conventions.adoc` as existing conventions, D2 through Kroki.
- **Sharpen** (`arc42-stakeholders`, `arc42-quality-goals`, `arc42-quality-scenarios`): see "Weak on purpose" below.
- **Subsystem modes and cross-repository rules**: the System documentation links down to the Station and to Mechanics, and both link up to it.
- **Late unit**: chapter 9 holds 17 System ADRs, so the unit is late in the sense of ADR 0011. The ADRs use the adopted prefix `SYS-<n>` and relate each decision to goal ids in a "Quality Goals" section of their own, not in the plugin's *Winning goal* field.

Personas that run against it: `purpose--cocktail-maker`, `stakeholders--cocktail-maker`, `quality-goals--cocktail-maker` and `views--cocktail-maker--existing-chapter` in `evals/personas/`, all declared `Case: before`.

- **Existing chapter** (`arc42-views`, `views--cocktail-maker--existing-chapter`): Mechanics' chapter 5 (`cocktail-maker-3d/docs/modules/ROOT/pages/building-blocks.adoc`) is a list of `xref:` links to the part pages, not in plugin form, so the restructure comes before the new block. **Case setup**, after the Fixture copy is committed: in `cocktail-maker-3d/docs/modules/ROOT/pages/deployment-view.adoc`, replace line 57 `The inlet keeps room for the drink lines of a second Pod.` with `The inlet keeps room for the drink lines and the cables of a second Pod.` and leave it unstaged. The run also writes that page, so it goes through the workspace fallback (AC-CHAT-08).

### The three units

| Unit | Mode | Folder | Antora component | Pages |
|---|---|---|---|---|
| System documentation | system | `cocktail-maker/docs/system` | `system` | `modules/ROOT/pages/`, ADRs in `modules/adr/pages/` |
| Station | subsystem | `cocktail-maker/docs/station` | `station` | no chapters 10 and 12 |
| Mechanics | subsystem | `cocktail-maker-3d/docs` | `mechanics` | ADRs `CM3D-<n>` in `modules/adr/pages/` |

The two repositories sit side by side, as on a developer's machine, so a skill can reach the System documentation of Mechanics at `../cocktail-maker`. The playbooks are verbatim: `cocktail-maker/antora-playbook.yml` builds all three units, `cocktail-maker-3d/antora-playbook.yml` is Mechanics' preview.

### Weak on purpose

All in `cocktail-maker/docs/system/modules/ROOT/pages/`.

- `quality-goals.adoc` (1.2): five goals QG-01 to QG-05 in table order, "the order of the table is the priority", no rank, no pairwise decision, no stakeholder on any goal. `#secure` on QG-04 Serviceability. `#efficient` on QG-05 Usability. QG-03 Reliability hides a safety reaction ("a failing Pod stops the drink on every Pod").
- `index.adoc` (1, with 1.3): stakeholders in the columns *Stakeholder | Expects of the machine | Expects of the docs*, no ids, product wishes and documentation needs mixed.
- `quality-requirements.adoc` (10): 34 scenarios QS-01 to QS-34, one further goal QG-06. 32 are `Open` with Value `none`, one is `Provisional` (QS-16). Measures are long test procedures. There are no failure paths and no fitness functions.

## Origin

Frozen from two public repositories, by copy, at these commits:

- https://github.com/mathisloge/cocktail-maker commit 75b678117b7bc87c73d2ff983cc13a2907016cf1 (2026-11-21, "docs: ground the power and the held state of the show front in SYS-016 and IF-09")
- https://github.com/mathisloge/cocktail-maker-3d commit 9a60c232eedddf5cf2dc8cd1cf4289ad3874c4dc (2026-11-22, "docs(review): the outcome of the Station M1 challenge")

Every file in `environment/` is byte-identical to the file at that path in its commit, except the trimmed `pod.cpp`. `manifest.sha256` pins every file. A change to the Fixture is deliberate: edit it, then run `node scripts/check-eval-data.mjs --write-manifests` and review the manifest diff.

Licences: `cocktail-maker` is AGPL-3.0 (`environment/cocktail-maker/LICENCE.md` is kept). `cocktail-maker-3d` carries no licence file.

## Contents

Kept, as in the commits:

- the Antora component folders `cocktail-maker/docs/system`, `cocktail-maker/docs/station` and `cocktail-maker-3d/docs`: every text file (pages, navigation, `antora.yml`, partials, the D2 style partial, the glossary table);
- both playbooks and both `README.md` files, and `LICENCE.md` of `cocktail-maker`;
- repository evidence for the evidence sweep: `.github/workflows/build-and-test.yml` and `publish-docs.yml` (CI), `cmake/cocktail-maker.service` (operations), and the first 31 lines of `cocktail-maker/cocktail-maker/pod.cpp`, which hold the Station's reply timeouts (500 ms acknowledgements, 35 s for a pour that the Pod ends after 30 s).

Left out:

- binaries and large assets: images and 3D models (`images/`, `attachments/`), the vendored Antora UI bundle;
- the Antora UI theme (`docs/ui`), design notes and plans (`docs/superpowers`) and the docs tests (`docs/tests`), so the playbook of `cocktail-maker` names theme files that are not here;
- `docs/system/bom.cdx.json` (a generated bill of materials);
- all other code, the `.claude`, `.claude-plugin`, `plugins` and `CLAUDE.md` agent configuration of both repositories (it would steer the skill under test), and dotfiles such as `.gitignore` and `.pre-commit-config.yaml`.

Links to the left-out images and files do not resolve. A Check rule about them would report a Finding that the real repositories do not have, so cases never grade the left-out paths.
