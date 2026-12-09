# Fixture: markdown-single-repo

## Exercises

A small Single-repo documentation in Markdown, in plugin form, with its Setup record: the Markdown forms (1.2, 1.3, 1.4, the chapter 9 ADR and chapter 12 term forms), the Diagram bridge, and the late-goal challenge. The unit is **late** (ADR 0011): chapter 9 holds three ADRs.

Chapter 5 gives `arc42-concepts` and `arc42-decisions` blocks to name. Its whitebox diagram shows only the blocks inside the system's boundary: the communication partners wait until chapter 3 is in plugin form (its partner table holds no `cp-` entries yet), because a partner shape without one is CR-VIEW-12. No block has a Code field: the Fixture holds no code.

Cases: *Sharpen* and *Re-rank* of `arc42-quality-goals`, *Create* of `arc42-quality-scenarios` (chapter 10 is Not yet written), *Update* of `arc42-stakeholders`, and the late-goal challenge with the Personas `quality-goals--markdown-single-repo--late-goal` and `quality-scenarios--markdown-single-repo--late-goal` in `evals/personas/`.

### What the unit holds

The booking site of a tennis club. Folder `docs/arc42/`, `arc42.yml` with `mode: single-repo`, `format: markdown`, `site.kind: plain`, `diagram_bridge: true`.

| Chapter | State |
|---|---|
| 1 | written: 1.1 (in plugin form: Why, Success and five Functions, no optional parts), 1.2 (three ranked goals QG-01 to QG-03 with the pairwise table), 1.3 (four roles with Approval relevance), 1.4 (Writing guide, Diagram guide and legend) |
| 3 | written: one context diagram as D2 with its bridge (`diagrams/context-court-booking.svg`) |
| 5 | written at level 1: the whitebox diagram `level-1-court-booking` with its bridge (`diagrams/level-1-court-booking.svg`), Why this split, the Interfaces table and four block entries (Booking, Payment, Notification, Administration), each with Responsibility and Interfaces |
| 9 | written: ADR-01 to ADR-03, each with a Winning goal |
| 12 | written: four terms in alphabetical order, without the Avoid column |
| 2, 4, 6, 7, 8, 10, 11 | Not yet written: anchor, heading and the `arc42:not-yet-written` marker; chapter 10 holds the anchors of 10.1 and 10.2 |

The Major stakeholders (`court-manager`, `treasurer`) are each served by a goal. Every Floor is a value a measurement can breach. The Scenarios row of each goal links to the chapter 10 anchor, because the goal sections of chapter 10 do not exist yet.

## Origin

Written for the suite. The club, the system and its people are invented.

The Diagram bridge is tool output: `diagrams/context-court-booking.svg` and `diagrams/level-1-court-booking.svg`, and the hashes in the `arc42:d2 begin` markers of `03-context-and-scope.md` and `05-building-block-view.md`, were written by `arc42-companion d2` (D2.js, light theme 0 and dark theme 200 of `diagram-style.d2`), and `arc42-companion bridge verify` passes on the unit. The hash is the first 12 hex characters of SHA-256 over the text of `diagram-style.d2`, one newline, then the D2 source after the pasted style block, both exactly as in the files (each ends with its own newline). After a change to the diagram or the style file, run `d2` on the page again and refresh the manifest.

## Contents

The documentation folder only, plus the `.gitattributes` entry that collapses SVG diffs. The help text comments the scaffold would add to unwritten chapters are left out, because the arc42 help text lives in `shared/arc42-cc-by-sa/`, which is a later ticket.
