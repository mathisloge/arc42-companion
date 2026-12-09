# CI check job

The job that runs `arc42-companion check` on every merge request and on the default branch, in the team's own pipeline. Offer 9 of Start step 2 (also A3), and R1 item 11 in Revise. The CI file belongs to the team: the Setup record stores nothing about the job, and you find an existing job by the `arc42-companion` command line in the CI file.

## Contents

1. [When to offer](#1-when-to-offer)
2. [Values](#2-values)
3. [GitLab CI](#3-gitlab-ci)
4. [GitHub Actions](#4-github-actions)
5. [Revise: version bump, make blocking](#5-revise-version-bump-make-blocking)
6. [Hand-off lines](#6-hand-off-lines)

## 1. When to offer

Offer the job when all three hold:

- the repository holding the unit has `.gitlab-ci.yml` or a `.github/workflows/` folder;
- its CI file runs no `arc42-companion check` yet;
- the pinned version is published: `npm view arc42-companion@<pinned> version` prints it. `<pinned>` is the version in `companion/run-command.md`.

Otherwise, make no offer. The hand-off holds one line with the command for the team's own CI (section 6).

The offer: "Add a CI job that runs `arc42-companion check` on every merge request and on the default branch? (y/n)". Add to it what section 2's offline and rollout values say about the job.

## 2. Values

- **Command:** `npx --yes arc42-companion@<pinned> check`, run in the repository root. Copy `<pinned>` from `companion/run-command.md`, so CI and the skills run one version.
- **Offline:** append `--offline` when another unit of the system lives in another repository: a subsystem's System documentation there, or a subsystem of this system there. Say in the offer: "Links into other repositories stay unverified (CR-LNK-08) until the runner can read them." Otherwise, no flag.
- **Rollout:** decided by your verify run, because `check` reads a unit only once its record exists (before setup an Antora unit is not read at all). Write the record and the pages first and run `check` (step 9, A5 or R3); then draft the job from its result and write it for review. With an error for the unit, the job is non-blocking, and you say: "The unit still has <n> errors owned by other skills, so the job reports without failing the pipeline until they are fixed." With no error, the job blocks from the start. The offer names both outcomes: "…; it blocks merges once `check` passes, and only reports until then."
- **Ownership:** a CI file another team owns gets no edit, only the hand-off line (section 6).

## 3. GitLab CI

A job of its own, appended to `.gitlab-ci.yml`. Change no other job. Use `node:24-alpine`, never another job's image: the CLI needs Node 24 or later; the `before_script` adds git, because the check reads the files git tracks. `stage: test` when the file's `stages:` lists `test` or the file sets no `stages:`; otherwise ask in the offer which stage. Write `<offline>` as ` --offline` or nothing, per section 2. The lines marked `# when …` are written only in that case, without the comment: `allow_failure: true` for a non-blocking rollout, `tags` when every other job of the file has the same `tags`.

```yaml
arc42-check:
  image: node:24-alpine
  stage: test
  before_script:
    - apk add --no-cache git
  script:
    - npx --yes arc42-companion@<pinned> check<offline>
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  allow_failure: true  # when: non-blocking rollout
  tags: [docker]  # when: the other jobs share these tags
```

The two rules run the job once per push: in the merge-request pipeline, and on the default branch. The file's own `workflow:rules` still decide which pipelines exist.

## 4. GitHub Actions

A new file, `.github/workflows/arc42-check.yml`. `<default branch>` comes from `git symbolic-ref refs/remotes/origin/HEAD` (Start step 0); when that gives nothing, ask for it in the offer. Pin the actions by major version. Write `<offline>` as ` --offline` or nothing, per section 2. The line marked `# when …` is written only in that case, without the comment: `continue-on-error: true` for a non-blocking rollout.

```yaml
name: arc42 check
on:
  pull_request:
  push:
    branches: [<default branch>]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npx --yes arc42-companion@<pinned> check<offline>
        continue-on-error: true  # when: non-blocking rollout
```

## 5. Revise: version bump, make blocking

- When the job's version differs from `<pinned>`, R1 item 11 offers: "The CI job runs arc42-companion `<old>`; bump it to `<new>`? (y/n)". On yes, change only the version in the command line.
- When the job is non-blocking and `check` reports no error for the unit, R1 item 11 offers: "`check` passes now; make the CI job blocking? (y/n)". On yes, remove only the `allow_failure` or `continue-on-error` line.

## 6. Hand-off lines

- No offer was made (no CI file, or the version is not published yet): "`user`: run `npx --yes arc42-companion@<pinned> check` in your CI on every merge request."
- The CI file belongs to another team: "`user`: ask <owner> to add the arc42 check job to `<CI file>` (below)", with the job of section 3 or 4.
- A non-blocking job was written: "`arc42-setup`: Revise, make the CI check blocking once `check` passes."
