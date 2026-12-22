# Contributing

Thanks for helping. arc42-companion is pre-1.0: skills, Check rules and the Setup record can still change between minor versions.

## Report a problem or propose a change

Open an issue. For a skill that went wrong, say which skill, what you asked, what it wrote and what you expected. The documentation format (AsciiDoc, Markdown or Antora) and a short excerpt help most. Leave out anything private from your own architecture documentation.

A change to what the plugin does starts in the spec (`docs/spec/`), and a spec change is its own pull request. Open an issue first, so the change can be settled before anyone builds it.

## Build a change

Branch from `develop` and open the pull request against `develop`. Pull requests are squash-merged, and their title must be a [Conventional Commit](https://www.conventionalcommits.org/) (`fix(check): …`, `feat(arc42-views): …`), because the release is cut from it.

Setup, the checks to run before you commit and where things live are in [AGENTS.md](AGENTS.md). It is written for coding agents and for people alike. The architecture is in [docs/architecture/](docs/architecture/README.md): the code's modules in [chapter 5](docs/architecture/05-building-block-view.md), the rules that span them in [chapter 8](docs/architecture/08-concepts.md), and what to build is in [docs/spec/README.md](docs/spec/README.md).

You need Node 24 or later, pnpm (the version is pinned in `package.json`) and [uv](https://docs.astral.sh/uv/) for the pre-commit hooks and commitizen.

```sh
pnpm install --frozen-lockfile
pnpm build
node build/cli/bin.js --version
```

Shared reference material is written once under `shared/` and copied into every skill's `references/` folder by `node scripts/build-shared-reference.mjs`. Edit the source, run the build step and commit the copies; the checks fail when a copy differs from its source.

The Q42 characteristic list is generated, not written: `node scripts/build-q42-characteristics.mjs` rebuilds `data/q42/characteristics.yml` from the upstream commit that `shared/arc42-cc-by-sa/ATTRIBUTION.md` pins.

Releases are cut by commitizen from the Conventional Commit titles (see `docs/spec/packaging-and-releases.md`).

## Try a dev build

Dev builds come from the `develop` branch:

```text
/plugin marketplace add mathisloge/arc42-companion#develop
```

To try your working tree instead, start Claude Code with `--plugin-dir <working tree>` (see [evals/README.md](evals/README.md)).

## Licences

Your contribution is licensed like the files it changes: MIT, except for `shared/arc42-cc-by-sa/` and `data/q42/`, which are CC BY-SA 4.0 (see the README's *Credits & licences*).
