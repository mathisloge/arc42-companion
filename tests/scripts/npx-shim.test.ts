/**
 * `scripts/npx-shim.mjs`: the `npx` a pre-test puts on the skill process's `PATH`. It runs the
 * working tree's `arc42-companion` for the skill's pinned run command and logs each call with
 * its output, which `grade-chat.mjs` reads. Run after `pnpm build`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { emptySandbox, REPOSITORY, runScript, sandbox } from "./support.js";

const SCRIPT = "npx-shim.mjs";
const ROVER = "tests/place/rover/docs";
const PAGE = "asciidoc/07-deployment-view.adoc";
const PLACE = `Deployment View › Microcontroller — ${PAGE}:11`;

/** Run the shim as the skill's run command would call `npx`, logging into `log`. */
function npx(cwd: string, log: string, ...args: string[]) {
  return runScript(SCRIPT, ["--yes", "arc42-companion@9.9.9", ...args], {
    cwd,
    env: { ...process.env, ARC42_CLI_LOG: log },
  });
}

/** The log's entries. */
async function entries(log: string): Promise<Record<string, unknown>[]> {
  const text = await readFile(log, "utf8");
  return (
    text
      .trimEnd()
      .split("\n")
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- each log line is a JSON object
      .map((line) => JSON.parse(line) as Record<string, unknown>)
  );
}

it("runs the working tree's CLI, passes its output and exit code through and logs the call", async () => {
  const root = path.join(await sandbox([ROVER]), ROVER);
  const log = path.join(root, "cli.jsonl");

  const placed = npx(root, log, "place", `${PAGE}:11`);
  const missing = npx(root, log, "place", `${PAGE}:99`);

  expect(placed).toEqual({ code: 0, out: `${PLACE}\n`, err: "" });
  expect(missing.code).toBe(2);
  const [first, second] = await entries(log);
  expect(first).toMatchObject({
    cwd: root,
    args: ["place", `${PAGE}:11`],
    stdout: `${PLACE}\n`,
    stderr: "",
    status: 0,
  });
  expect(typeof first?.["time"]).toBe("string");
  expect(second).toMatchObject({ args: ["place", `${PAGE}:99`], stdout: "", status: 2 });
  expect(second?.["stderr"]).toContain("past the end");
});

it("refuses any package other than arc42-companion: exit 127, nothing logged", async () => {
  const root = await emptySandbox();
  const log = path.join(root, "cli.jsonl");

  const result = runScript(SCRIPT, ["--yes", "cowsay", "hi"], {
    cwd: root,
    env: { ...process.env, ARC42_CLI_LOG: log },
  });

  expect(result.code).toBe(127);
  expect(result.err).toContain("only runs arc42-companion");
  await expect(readFile(log, "utf8")).rejects.toThrow(/ENOENT/u);
});

it("needs ARC42_CLI_LOG: exit 2 without it", () => {
  const env = { ...process.env };
  delete env["ARC42_CLI_LOG"];

  const result = runScript(SCRIPT, ["--yes", "arc42-companion@1.0.0", "--version"], {
    cwd: REPOSITORY,
    env,
  });

  expect(result.code).toBe(2);
  expect(result.err).toContain("ARC42_CLI_LOG");
});
