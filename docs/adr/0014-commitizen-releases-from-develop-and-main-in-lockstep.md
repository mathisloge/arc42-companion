<a id="adr-0014"></a>
# ADR-0014 Releases are cut by commitizen: `develop` publishes dev releases, `main` final ones, in lockstep

| | |
|---|---|
| Status | accepted |

The plugin, its marketplace, its Python package and its repository share one name, `arc42-companion`, and one version (ADR 0012). Releases are cut by commitizen from conventional commits, SemVer 2 scheme. A push to `develop` makes a dev release (`X.Y.Z-dev.<CI run number>`); a push to `main` makes the final release with `CHANGELOG.md` and a `vX.Y.Z` tag. CI then merges `main` back into `develop`. In both cases CI **commits the new version into the files** (`pyproject.toml`, `plugin.json`, the run-command pin in the shared reference), because Claude Code only updates an installed plugin when the version in `plugin.json` changes. That is why the version commits on `develop` and the automatic merge back are there.

## Considered Options

- **Tag-only releases, version derived at build time and never committed**: rejected because a plugin installed from git sees no version change and never updates, and the pin in the shared reference would not match a published package.
- **Version only in `marketplace.json`, or in both places**: rejected because `plugin.json` wins and `claude plugin validate` warns when both are set.
- **Independent plugin and package versions**: rejected in ADR 0012.
- **Rebase-merge every commit into `develop`**: rejected because every commit would have to be a valid conventional commit. PRs into `develop` are squash-merged with a checked conventional title, and the squash message comes from the PR title and description, so a `BREAKING CHANGE:` footer is deliberate.

## Consequences

- `develop` → `main` is merged with a merge commit, never squashed. Squashing would give `main` commits `develop` lacks, and the automatic merge back would conflict.
- `major_version_zero` is on below 1.0, so a breaking change raises the minor version. Going to 1.0 is a manual bump, made once the Harbor suite passes on all four fixtures. A commit **must** be marked breaking when it changes the Setup record schema incompatibly, removes or renames a Check rule id, removes a CLI subcommand, or changes the meaning of a CLI exit code.
- Repo files carry the SemVer 2 form (`0.3.0-dev.57`); PyPI shows the PEP 440 form (`0.3.0.dev57`). A release check confirms the pin, written exactly as in the shared reference, resolves with `uvx`. Another check, run on every PR, confirms that all version files agree.
- While the repository is private nothing goes to PyPI: skills run the tool from the git tag. Only the empty `0.0.0` placeholder that reserves the name is public.
- **Amendment (ADR 0015):** the package is an npm package. Its version lives in `package.json` (commitizen's `npm` version provider) instead of `pyproject.toml`; dev releases are published with `--tag dev`; versions keep the SemVer 2 form everywhere, since npm has no PEP 440 form; publishing uses npm Trusted Publishing once the repository is public, and while it is private nothing is published except an empty `0.0.0` placeholder that reserves the npm name.
- **Amendment (going public):** a release below 1.0 does not wait for the Harbor suite; pre-tests and CI verify it. The Harbor suite gates 1.0 and every release after it. The steps for going public are in `docs/spec/packaging-and-releases.md`, section 7.
