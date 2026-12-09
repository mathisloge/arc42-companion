/**
 * CI check `scripts/smoke-test-plugin.mjs`: `claude plugin validate` passes and lists exactly
 * the skills of the plugin root's skill folders. A stand-in `claude` (through `CLAUDE`) plays
 * the real one: it prints what it was asked to validate, lists the skills of `SKILLS` and
 * exits with `EXIT_CODE`.
 */
import { chmod } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { emptySandbox, runScript, write } from "./support.js";

const SCRIPT = "smoke-test-plugin.mjs";
const FOLDERS = ["arc42-check", "arc42-setup", "arc42-glossary"];
const LISTED = FOLDERS.map((name) => `arc42-companion:${name}`);

const STAND_IN = `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args.includes("--json")) {
  console.log(JSON.stringify({ provides: { skills: JSON.parse(process.env.SKILLS) } }));
} else {
  console.log("validated " + args.slice(0, 2).join(" "));
}
process.exitCode = Number(process.env.EXIT_CODE ?? "0");
`;

/**
 * Run the script on a plugin root with a skill folder per name of `FOLDERS`, against a
 * stand-in `claude` that lists `skills` and exits with `code`.
 */
async function smokeTest(skills: readonly string[], code = 0) {
  const root = await emptySandbox();
  await write(root, "claude", STAND_IN);
  await chmod(path.join(root, "claude"), 0o755);
  for (const name of FOLDERS) await write(root, `plugin/skills/${name}/SKILL.md`, "");
  return runScript(SCRIPT, [path.join(root, "plugin")], {
    env: {
      ...process.env,
      CLAUDE: path.join(root, "claude"),
      SKILLS: JSON.stringify(skills),
      EXIT_CODE: String(code),
    },
  });
}

it("passes when the plugin validates and lists every skill folder", async () => {
  const result = await smokeTest(LISTED.toReversed());

  expect(result.out).toBe(
    "validated plugin validate\nplugin validates and lists every skill folder\n",
  );
  expect(result.code).toBe(0);
});

it("fails when a skill folder is missing from the list", async () => {
  const result = await smokeTest(LISTED.slice(1));

  expect(result.out).toContain("skills listed:\narc42-companion:arc42-glossary\n");
  expect(result.out).toContain("expected:\narc42-companion:arc42-check\n");
  expect(result.code).toBe(1);
});

it("fails with the exit code of a failing validation", async () => {
  const result = await smokeTest(LISTED, 3);

  expect(result.out).toBe("validated plugin validate\n");
  expect(result.code).toBe(3);
});
