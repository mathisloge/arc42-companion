<a id="adr-0032"></a>
# ADR-0032 The documentation is published as a versioned site, built by Zensical and mike

| | |
|---|---|
| Status | accepted |
| Date | 2026-12-22 |

## Context and problem

The user documentation and the architecture documentation are Markdown files in this repository.
GitHub shows them for one branch or tag at a time, without styled Entries ([ADR-0025](0025-presentation-is-a-site-setting-the-source-never-changes.md#adr-0025)) and with every D2 diagram as source ([CON-05](../architecture/02-architecture-constraints.md#con-05)).
The files on `develop` describe the next release, not the newest final one ([ADR-0014](0014-commitizen-releases-from-develop-and-main-in-lockstep.md#adr-0014)).

## Decision drivers

- A reader can open the documentation of each published minor version and of `develop`, and switch between them.
- The sources stay unchanged and keep rendering on GitHub.
- The repository holds no copies of the sources of older versions.
- A broken link or a D2 diagram that does not compile fails the build.

## Considered options

- Zensical with its fork of mike
- Material for MkDocs with mike
- Starlight
- VitePress
- Docusaurus
- Antora

## Decision outcome

Chosen option: Zensical with its fork of mike, because it builds the site from the Markdown as it is, and mike keeps each version as built HTML instead of a copy of its sources.
Zensical reads `mkdocs.yml`, so Material for MkDocs can take over with the same configuration.

- **Content.** The site holds the user documentation, which is its landing page, and the architecture documentation with its ADRs. A link to any other file of the repository leads to GitHub.
- **Versions.** `dev` follows `develop`. Each final release publishes its minor version, such as `0.2`, and a patch release replaces it. The root address opens the newest final release, and `dev` until there is one. No version is called `latest`, because npm uses that name for the newest final release.
- **Storage.** The built versions are HTML on the branch `gh-pages`, and GitHub Pages serves them at <https://mathisloge.github.io/arc42-companion/>.
- **Sources.** A staging script copies the pages into a git-ignored folder and adapts the copies: it points links that leave the site to GitHub, and it writes headings and lists in the form the site generator reads.
- **Pins.** A lockfile holds the exact version and hash of Zensical, of the fork, which is a wheel on GitHub Releases and not on PyPI, and of everything they depend on. uv installs nothing else. D2 is pinned by its version alone.

## Consequences

- Good, because the diagrams show as pictures without the Diagram bridge.
- Good, because a published minor version stays online unchanged when a newer one is released.
- Good, because the architecture documentation on the site is a real example of what the plugin writes.
- Bad, because the [fork of mike](https://github.com/squidfunk/mike) is temporary. It receives bug fixes but no new features, and it is maintained only until Zensical supports versions itself.
- Bad, because Zensical does not report a link that leaves its pages folder and has no target. The staging script checks these links.
- Bad, because Zensical reads some Markdown differently than GitHub and does not report it. The build compares each page with GitHub's reading of its source and fails on a difference.
- A failed site build does not undo or block the release or the npm publish.

## Pros and cons of the options

- **Material for MkDocs with mike:** good, because it builds the site from the same `mkdocs.yml`, which makes it the fallback. Its support ends on 2027-05-05.
- **Starlight:** good, because an [integration](https://github.com/HiDeoo/astro-d2) turns D2 blocks into diagrams. Versions need the plugin [starlight-versions](https://github.com/HiDeoo/starlight-versions), which calls itself early in development and announces frequent changes.
- **VitePress:** good, because a [plugin](https://github.com/BadgerHobbs/vitepress-plugin-d2) renders D2 blocks. Versions need a community plugin, and [the one we looked at](https://github.com/viteplus/versions) keeps a copy of the sources of every old version in `docs/archive`.
- **Docusaurus:** it versions the documentation itself, without a plugin. It [copies the sources](https://docusaurus.io/docs/versioning) of every version into `versioned_docs/` in the repository.
- **Antora:** its pages are AsciiDoc, and ours are Markdown that stays unchanged.
