/**
 * The check-only CI workflow of the Diagram bridge, a template in `shared/companion/` that
 * `arc42-setup` copies into the user's repository (conventions-and-diagrams.md section 6):
 * it runs `bridge verify` through the pinned run command, can only read, and never commits.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";
import { parse } from "yaml";

import { REPOSITORY } from "./support.js";

const COMPANION = path.join(REPOSITORY, "shared", "companion");
const RUN_COMMAND = /^npx --yes arc42-companion@\S+(?= <subcommand>$)/mu;

interface Workflow {
  permissions: Record<string, string>;
  jobs: Record<string, { steps: { run?: string }[] }>;
}

async function workflow(): Promise<Workflow> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a GitHub Actions workflow
  return parse(
    await readFile(path.join(COMPANION, "diagram-bridge-workflow.yml"), "utf8"),
  ) as Workflow;
}

/** Every shell command of the workflow's steps. */
async function commands(): Promise<string[]> {
  const { jobs } = await workflow();
  return Object.values(jobs).flatMap(({ steps }) => steps.flatMap(({ run }) => run ?? []));
}

it("runs bridge verify through the run command of the shared reference", async () => {
  const reference = await readFile(path.join(COMPANION, "run-command.md"), "utf8");
  const runner = RUN_COMMAND.exec(reference)?.[0];

  expect(runner).toBeDefined();
  expect(await commands()).toEqual([`${runner} bridge verify`]);
});

it("can only read the repository and never commits", async () => {
  const { permissions } = await workflow();

  expect(permissions).toEqual({ contents: "read" });
  expect((await commands()).filter((command) => /\bgit\b/u.test(command))).toEqual([]);
});
