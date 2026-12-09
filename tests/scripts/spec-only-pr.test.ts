/**
 * CI check `scripts/check-spec-only-pr.mjs` (build guardrail 1): a pull request that changes
 * `docs/spec/` changes nothing outside `docs/`. The cases commit to a small git repository and
 * give the check the base and the head of the "pull request".
 */
import { beforeEach, expect, it } from "vitest";

import { emptySandbox, git, runScript, write } from "./support.js";

const SCRIPT = "check-spec-only-pr.mjs";

let root = "";

/** Commit the paths, each with new content; return the base (before) and the head (after). */
async function change(...paths: string[]): Promise<[string, string]> {
  const base = git(root, "rev-parse", "HEAD").trim();
  for (const file of paths) await write(root, file, "changed\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "change");
  return [base, git(root, "rev-parse", "HEAD").trim()];
}

beforeEach(async () => {
  root = await emptySandbox();
  git(root, "init", "-q");
  await write(root, "README.md", "base\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "base");
});

it("passes on a spec change that stands alone, with other documentation", async () => {
  const [base, head] = await change("docs/spec/README.md", "docs/adr/0001.md");

  const result = runScript(SCRIPT, [base, head], { cwd: root });

  expect(result.out).toContain("spec-only PR rule: docs/spec/ changes stand alone");
  expect(result.code).toBe(0);
});

it("passes on code without a spec change", async () => {
  const [base, head] = await change("ts/module.ts");

  const result = runScript(SCRIPT, [base, head], { cwd: root });

  expect(result.out).toContain("spec-only PR rule: no change to docs/spec/");
  expect(result.code).toBe(0);
});

it("fails on a spec change together with code, naming the code", async () => {
  const [base, head] = await change("docs/spec/README.md", "ts/module.ts");

  const result = runScript(SCRIPT, [base, head], { cwd: root });

  expect(result.out).toContain("ts/module.ts: changed in the same PR as docs/spec/ (guardrail 1)");
  expect(result.code).toBe(1);
});
