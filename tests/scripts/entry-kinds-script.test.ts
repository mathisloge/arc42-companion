/**
 * CI check `scripts/entry-kinds-script.mjs`: the block of Entry kinds in
 * `shared/companion/arc42-entries.js` equals what the tool's Entry kinds generate; `--write`
 * writes it. Runs on a sandbox with the built package (`pnpm test` builds first).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { builtSandbox, edit, REPOSITORY, runScript, runSandboxed } from "./support.js";

const SCRIPT = "entry-kinds-script.mjs";
const ENTRIES = "shared/companion/arc42-entries.js";
const STALE =
  "shared/companion/arc42-entries.js: Entry kinds stale; run pnpm build && node scripts/entry-kinds-script.mjs --write\n";

it("passes on the repository", () => {
  const result = runScript(SCRIPT, []);

  expect(result.out).toBe("shared/companion/arc42-entries.js: Entry kinds current\n");
  expect(result.code).toBe(0);
});

it("fails on a block of Entry kinds that differs from the generated one", async () => {
  const root = await builtSandbox(SCRIPT, [ENTRIES]);
  await edit(root, ENTRIES, (text) => text.replace('con: "constraint",', ""));

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toBe(STALE);
  expect(result.code).toBe(1);
});

it("writes the generated block with --write, leaving the rest of the script as it is", async () => {
  const root = await builtSandbox(SCRIPT, [ENTRIES]);
  await edit(root, ENTRIES, (text) =>
    text.replace('con: "constraint",', "").replace('"term", ', ""),
  );

  const written = runSandboxed(root, SCRIPT, ["--write"]);
  const checked = runSandboxed(root, SCRIPT, []);

  expect(written.out).toBe("shared/companion/arc42-entries.js: Entry kinds written\n");
  expect(written.code).toBe(0);
  expect(await readFile(path.join(root, ENTRIES), "utf8")).toBe(
    await readFile(path.join(REPOSITORY, ENTRIES), "utf8"),
  );
  expect(checked.code).toBe(0);
});

it("fails on a script that lost the markers of the block", async () => {
  const root = await builtSandbox(SCRIPT, [ENTRIES]);
  await edit(root, ENTRIES, (text) => text.replaceAll("arc42:entry-kinds", "entry kinds"));

  const result = runSandboxed(root, SCRIPT, ["--write"]);

  expect(result.out).toBe(
    "shared/companion/arc42-entries.js: no block of Entry kinds between `// arc42:entry-kinds begin` and `// arc42:entry-kinds end`\n",
  );
  expect(result.code).toBe(1);
});
