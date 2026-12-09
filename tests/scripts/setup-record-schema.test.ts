/**
 * CI check `scripts/setup-record-schema.mjs`: the shipped Setup record JSON Schema equals
 * what the zod schema generates; `--write` writes it. Runs on a sandbox with the built
 * package (`pnpm test` builds first).
 */
import { readFile, rm } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { builtSandbox, edit, REPOSITORY, runScript, runSandboxed } from "./support.js";

const SCRIPT = "setup-record-schema.mjs";
const SCHEMA = "schema/arc42.schema.json";
const STALE =
  "schema/arc42.schema.json: stale; run pnpm build && node scripts/setup-record-schema.mjs --write\n";

it("passes on the repository", () => {
  const result = runScript(SCRIPT, []);

  expect(result.out).toBe("schema/arc42.schema.json: current\n");
  expect(result.code).toBe(0);
});

it("fails on a schema that differs from the generated one", async () => {
  const root = await builtSandbox(SCRIPT, []);
  await edit(root, SCHEMA, (text) => text.replace('"version"', '"versions"'));

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toBe(STALE);
  expect(result.code).toBe(1);
});

it("fails on a missing schema", async () => {
  const root = await builtSandbox(SCRIPT, []);
  await rm(path.join(root, SCHEMA));

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toBe(STALE);
  expect(result.code).toBe(1);
});

it("writes the generated schema with --write", async () => {
  const root = await builtSandbox(SCRIPT, []);
  await rm(path.join(root, SCHEMA));

  const written = runSandboxed(root, SCRIPT, ["--write"]);
  const checked = runSandboxed(root, SCRIPT, []);

  expect(written.out).toBe("schema/arc42.schema.json: written\n");
  expect(written.code).toBe(0);
  expect(await readFile(path.join(root, SCHEMA), "utf8")).toBe(
    await readFile(path.join(REPOSITORY, SCHEMA), "utf8"),
  );
  expect(checked.code).toBe(0);
});
