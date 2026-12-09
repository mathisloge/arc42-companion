# Presentation and the entry stylesheet

`site.presentation` says where the documentation is read (ADR 0025): `styled` when a site generator the team controls publishes it, `plain` when it is read in the forge's file view or on a site another team owns. With `styled`, the published site shows Entries as cards with chips, from one entry stylesheet per system: `arc42-entries.css`, plus `arc42-entries.js` for a Markdown unit. `SKILL.md` points at the sections here by number.

The source is the same either way: switching presentation changes the `site.presentation` line, the stylesheet files and the generator's hook entries, and never an Entry or any other page.

## Contents

1. [Detect the generator](#1-detect-the-generator)
2. [The proposal item](#2-the-proposal-item)
3. [The files and where they sit](#3-the-files-and-where-they-sit)
4. [Install hooks](#4-install-hooks)
5. [A build file another team owns](#5-a-build-file-another-team-owns)
6. [Subsystems](#6-subsystems)
7. [Switching in Revise](#7-switching-in-revise)

## 1. Detect the generator

At Orient, look for these files from the unit folder up to the repository root, and note the first one found with its path:

| Generator | Detected from |
|---|---|
| Antora | the playbook `site.playbook` names, or an `antora-playbook.yml` |
| MkDocs | `mkdocs.yml` |
| Docusaurus | `docusaurus.config.js`, `.ts`, `.mjs` or `.cjs` |
| Jekyll | `_config.yml` (with a `Gemfile` naming `jekyll` or `github-pages`, or a `theme:` / `remote_theme:` key) |
| Asciidoctor build | a CI workflow step that runs `asciidoctor` (`.github/workflows/*.yml`, `.gitlab-ci.yml`), often publishing to GitHub or GitLab Pages |

The generator is never written into `arc42.yml`: its config file owns that fact (ADR 0009).

**Who owns the build file.** A build file in this repository is the team's own, unless the user says otherwise. A build file the unit only reaches from outside (a portal playbook in another repository, a platform team's site) belongs to another team: say so in the proposal and plan section 5.

## 2. The proposal item

One item of the combined proposal, framed by where the documentation is read, never by "styling":

- A generator found: "Presentation **styled**: your documentation is published by <generator> (`<file>`), so I add the entry stylesheet that shows ADRs, scenarios and risks as cards with chips. Or **plain**, if people read it in <forge>'s file view."
- None found: "Presentation **plain**: no site generator found, so I assume it is read in <forge>'s file view."
- Found, but the build file belongs to another team: propose **plain**, naming the owner, and offer **styled** with a hand-off to that team. When the user keeps or picks `styled`, follow section 5.

Write `presentation:` under `site:` in `arc42.yml` with the confirmed value. An absent value reads as `plain`, so a record written before this field stays valid.

## 3. The files and where they sit

With `styled`, in a System or Single-repo documentation:

- Copy `references/companion/arc42-entries.css` unchanged; for a Markdown unit also `references/companion/arc42-entries.js`. For a unit not in English, add the unit's Labels to the script, lower case: the texts of the chip fields and Q42 (Status, Kind, State, Headline, Priority, Q42) to `LABELS`, and for each strict table its first header Labels as a further list in `TABLES` (`stakeholder: [["id", "role"], ["id", "rolle"]]`).
- They sit where the style file sits (Site reference section 4): beside the 1.4 page in a plain Site, or in the unit folder when 1.4 is `absent`; under Antora in the component's `modules/ROOT/partials/`.
- Once written, the user owns them, like the Writing guide.

With `plain`, write neither file and no hook entry.

## 4. Install hooks

Add the files to the generator's own hook; change nothing else in the build file. Paths below assume the unit folder `docs/arc42/`; use the real one, relative to what each build file resolves from. Every hook entry is a change of the same write, shown in its Write review.

| Generator | Hook |
|---|---|
| Antora | the playbook's `ui.supplemental_files` (below) |
| Asciidoctor build | a `docinfo.html` beside the pages, and `-a docinfo=shared` on the build step (Asciidoctor drops docinfo in `secure` mode) |
| MkDocs | `extra_css` and, for Markdown, `extra_javascript` in `mkdocs.yml`, relative to `docs_dir` |
| Docusaurus | the classic preset's `theme.customCss` (keep the existing entry; make it a list) and the script as a client module |
| Jekyll | `assets/css/style.scss` imports the theme, then the stylesheet; the script through the theme's head include |

**Antora** (playbook, paths relative to the playbook; `partials/head-meta.hbs` is the default UI's empty extension point; a UI without that partial gets its `partials/head-styles.hbs` replaced, keeping its existing links):

```yaml
ui:
  supplemental_files:
    - path: css/arc42-entries.css
      contents: ./docs/arc42/modules/ROOT/partials/arc42-entries.css
    - path: partials/head-meta.hbs
      contents: <link rel="stylesheet" href="{{{uiRootPath}}}/css/arc42-entries.css">
```

**Asciidoctor build** (`docs/arc42/docinfo.html`, published with the pages; the build step copies `arc42-entries.css` next to the HTML when it writes to another folder):

```html
<link rel="stylesheet" href="arc42-entries.css">
```

```yaml
- run: asciidoctor -a docinfo=shared -D public docs/arc42/*.adoc && cp docs/arc42/arc42-entries.css public/
```

**MkDocs** (`mkdocs.yml`, `docs_dir: docs`):

```yaml
extra_css:
  - arc42/arc42-entries.css
extra_javascript:
  - arc42/arc42-entries.js
```

**Docusaurus** (`docusaurus.config.js`):

```js
presets: [
  ["classic", { theme: { customCss: ["./src/css/custom.css", "./docs/arc42/arc42-entries.css"] } }],
],
clientModules: ["./docs/arc42/arc42-entries.js"],
```

**Jekyll** (a GitHub Pages theme; `assets/css/style.scss` keeps its empty front matter, and `_config.yml` adds the unit folder to Sass's load paths so the stylesheet is imported by name):

```scss
---
---

@import "{{ site.theme }}";
@import "arc42-entries";
```

```yaml
sass:
  load_paths:
    - _sass
    - docs/arc42
```

For Markdown, `_includes/head-custom.html` (the GitHub Pages themes' head include):

```html
<script src="{{ '/docs/arc42/arc42-entries.js' | relative_url }}" defer></script>
```

The Docusaurus and Jekyll hooks have not yet been checked against a real build of every theme: after writing them, ask the user to build the site once and look at one ADR, and name the hook in the hand-off when they cannot.

## 5. A build file another team owns

Write the stylesheet files (section 3), and nothing in the build file. The hand-off gets one `user` item naming the owner, the entries to add from section 4, and that the site shows Entries plain until they are added. Example: "`user`: ask the platform team to add `css/arc42-entries.css` and `partials/head-meta.hbs` to the playbook's `ui.supplemental_files` (entries below); until then the site looks plain."

## 6. Subsystems

- **Under Antora** one playbook builds every unit, so the system's stylesheet serves them all: a Subsystem documentation writes no files and no hook.
- **A Subsystem documentation that builds its own site** (plain Site with its own generator) gets an exact copy of its System documentation's `arc42-entries.css` (and `.js`), where its own style file sits, and the hook of its own generator. Never adapt the copy: CR-STY-32 reports any difference. When the system's files cannot be read, write nothing and hand off the copy to `user`.
- **A System documentation shell** written for a subsystem gets the files of section 3, and the hook of the generator that builds it.
- **One generator building system and subsystem** outside Antora: the subsystem gets the exact copy too, where its hook needs it. An Asciidoctor build reads `docinfo.html` from each page's own folder, so the subsystem folder gets its own `docinfo.html` and copy, and the build step copies its stylesheet next to its HTML as well.

## 7. Switching in Revise

- **plain → styled:** sections 3 to 6.
- **styled → plain:** remove the hook entries this skill installed (section 4) and change the record's line. The stylesheet files stay: the user owns them; the hand-off names them so the user can delete them.
- Either way, only `site.presentation`, the stylesheet files and the hook entries appear in the write; no page changes.
