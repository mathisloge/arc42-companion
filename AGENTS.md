## Development

- Branch new work from a freshly fetched `origin/develop`, never from a local branch: PRs are squash-merged, so local branches keep commits that `develop` already holds in another form.
- Before committing: `pnpm install --frozen-lockfile`, then `pnpm typecheck`, `pnpm lint`, `pnpm format`, `pnpm test`, `pnpm knip`, `pnpm publint`, `node scripts/check-rule-coverage.mjs`, `node scripts/check-format-locality.mjs`, `node scripts/check-skill-text.mjs`, `node build/cli/bin.js check --offline --unit docs/architecture` (this repository's own arc42 documentation, no error; CR-QG-12 info is expected), `node scripts/docs-site.mjs build` (the documentation site in strict mode; needs `uv`) and `node scripts/test-mod.mjs` (the review-pane mod's tests through `claude plugin test`, offline; `.oxlintrc.json` turns off the type-aware rules for `hooks/register.tsx` and `hooks/*.test.ts` because their `claude-code` types exist only in the mod runtime; `hooks/draw-view.ts` and `hooks/choose-cli.ts` are engine-free and typechecked with the package), then `uvx pre-commit@4.7.0 run --all-files` (hooks are installed per clone and also run in CI). pnpm is pinned in `package.json`. `pnpm test` builds first; its release-bump test runs commitizen through `uvx`, so it needs `uv` and, the first time, the network.
- How the code is shaped: `docs/architecture/05-building-block-view.md` (the modules, what each hides and how to extend it) and `docs/architecture/08-concepts.md` (import rules, testing through `run`). How a module works inside is in the comments of its files, its contract in the header of its `index.ts`.
- Chapter 5 changes only when a module's responsibility, interfaces, code path, what it hides, the cut between modules or the steps of an "Adding a …" change, or when a file it links moves. Chapter 8 changes only when a rule that several building blocks follow, its Why, its Limits or its blocks change, or when a file it links moves. Every other detail goes into the comment of the file it concerns, never into these chapters.
- The architecture documentation is one arc42 unit, `docs/architecture/`; read its Setup record `docs/architecture/arc42.yml` first, and write its chapters with the arc42-companion skills.
- Documentation site (`mkdocs.yml`, `docs-site/`): `node scripts/docs-site.mjs build` builds it, `node scripts/docs-site.mjs serve` shows it on http://localhost:8000. The script's header says how the staged pages differ from their sources. `release.yml` publishes it with `publish`, which pushes to `gh-pages` of `origin`: try that only in a clone with a remote of its own.
- What to build: `docs/spec/README.md` (read-only for implementers; a spec change is its own PR).
- Adding a Check rule: one module `ts/rules/catalogue/<rule-id>.ts` (`defineRule`), its line in `ts/rules/all.ts` (`pnpm knip` reports a missing one), plus `good*` and `bad*` cases under `tests/rules/<rule-id>/`, which the vitest harness picks up.
- Adding a package the CLI uses: under `devDependencies`, and `scripts/bundle-cli.mjs` bundles it; under `dependencies` only when it brings a native binary, wasm or a worker, or ships no licence text.
- Setup record schema: after a change to the zod schema, `pnpm build && node scripts/setup-record-schema.mjs --write`.
- Entry kinds: after a change to `ts/entries`, `pnpm build && node scripts/entry-kinds-script.mjs --write` regenerates the kinds block of `shared/companion/arc42-entries.js`; then rebuild the shared reference.
- Shared reference: after a change under `shared/`, `node scripts/build-shared-reference.mjs` copies it into every skill; commit the copies. The CI and release scripts are `scripts/*.mjs`, each tested through its command line in `tests/scripts/`.
- Trying the review pane from a checkout: add the clone as a marketplace once (`claude plugin marketplace add <clone>`); then, after each change, `pnpm build`, `claude plugin uninstall arc42-companion@arc42-companion`, `claude plugin install arc42-companion@arc42-companion` and `/reload-plugins`. `claude plugin update` and `/reload-plugins` alone keep the installed copy while the version in `.claude-plugin/plugin.json` is unchanged.
- Eval Fixtures and Personas: `evals/README.md`.
- Building a ticket as an agent: `docs/agents/implementer-brief.md`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues on mathisloge/arc42-companion, using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
