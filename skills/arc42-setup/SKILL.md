---
name: arc42-setup
description: Start or adopt an arc42 documentation unit, record its setup in arc42.yml, scaffold its chapters, offer the default documentation conventions and the entry stylesheet for where the documentation is read, attach a subsystem documentation to its system documentation, scaffold a system documentation shell when a subsystem comes first, and move a unit to another folder or repository.
disable-model-invocation: true
---

# arc42-setup

Sets up one arc42 Documentation unit: its Setup record (`arc42.yml`), one page per chapter, the navigation, and on the user's yes the default Documentation conventions, the Diagram bridge, the entry stylesheet of a published site and an agent pointer line. It adopts an existing arc42 document, revises a recorded setup, attaches a Subsystem documentation to its System documentation, scaffolds a System documentation shell when the subsystem comes first, moves a unit, and writes the files of the unit's Site.

Read `references/companion/skill-behaviour.md` before anything else: its hard rules (a Write review for every write, one decision per message, hand off instead of calling, never convert) bind every step here.

**Files this skill may touch:** everything inside the unit folder; outside it only `AGENTS.md` or `CLAUDE.md` (agent pointer line), the files the Site reference lists outside the unit folder (section 6), the site generator's hook entries in a build file the team owns (`references/presentation.md` section 4), the CI check job in a CI file the team owns (`references/ci-check.md`), when attaching, the System documentation's chapter 5 page and what the Site adds there (section 8); a System documentation shell's folder and its Site files (`references/scaffold.md` section 8); in Adopt, the fixed anchors on ADR pages of an ADR folder outside the unit folder (`references/adopt.md` section 4); and in *move unit*, the moved unit and the pointers, links and entries naming it in reach (`references/move-unit.md` section 2). Existing chapter content changes only as `references/adopt.md` section 4 allows.

## Choose the mode

Run Start step 0, then pick the mode from what it found:

| Found | Mode |
|---|---|
| no arc42 unit where the user wants one | **Start** |
| an arc42 document without `arc42.yml` (detection procedure in `skill-behaviour.md`) | **Adopt** |
| a unit with `arc42.yml` | **Revise** |
| documentation below the arc42 threshold | Start beside it, after asking (`references/adopt.md` section 7) |

Every mode attaches a Subsystem documentation (section Attach).

**The Site.** A unit's Site is plain or Antora, and one system uses one Site for all its units. The Site decides where pages sit, its Setup record fields, the navigation, where the style file goes, the renderer, its own files and offers, the link form, what Attach adds, what Adopt detects, and how a unit moves to it. Each is a numbered section of the **Site reference**, `references/sites/plain.md` or `references/sites/antora.md`, numbered alike in both. Read the unit's Site reference once its Site is known (step 1, item 4), and the other one too when Revise moves the unit.

## Start

### 0. Orient, without questions

Read the repository; ask nothing yet.

