/**
 * CI check `scripts/check-rule-coverage.mjs`: the Check rule catalogue in
 * `docs/spec/check-rules.md`, the built rule registry and the cases under `tests/rules/`
 * agree. Runs on a sandbox with the built package (`pnpm test` builds first).
 */
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { builtSandbox, edit, runScript, runSandboxed } from "./support.js";

const SCRIPT = "check-rule-coverage.mjs";
const CATALOGUE = "docs/spec/check-rules.md";

const copy = () => builtSandbox(SCRIPT, [CATALOGUE, "tests/rules"]);

// A spec PR may add a rule before the ticket that builds it, so a pull request only needs
// catalogue, registry and cases to agree; the release workflow runs `--require-all`.
it("passes on the repository", () => {
  const result = runScript(SCRIPT, []);

  expect(result.out).toMatch(/^\d+ catalogue rules not built yet: /u);
  expect(result.code).toBe(0);
});

it("fails on a rule without a bad case", async () => {
  const root = await copy();
  for (const name of ["bad", "bad-two-units"]) {
    await rm(path.join(root, "tests/rules/CR-STY-15", name), { recursive: true });
  }

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain("CR-STY-15: no bad* case under tests/rules/CR-STY-15/\n");
  expect(result.code).toBe(1);
});

it("fails on a severity that differs from the catalogue's", async () => {
  const root = await copy();
  await edit(root, CATALOGUE, (text) =>
    text.replace("| CR-SET-07 | info |", "| CR-SET-07 | warning |"),
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain("CR-SET-07: severity info, catalogue says warning\n");
  expect(result.code).toBe(1);
});

it("fails on a registered rule the catalogue does not have", async () => {
  const root = await copy();
  await edit(root, CATALOGUE, (text) =>
    text.replace("#### CR-SET-07 Chapters Not yet written", "#### Chapters Not yet written"),
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain("CR-SET-07: registered but not in check-rules.md\n");
  expect(result.code).toBe(1);
});

it("fails on a case folder of no catalogue rule", async () => {
  const root = await copy();
  await mkdir(path.join(root, "tests/rules/CR-SET-99/good"), { recursive: true });

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain("tests/rules/CR-SET-99/: no catalogue rule CR-SET-99\n");
  expect(result.code).toBe(1);
});

it("lists a catalogue rule not built yet, and fails on it only with --require-all", async () => {
  const root = await copy();
  await edit(root, CATALOGUE, (text) => `${text}\n#### CR-SET-99 A rule still to build\n`);

  const listed = runSandboxed(root, SCRIPT, []);
  const required = runSandboxed(root, SCRIPT, ["--require-all"]);

  // Other rules of the catalogue may still wait for their ticket, before or after this id.
  expect(listed.out).toMatch(/^\d+ catalogue rules not built yet: .*\bCR-SET-99\b.*\n$/u);
  expect(listed.code).toBe(0);
  expect(required.out).toContain("CR-SET-99: in the catalogue, not built\n");
  expect(required.code).toBe(1);
});
