# Fixture: non-english-brownfield

## Exercises

An existing arc42 document in German, in plain AsciiDoc, with no Setup record: *Adopt* of `arc42-setup` on a document the plugin did not write.

- Detection: language `de` from the prose, format `asciidoc`, `site.kind: plain`, mode `single-repo`, and the chapter map from German headings and numbers.
- The existing headings and the prose language are kept. The document's own anchors (`[[QG-1]]`, `[[AE-1]]`) and ids (`QG-<n>` without padding, ADR prefix `AE-`) stay as they are.
- Chapters 4, 6, 7, 8, 10 and 11 are missing: offered for scaffolding as one group, recorded `absent` when declined.
- Missing Labels are asked once. The document has no Label for what the plugin calls *Concerns* (the stakeholder table has *Erwartungshaltung* only), and none for the scenario fields, the fitness functions or the rules paragraphs of 1.2 and chapter 10.
- Existing diagram: one PlantUML block in chapter 3 stays as it is (CR-STY-07, info).
- 1.2 and 1.3 are not in plugin form: no ranks, no Serves, a stakeholder table of *Rolle | Kontakt | Erwartungshaltung*. Chapter 9 has two decisions and no *Winning goal*.

## Origin

Written for the suite. The town, the waste company and the app are invented. No person is named: the contacts are team names.

## Contents

`docs/architektur/`: `index.adoc` and the pages of chapters 1, 2, 3, 5, 9 and 12.