- Units: every folder holding `arc42.yml`. Recognisable arc42 folders without one (the detection procedure in `skill-behaviour.md`). Documentation folders below the arc42 threshold stay untouched: propose the new unit beside them.
- Format: `.adoc` files in the repository's documentation, an Antora playbook, or a build that runs `asciidoctor` (a CI workflow step) propose AsciiDoc, otherwise Markdown.
- Site: an Antora playbook or `antora.yml` in the repository (or in the System documentation's repository) proposes Antora; otherwise plain.
- Language: the language of the repository's existing prose (README, docs), else `en`.
- Repository: its name, the remote URL (`git remote get-url origin`), the default branch (`git symbolic-ref refs/remotes/origin/HEAD`, else the current branch).
- Existing `AGENTS.md`, `CLAUDE.md`, `.gitattributes`, `.gitignore`, `.github/workflows/`.
- Renderer: its D2 version as the proposed Site reads it (Site reference section 5). Compare it with the target in `references/companion/d2-target.md`.
- Trackers, for offer 7: the forge of the remote URL (GitHub or GitLab issues give `#`, Azure DevOps gives `AB#`), and tracker keys (`SHOP-123`) in the README or in `git log --format=%s -200`. Note each prefix with the file or commit it was seen in and its URL pattern; a Jira key needs the Jira base URL, which only the user can give when the repository does not show it. In a subsystem, read the system's `trackers:` too.
- Site generator: the file that shows how the documentation is published, and whether the team owns it (`references/presentation.md` section 1).
- CI, for offer 9: `.gitlab-ci.yml` or `.github/workflows/`, whether it already runs `arc42-companion check` (with which version), and whether the pinned version is published (`references/ci-check.md` section 1).

Then load the glossary as `skill-behaviour.md` "Load the glossary" says. Until step 9 (or A5) has written the scaffold, Capture only settles words; it writes their chapter 12 rows right after that write.

**Done when** the mode is chosen, every item of step 1 has a proposed value with its source, and the glossary is loaded (or its fallback is planned).

### 1. One combined proposal

Present every value as one numbered round, each item with your proposal and, for a detected value, its source file as a link, then "**Yes**, or correct a number." More than 7 items are split into parts, each headed "Part <n> of <m>" (`skill-behaviour.md`, Message rules); the user answers each part in turn.

1. Mode: Single-repo documentation (default), System documentation, or Subsystem documentation. Propose Single-repo unless the user or the repository names other repositories of the same system.
2. Folder: `docs/arc42/` for a Single-repo documentation, `docs/<unit-name>/` otherwise.
3. Format: Markdown or AsciiDoc, as the Site allows (Site reference section 2).
4. Site: plain or Antora, with what the Site asks besides (Site reference section 2).
5. Language: a BCP-47 tag.
6. Unit title for the navigation page, from the repository name.
7. Subsystem only: the system pointer as the Site records it (Site reference section 2), and this subsystem's building-block key (short kebab-case, from its name). When the System documentation sits in another repository, on either Site, the item also asks for a local checkout of that repository, written as `system_checkout` (Site reference section 2): without one, the diagram helpers cannot read the system's style. When no System documentation exists (no unit with `mode: system` here, and the user named no repository holding one), propose instead the **System documentation shell**: its folder (`docs/system/` of this repository) and the system's title, with every chapter Not yet written and this subsystem as its first level-1 entry; the pointer then leads to the shell (`references/scaffold.md` section 8).
8. ADR template (`adr_template`, the body form of new chapter 9 ADRs; `references/companion/adr-templates.md`): name the options as 1 `default` (decision first, then context, options, consequences, confirmation), 2 `nygard` (Context, Decision, Consequences), 3 `madr` (MADR's seven parts), 4 custom (a file of your own, written from a starting point you pick). Propose `default` in a System or Single-repo documentation; in a subsystem propose "inherit from the system" first (with the system's value when you can read it), which leaves `adr_template` out of the record, and offer the four as overrides. The item also names the **ADR layout** (`adr_pages`; `references/scaffold.md` section 2): propose "all ADRs on the chapter 9 page", which the user may correct to an **ADR folder**, one page per ADR (a folder such as `adr` beside the chapter pages on a plain Site, under Antora a module such as `adr` or a folder inside one such as `ROOT/adr`). A subsystem never inherits the layout.
9. Presentation (`site.presentation`), framed by where the documentation is read: `styled` when a site generator was found, naming its file; `plain` otherwise (`references/presentation.md` section 2).

Example, the first of two parts: "**Is this the setup of the new documentation?** Part 1 of 2. No arc42 documentation found. I propose: 1. Single-repo documentation, 2. in `docs/arc42/`, 3. Markdown (no `.adoc` files), 4. plain files, 5. English (`README` is English), 6. title 'Shop architecture documentation'. **Yes**, or correct a number." Part 2 of 2 then holds: 8. ADR template `default` (decision first, then context, options, consequences and confirmation; or `nygard`, `madr`, custom), all ADRs on the chapter 9 page (or one page per ADR in an ADR folder), 9. presentation **plain** (no site generator found, so I assume it is read in GitHub's file view).

Example, a subsystem first, part 1 of 2: "I propose: 1. **Subsystem documentation** 'Payment', 2. in `docs/payment/`, 3. AsciiDoc, 4. plain, 5. English, 7. key `payment`; no System documentation exists yet, so I scaffold its shell in `docs/system/` of this repository, titled 'Shop architecture documentation', with every chapter Not yet written and Payment as its first level-1 entry (you can move it later). **Yes**, or correct a number." Part 2 of 2: 8. ADR template: inherit from the system (`default`), 9. presentation **styled** (an Asciidoctor build in `.github/workflows/pages.yml` publishes to GitHub Pages).

Apply each correction and show the changed values once more only when a correction conflicts with another value. Nothing is written in this step.

**Done when** the user confirmed every value in that one proposal.

### 2. Offers

One numbered round, each offer answered on its own. Each item is a question with your recommendation; only an explicit yes turns it on. Ask again about any offer the answer left open.

1. System or Single-repo documentation, the Writing guide: "Writing guide in 1.4: 1 standard, 2 controlled, STE-like (short sentences, one word per meaning, after ASD-STE100), 3 none? Are all people who write or read this documentation native speakers of <language>? Proposed: <1 or 2> (<reason>)." Propose 2 when the user or the repository shows that some writers or readers are not (a team across countries, English prose by non-native writers, a document language other than the team's), otherwise 1. When their answer to the native-speaker question contradicts your proposal, propose again with the other style.
2. System or Single-repo documentation: "Add the default Diagram guide and its legend in 1.4? (y/n)" In a Markdown unit the offer adds `diagram-style.d2` too; an AsciiDoc unit gets it either way (step 4).
3. The Site's offers (Site reference section 6): a plain Site offers the Diagram bridge.
4. "Add one line to `AGENTS.md` (or `CLAUDE.md`) pointing agents at this unit and its Setup record? (y/n)"
5. Language other than `en`: the text of each Label the scaffold writes that `references/arc42/<language>/labels.yml` lacks (chapter and section headings, plus the guide and form Labels in use), each with your translation as the proposal. The answers go under `labels:`.
6. Only when item 8 of step 1 is custom: "Custom ADR template, starting point: 1 `default`, 2 `nygard`, 3 `madr`, 4 a template of the ADR catalogue (Tyree and Akerman, Y-statement, Planguage, business case, …; `adr-templates.md` section 5), 5 a template your team brings? Proposed: <1, or in Adopt the form your ADRs use>. Who decides on an ADR, and who is asked first?" A catalogue or team template: ask for its parts (or the file) in the same answer.
7. Only when step 0 found a tracker prefix: "Trackers, so ADRs and risk items can link work items by short reference: 1 `#` → `https://github.com/<owner>/<repo>/issues/{id}` (your issues on GitHub), 2 `SHOP-` → `<Jira base URL>/browse/SHOP-{id}` (`SHOP-41` in 12 commit messages)? Add which? (numbers, none)". Each prefix with its URL pattern and its evidence; ask for a missing base URL in the same question. A subsystem inherits the system's map: offer only prefixes the system does not have, and say which it inherits. Nothing is written without a yes; the plugin never creates tickets.
8. Only when item 9 of step 1 is `styled`, the entry stylesheet: "Add the entry stylesheet (`arc42-entries.css`<, and `arc42-entries.js` for Markdown>) where the style file sits, and install it into <generator>'s <hook> in `<build file>`? (y/n)" When the build file belongs to another team, say so and offer the stylesheet with a hand-off instead of an edit (`presentation.md` section 5). A Subsystem documentation under Antora gets no offer: the system's stylesheet serves it.
9. Only when `references/ci-check.md` section 1 holds: the CI check job, with that file's offline and rollout notes.
10. Only when this run writes a new style file in a System or Single-repo documentation (in AsciiDoc always, in Markdown with offer 2; ask it in the same round): "How should the diagrams look? 1 the default style (proposed), 2 your brand colours (one accent, and one neutral for lines if you have one, as hex values), 3 your own complete style file". `references/diagram-look.md` says how each answer is written.

A Subsystem documentation gets no guide offers: its 1.4 links to the system's 1.4 (step 4).

**Done when** every offer has an answer, and the Writing guide answer names one style or none.

### 3. Draft the Setup record and the scaffold

Follow `references/scaffold.md` exactly, with the Site reference for the page names and heading levels (section 1), the record's Site fields (section 2) and the navigation (section 3).

- `arc42.yml`, with the Site's fields and files (offer 3 included), `adr_template` from item 8 (left out in a subsystem that inherits), `adr_pages` when item 8 chose an ADR folder, and `trackers:` with only the prefixes accepted in offer 7 (`scaffold.md` section 2).
- One page per chapter in the page form, with the help text of each key copied from `references/arc42/en/help.md` (1.4: `references/companion/help-1.4.md`).
- The fill-in forms for chapters 3 to 9, 11 and 12 inside comments (`scaffold.md` section 5); chapter 9's with the body of the effective ADR template, or with a custom file a copy of that file's form (fields and body skeleton).
- Custom ADR template only: the custom ADR template file of `adr-templates.md` section 5, from the starting point of offer 6, with its three parts (fields, body skeleton, guidance), at the path the record names; and its link in 1.4. The link is 1.4 content: remove 1.4's marker and help and chapter 1's own marker, as for a guide (step 4).
- Subsystem: the up-link stubs and the chapter 5 up-link (`scaffold.md` section 6).
- The navigation (Site reference section 3).
- With the System documentation shell accepted: the shell's record, pages and navigation (`scaffold.md` section 8). Its chapter 5 entry comes from Attach (step 7); steps 4 to 6 draft nothing for it but the Site files and the stylesheet that section names.

Write every heading and field name through its Label key, resolved as `skill-behaviour.md` says.

**Done when** all 18 chapter-map keys point at a drafted page and an anchor that exists on it, every page holds its anchor, its heading, and either its marker with help text or written content, and a custom ADR template file holds all five strict fields under the unit's Labels.

### 4. Conventions

Both guides live in 1.4, so offer them (Start step 2, offers 1 and 2; A3; R1 item 4) only when 1.4 is mapped or scaffolded in this run. While the record holds `"1.4": absent`, or Adopt records it so, offer neither and write nothing into 1.4 (`skill-behaviour.md`, Nothing into an `absent` chapter); the user who wants them first scaffolds 1.4 in Revise (R1 item 6).

- **System or Single-repo documentation:** write the Writing guide in the chosen style and the Diagram guide, each when accepted, from `references/companion/default-conventions.md` into 1.4; write only the chosen style. With the Diagram guide in a Markdown unit, also write the style file where the Site puts it (Site reference section 4), and what the Site's files add to the guide (section 6: the bridge line, with the bridge on). The style file, its classes and the legend follow `references/companion/d2-practice.md` (section 4, classes; section 2, the legend link): you own them, so a class another skill hands you is added to the style file together with its legend row, in one change, in the System documentation (subsystem copies stay exact). Then remove 1.4's marker and help and chapter 1's own marker. With both declined, 1.4 keeps marker and help.
- **Style file, AsciiDoc** (an AsciiDoc diagram takes its style only through `include::`): every AsciiDoc System or Single-repo documentation gets `diagram-style.d2` with the default style where the Site puts it (Site reference section 4), whether or not the user takes the Diagram guide, and also while 1.4 is `absent` (then in the unit folder). Under Antora the record holds `diagram_style: diagram-style.d2`. Adopt and Revise add it as the Site's style-file item says (Site reference section 9).
- **Look:** write a new style file in the look of offer 10, with its contrast warning (`references/diagram-look.md` sections 2 to 4). A style file that exists stays byte-identical, in every mode, until the user picks another look in R1 item 12.
- **Adopted diagram sources** (D2 files rendered through `d2::` macros, Structurizr, PlantUML, Mermaid): the Diagram guide opens with the sentence of `references/adopt.md` section 6.
- **Subsystem documentation:** 1.4 holds the link to the system's 1.4 (no marker in 1.4 or in chapter 1's own part). The system's style file reaches it as the Site shares it (Site reference section 4): a plain AsciiDoc subsystem gets the copy, or, with its System documentation out of reach, the hand-off line for it; an Antora subsystem includes the partial its system records and its record holds no `diagram_style`.

**Done when** every accepted guide is drafted in the one chosen style, the legend has exactly one row per class of the style file, every colour the user brought has its ratio from `contrast`, every AsciiDoc System or Single-repo documentation has its style file (under Antora recorded as `diagram_style`), and a subsystem has the system's style as its Site shares it (or its absence is in the hand-off).

### 5. Renderer

When the renderer's D2 is older than the target in `d2-target.md`, name the remedy: "Your D2 is <version>; arc42-companion writes D2 <target>. Install D2 <target>", or the Site's remedy (Site reference section 5). Write D2 of the target version regardless. When the renderer reports no D2 version, read the Site's second sources (section 5). With none of them, say once that no version was compared.

**Done when** the version was compared and the remedy named when older, or the user was told no renderer version was found.

### 6. Site files

Draft the files Site reference section 6 names for the answers given, changing an existing file only as that section allows. What the Site adds in the System documentation is part of Attach (section 8).

With offer 8 accepted, draft the entry stylesheet files and the generator's hook entries as `references/presentation.md` sections 3 to 6 say: a subsystem with its own site gets an exact copy of the system's files; a build file another team owns gets no edit, only the hand-off. With `plain`, draft no stylesheet.

With offer 9 accepted, draft the CI check job as `references/ci-check.md` sections 2 to 4 say.

**Done when** every file Site reference section 6 names for the answers given is drafted, and none for a declined offer; with `styled`, the stylesheet sits where the style file sits and every hook entry is drafted in a build file the team owns, or listed for the hand-off.

### 7. Attach (subsystem)

Run the section Attach below. A System documentation shell drafted in step 3 counts as writable locally.

### 8. Agent pointer

With offer 4 accepted, draft the line of `scaffold.md` section 7 into `AGENTS.md`, or into `CLAUDE.md` when only that exists, or into a new `AGENTS.md` when neither exists.

**Done when** the line is drafted on yes, and nothing on no.

### 9. Write review, verify

1. Take every drafted file, new pages and `arc42.yml` included, through one Write review (`skill-behaviour.md`, Write review): write them unstaged, run `changes <file>… --open` on all of them, and send the write message with its output. A new unit is new files, so a "no" deletes them all. With the CI check job accepted, review everything else first, run step 2, then write the job and take it through a Write review of its own, as `references/ci-check.md` section 2 (Rollout) says.
2. Run `check --offline --unit <unit>` from the repository root (no `--owner`: every finding of the new unit is yours to read here), and read its text report as printed.
3. For this unit, the report shall hold no error and no warning, and one CR-SET-07 info listing every chapter still Not yet written. A subsystem may also show CR-LNK-08, and CR-LNK-03 while its level-1 entry is printed rather than written; a unit whose build file another team owns may show CR-STY-31 until the entries are added; a plain AsciiDoc subsystem whose System documentation is out of reach may show CR-STY-33 until its style copy is made. With a System documentation shell, the same holds for the shell: one CR-SET-07 listing every chapter but 5, and no CR-LNK finding for the subsystem. Fix every other finding in the files you wrote, then run the check again.
4. When the run command cannot run at all, follow its fallback: say the setup was not validated and give the install line.

**Done when** the Setup record validates and every chapter-map target exists (no CR-SET-02 or CR-SET-03), a custom ADR template passes CR-SET-10, with `styled` and a build file the team owns CR-STY-31 reports nothing, a subsystem's stylesheet copy passes CR-STY-32, with `plain` no stylesheet was written, an AsciiDoc unit shows no CR-STY-16 and no CR-STY-33 (but for the out-of-reach subsystem of item 3), a System documentation shell has `mode: system` and every chapter Not yet written but its chapter 5 entry, the user answered every offer, the write went through its Write review, and the hand-off list is printed.

## Adopt

For an arc42 document without `arc42.yml`. Read `references/adopt.md` first; it says what to detect and the only changes allowed in existing pages.

### A1. Orient and detect, without questions

Run Start step 0, then detect for every unit found: mode, format, site, language, folder, system pointer and building-block key (subsystem), ADR template, chapter map, unmapped pages, missing chapters, chapters holding only template help, chapters and sections whose only content is placeholder words, existing conventions, what the Site detects besides, renderer version (`adopt.md` sections 1–6; Site reference section 9).

**Done when** every chapter-map key of every unit is mapped or listed as missing, and every value has its source file.

### A2. One combined proposal

One numbered round, every detected value with its source as a link, then "**Yes**, or correct a number.", split into parts of at most 7 items as Start step 1 says. It holds: the units with folder and component, and each unit's mode as an item of its own that names the alternatives (System, Single-repo, Subsystem documentation), as Start step 1 item 1 does: "1. **Single-repo documentation** (one unit found; say System documentation if subsystems in other repositories will attach to it)"; format, site, language; per subsystem the system pointer and key; the ADR template item of Start step 1, proposing the form the existing ADRs use (`adopt.md` section 2) so chapter 9 keeps its form, and asking only when they mix forms; in the same item the ADR layout: the ADR folder when one is found, named with the pages that told (`adopt.md` section 2), else all ADRs on the chapter 9 page; the chapter map in short (which page holds which chapter, which pages stay unmapped; an ADR folder's index page as chapter 9, `adopt.md` section 3); the fixed anchors to be added; missing required chapters proposed for scaffolding, saying that declining leaves the CR-SET-04 error; a missing 1.1 as a fixed item, not a choice: its heading added on chapter 1's page, Not yet written, never `absent` (`adopt.md` section 5, A missing 1.1); the other missing chapters and sections as one group; chapters with only template help, offered the marker; each chapter or section whose only content is placeholder words, offered the marker in place of them, naming the words found (`adopt.md` section 4, item 2: "Chapter 11 holds only `TBD`: replace it with the Not-yet-written marker? (y/n)"); per subsystem whose chapter 5 lacks its up-link, the one line to add under chapter 5's heading (Attach step 4); for 1.4, when it is mapped or the group above scaffolds it, link to or move the existing conventions; the presentation item of Start step 1 (item 9); and the style-file item of the Site (Site reference section 9: under Antora, one style-partial item for every System or Single-repo documentation; on a plain Site, writing a missing `diagram-style.d2` of an AsciiDoc unit, as a fixed item). Example:

> I found three arc42 units through `antora-playbook.yml`: `docs/system` (component `system`), `docs/station` (component `station`) and `mechanics` in cocktail-maker-3d (adopted only with a local checkout). 1. Modes: `docs/system` **System documentation** (the others link up to it), `docs/station` and `mechanics` **Subsystem documentation** (say Single-repo documentation for a unit that stands alone). 2. All AsciiDoc, Antora, English. 3. Chapter map: `quality-goals.adoc` is 1.2; `hardware`, `safety` stay unmapped. 4. I add the fixed anchor above each chapter heading; nothing else in your pages changes. 5. ADR template: same as your existing ADRs (`nygard`: Context, Decision, Consequences); the subsystems inherit it. 6. The Station has no chapters 10 and 12: scaffold both, or record them `absent`? 7. 1.4: link to your `diagram-conventions.adoc` and `naming-conventions.adoc` (proposed), or move them into 1.4? 8. The Station's chapter 5 has no up-link: add "Level-1 entry in the System documentation: xref:system::building-block-view.adoc#bb-station[Station]." on the line after its heading? 9. Style partial of `docs/system`: its diagrams include `d2-style.d2` and `shared-nodes.d2`; `d2-style.d2` (it holds the classes, proposed; recorded as `diagram_style`), or add `diagram-style.d2` (the default style)? The subsystems include the partial the system records. **Yes**, or correct a number.

> One Antora unit: 1. **Single-repo documentation** (one unit found; say System documentation if subsystems in other repositories will attach to it). …

Apply corrections. Nothing is written in this step.

**Done when** the user confirmed the whole proposal and answered each choice in it.

### A3. Offers

Start step 2, for what Adopt has not yet asked: the Writing guide and Diagram guide only when 1.4 is mapped or scaffolded in this run (never while it goes `absent`, step 4), holds no conventions, and the user chose neither link nor move; the Site's offers; the agent pointer; the missing Labels for every heading and visible line Adopt writes (on new pages, a 1.1 heading it adds, and the "Not yet written." line that replaces a placeholder-only body); the custom ADR template's starting point (offer 6) when the user chose custom; the trackers (offer 7); the entry stylesheet (offer 8) with `styled`; the CI check job (offer 9); the look of a style file this run adds (offer 10; an existing one keeps its look).

**Done when** every offer has an answer.

### A4. Draft

- `arc42.yml` per unit (`scaffold.md` section 2, Site reference section 2): the confirmed chapter map, `absent` for each declined chapter or section (never 1.1: it maps to chapter 1's page and `section-requirements-overview`), `labels:` from the answers, `adr_template` as confirmed (left out in a subsystem that inherits), `adr_pages` naming the confirmed ADR folder, `diagram_style` from the style-partial item in an Antora System or Single-repo documentation (never in a subsystem), `trackers:` with the prefixes accepted in A3.
- A custom ADR template: Start step 3's file. Its 1.4 link goes into a 1.4 this run writes (a new 1.4 page, links, moved text or default guides); an existing 1.4 this run leaves alone stays byte-identical (`adopt.md` section 4), and the link line goes into the hand-off for the user.
- The fixed anchors and accepted markers in existing pages (a placeholder-only body replaced by the marker and its visible line), the 1.1 section on chapter 1's page when it had no 1.1 heading, and the accepted new pages with their navigation lines (`adopt.md` sections 4 and 5).
- 1.4: the links, the moved text, or the accepted default guides (Start step 4) on a new 1.4 page or in a 1.4 that is Not yet written.
- The style file the style-file item writes, copies or moves, with the include rewrites it names (Site reference section 9).
- Start steps 5 (renderer), 6 (Site files), 7 (Attach) and 8 (agent pointer).

**Done when** every existing page differs from its original only by the changes `adopt.md` section 4 allows, every chapter-map target exists in the drafts, and no record holds `"1.1": absent`.

### A5. Write review, verify

Start step 9, with one difference: an adopted unit may show content findings (CR-QG-…, CR-STK-…, CR-SET-06 and others). Those belong to other skills and stay; list them in the hand-off, each chapter or section CR-SET-06 reports as its owner's Sharpen item (`adopt.md` section 8). Fix only findings in files you wrote, and CR-SET-02, CR-SET-03, CR-SET-04 (unless the user declined the chapter), CR-SET-10, CR-LNK-02, CR-STY-16, CR-STY-33 (but for the out-of-reach subsystem of step 9).

**Done when** every adopted unit has a valid record, every chapter-map target exists, the write went through its Write review, and the hand-off list is printed with one Sharpen item per chapter or section CR-SET-06 reports, in chain order.

## Revise

For a unit with `arc42.yml`. Never re-detect the record (a stale entry is handled as `skill-behaviour.md` says).

### R1. Show the record, offer the changes

Show the current record in short (mode, format, site, language, bridge, ADR template with "inherited" when a subsystem has none of its own, ADR layout, `absent` chapters, system pointer). Then one numbered round offering only the changes that apply, each with your recommendation and answered on its own:

1. Site: move the unit to the other Site, as that Site's reference section 10 says (plain → Antora only for AsciiDoc units).
2. The Site's offers, on or off (Site reference section 6): on a plain Site the Diagram bridge.
3. ADR template: the options of Start step 1 item 8 (a subsystem also: back to inherit). Recommend keeping the current one; existing ADRs stay as written either way. Custom asks offer 6 of Start step 2 in the same round. In the same item, the ADR layout: set `adr_pages` (an ADR folder) or remove it, offered only while chapter 9 holds no ADR. With ADRs present, say in one line that moving them between the layouts changes every ADR URL and is out of scope, and change nothing.
4. Default guides: the Writing guide (offer 1 of Start step 2, standard or controlled) and the Diagram guide, each only when 1.4 holds no guide of that kind, and only while 1.4 is not `absent` or item 6 scaffolds it in this round (step 4).
5. Attach: this subsystem to its System documentation, or from a System documentation a subsystem the user names (its folder or repository and key). When the subsystem's chapter 5 lacks its up-link, the item also proposes that one line (Attach step 4).
6. Scaffold `absent` chapters and sections: list them; the user picks. A hand-off item from another skill names one in the form "`arc42-setup`: Revise, scaffold chapter N" or, for a section, "…, scaffold 1.4" or "…, scaffold 10.2" (its key), possibly followed by what that skill would have written ("…, scaffold 1.4 with the Diagram guide", "…, scaffold chapter 4, Approach candidate: …"): propose exactly that chapter or section, and with "with the Diagram guide" the Diagram guide of item 4 in the same answer. What that skill would have written stays its own to write after the scaffold: hand it back (Hand-off list).
7. The style file, whenever CR-STY-16 or CR-STY-33 reports the unit: the style-file item of Site reference section 9, its candidates and its move into `modules/ROOT/partials/` as in Adopt. A Subsystem documentation's record that holds `diagram_style` gets it removed (CR-STY-34). A plain Subsystem documentation whose copy CR-STY-03 reports gets the copy refreshed (Site reference section 4).
8. Trackers: offer 7 of Start step 2 for prefixes the record (or, in a subsystem, the system's) does not have, read as step 0 says, plus removing or changing an entry the user names.
9. Presentation: switch `site.presentation` (absent reads as `plain`), framed by where the documentation is read, as Start step 1 item 9 does; to `styled` with offer 8 of Start step 2 in the same answer. Say that no page changes either way.
10. Move unit: this unit, or another unit the user names (a System documentation shell included), to another folder or repository (`references/move-unit.md` section 1). Offer it only when the user asks for it or names a new place; recommend nothing.
11. CI check job: offer 9 of Start step 2 when the CI file runs no `arc42-companion check` yet; otherwise the version bump or the change to blocking of `references/ci-check.md` section 5, when it applies.
12. Look of the diagrams, in every System or Single-repo documentation that has a style file. Compare the file with `references/companion/diagram-style.d2`. When they differ: "Your diagram style differs from the current default. 1 Keep it (proposed), 2 take the new default, 3 your brand colours (one accent, and one neutral for lines if you have one, as hex values), 4 your own complete style file?" When they are equal, leave out 2. When item 4 or 7 of this round adds a style file, ask offer 10 in the same answer instead.

**Done when** every offered change has an answer.

### R2. Draft only what was accepted

- **Record:** change only the lines of the fields an accepted change touches. Every other field, comment and line stays byte-identical.
- **Site move:** the new Site's reference section 10, all of it, for a Subsystem documentation too.
- **The Site's offers:** Site reference section 6 (a plain Site: bridge on or off).
- **ADR template:** only the `adr_template` line changes (added, changed, or removed when a subsystem goes back to inherit); chapter 9 and its ADRs stay as written. Custom: write the file (Start step 3) and add the link as the last line of 1.4, removing 1.4's marker when it has one. When the old value was a custom file, it stays: the user owns it; its 1.4 link changes to the new template's or is removed. **ADR layout:** only the `adr_pages` line is added or removed, and a new ADR folder is created as `scaffold.md` section 2 says; a folder that was named stays as it is.
- **Style file** (R1 item 7): Site reference section 9; under Antora only the `diagram_style` line of the record changes.
- **Look** (R1 item 12): on "keep", nothing. Otherwise only the style file and, for each further class it gains, the legend row, as `references/diagram-look.md` says; the pages that carry the old style go into the hand-off (its section 5).
- **Trackers:** only the accepted `trackers:` entries are added, changed or removed (`scaffold.md` section 2); the key goes when its last entry goes.
- **CI check job** (R1 item 11): the job of `references/ci-check.md` sections 2 to 4, or only the line section 5 changes.
- **Presentation** (R1 item 9): the `site.presentation` line, and the stylesheet files and hook entries as `references/presentation.md` section 7 says. No Entry and no other page changes.
- **Move unit** (R1 item 10): `references/move-unit.md` sections 2 to 4. The moved files change only in the links it updates; the record of a unit that stays changes only in its pointer lines.
- **Guides:** Start step 4; the Writing guide goes before an existing Diagram guide, which stays as it is. **Attach:** the section Attach. **Scaffolded chapters and sections:** the page form, a navigation line each, and their chapter-map entries; a section gets a page of its own as `adopt.md` section 5 says, except 1.1, which goes on chapter 1's page as a missing 1.1 does there.

**Done when** each accepted change is drafted and nothing else differs.

### R3. Write review, verify

Start step 9, with Adopt's difference (A5) for content findings. After *move unit*, verify as `move-unit.md` section 5 says, in every repository that holds a changed unit.

**Done when** the record validates, every field the user did not ask to change is unchanged, and the hand-off list is printed.

## Attach

Links a Subsystem documentation to its System documentation. Run it in every mode for a subsystem, and in Revise on yes.

1. **Reach the System documentation** for writing, in the order of `skill-behaviour.md`; when it counts as writable locally is the Site's (Site reference section 7). A read-only fetch does not count. When it sits in another repository and no `system_checkout` names a checkout of it yet, ask once for one, on either Site; a checkout the user names is written as `system_checkout` with its `.gitignore` entry (Site reference section 2).
2. **Writable locally:** read the system's record and its chapter 5 page through its chapter map, then draft:
   - The level-1 entry (`scaffold.md` section 5, at the Site's heading level) with anchor `bb-<key>`, at the end of chapter 5, linking to the subsystem's chapter 1 in the Site's link form (Site reference section 7). When chapter 5 already has a heading for this block, add the `bb-<key>` anchor and the `label:building-block.subsystem-documentation` field there instead; when it already has both, add nothing.
   - When the system's chapter 5 is Not yet written, remove its marker and its visible line (its help comment stays).
   - What the Site adds in the System documentation (Site reference section 8).
   - When the system's chapter 5 is `absent`, draft nothing there and print as below.
3. **Not writable locally:** print the level-1 entry, in the System documentation's format, and what the Site adds there (section 8), for the user to add to the System documentation.
4. **The subsystem's up-link:** the subsystem's chapter 5 opens with the up-link to `bb-<key>` (`scaffold.md` section 6). Start writes it with the scaffold. In Adopt, and in Revise when attaching, an existing chapter 5 without it gets it on the user's yes: the combined proposal (A2, or the Attach item of R1) offers the one line under chapter 5's heading, and the draft writes it there (`adopt.md` section 4, item 4). On no, nothing is written and the line goes to the hand-off.

Changes in another repository's checkout go through the same Write review, run in that checkout, and are left staged and uncommitted; tell the user to commit them there. The skill opens no pull requests.

**Done when** the level-1 entry and the Site's additions are drafted in the System documentation, or printed for the user with the reason, and the subsystem's chapter 5 up-link exists, or the user declined it and it is in the hand-off. Until a printed entry is added, `arc42-check` reports CR-LNK-03 for the subsystem.

## Hand-off list

In the form and order of `references/companion/hand-off.md`, with the items of this skill that apply:

An item that arises in one mode or Revise item ends with it (", in Adopt"); the printed line leaves that out.

- `arc42-setup` in another repository: Adopt each unit found there, in Adopt.
- `arc42-purpose`: write 1.1 Requirements Overview, at the end of every mode, only while 1.1 is Not yet written: always after Start, after Adopt when it added the missing 1.1 heading or 1.1 is Not yet written, and in Revise when 1.1 is Not yet written or item 6 scaffolds it. A written 1.1 gets no such item (when it is not in plugin form, CR-SET-06 hands it to `arc42-purpose` as a Sharpen item), nor does `"1.1": absent` that item 6 does not scaffold. With a System documentation shell, name the subsystem: "`arc42-purpose`: write Payment's Why in `docs/payment/`"; the shell's 1.1 waits until someone works on the system.
- The skill that handed a "Revise, scaffold …" item this run scaffolded, under its own name: "write chapter N, scaffolded on its hand-off" (for a section, its key: "write 1.4, scaffolded on its hand-off"), with what it would have written there (the decisions, the Approach candidates, the scenarios, the Notation lines), in Revise.
- The owning skill of each chapter or section CR-SET-06 reports on the adopted unit in the A5 check's report (never from your own judgement), one item each: "Sharpen <key>, not in plugin form yet." (`1.2`, or "chapter N" for a chapter: "`arc42-quality-goals`: Sharpen 1.2, not in plugin form yet."), in chain order (`adopt.md` section 8), in Adopt.
- `user (chapter 1)`: the ADR template link line for an existing 1.4 this run did not write, in Adopt.
- `user (chapter 5)`: the printed level-1 entry for the System documentation, and the up-link for this subsystem's chapter 5 when the user declined it, in Attach.
- `user`: each pointer and link out of reach, with its file, its old target and its new one; across repositories, that the new repository must be pushed before links to it resolve (`move-unit.md` section 4), in Move unit.
- `user`: the Site's printed additions for the System documentation (section 8); changes left uncommitted in another repository; the style copy, when it could not be made, in Attach.
- `user`: conventions pages to delete after a move, in Adopt.
- The lines of `references/ci-check.md` section 6 that apply, in Offers.
- `arc42-setup`: Revise, copy the system's `diagram-style.d2` once `system_checkout` names a local checkout, for a plain AsciiDoc subsystem whose System documentation is out of reach.
- `arc42-setup` in <subsystem>: Revise, rewrite the style include to `system:ROOT:partial$<name>`, for each subsystem out of reach when a style partial moved into ROOT.
- After a style file was recorded or written in a unit that already has D2 diagrams, for each page with a CR-STY-01 or CR-STY-09 finding on them, its owner: "`<owner>`: run `d2` on `<page>`, which writes the style include or block" (10.1: "`arc42-quality-scenarios`: run `tree --write`"). `d2` adds the include only to an inline AsciiDoc block that uses a class of the style file it does not define itself and includes no `.d2` partial; what it cannot repair (a block that includes another partial, CR-STY-09; a class the style file lacks, CR-STY-01) is a Sharpen item for the same owner: "Sharpen chapter N: <the finding>".
- The pages and subsystem copies that carry the old style after another look was picked, as `references/diagram-look.md` section 5 words them, in Revise.
- `user`: for a build file another team owns, its owner and the hook entries to add, saying the site shows Entries plain until they are (`presentation.md` section 5); the stylesheet copy for a subsystem, when the system's files could not be read; after styled → plain, the stylesheet files the user may delete, in Presentation.
