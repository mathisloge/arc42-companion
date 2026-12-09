/**
 * CI check `scripts/check-version-agreement.mjs`: package.json is the version source, every
 * version file that `.cz.yaml` lists agrees with it, and marketplace.json carries no version.
 */
import path from "node:path";

import { expect, it } from "vitest";

import manifest from "../../package.json" with { type: "json" };
import { edit, editJson, REPOSITORY, runScript, sandbox } from "./support.js";

const SCRIPT = "check-version-agreement.mjs";
const READS = [
  "package.json",
  ".cz.yaml",
  ".claude-plugin",
  path.join("shared", "companion", "run-command.md"),
  path.join("shared", "companion", "diagram-bridge-workflow.yml"),
];

it("passes on the repository", () => {
  const result = runScript(SCRIPT, [REPOSITORY]);

  expect(result.out).toContain(`version files agree: ${manifest.version}`);
  expect(result.code).toBe(0);
});

it("defaults to the working directory", async () => {
  const root = await sandbox(READS);

  const result = runScript(SCRIPT, [], { cwd: root });

  expect(result.code).toBe(0);
});

it("fails on a package.json that differs, where commitizen reads the version", async () => {
  const root = await sandbox(READS);
  await editJson(root, "package.json", (data) => void (data["version"] = "9.9.9"));

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.out).toContain(".claude-plugin/plugin.json");
  expect(result.out).toContain(`!= package.json 9.9.9`);
});

it("fails on a plugin.json that differs", async () => {
  const root = await sandbox(READS);
  await editJson(root, ".claude-plugin/plugin.json", (data) => void (data["version"] = "9.9.9"));

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.out).toContain(`.claude-plugin/plugin.json:`);
  expect(result.out).toContain(`9.9.9 != package.json ${manifest.version}`);
});

it("fails on a run command pin that differs", async () => {
  const root = await sandbox(READS);
  await edit(root, "shared/companion/run-command.md", (text) =>
    text.replace(`arc42-companion@${manifest.version}`, "arc42-companion@9.9.9"),
  );

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.out).toContain("shared/companion/run-command.md:");
  expect(result.out).toContain("9.9.9");
});

it("fails on a version file that has no line with its pattern", async () => {
  const root = await sandbox(READS);
  await edit(root, "shared/companion/run-command.md", (text) =>
    text.replaceAll("arc42-companion@", "arc42-companion at "),
  );

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.out).toContain("shared/companion/run-command.md: no line matches");
});

it("fails on a version in marketplace.json", async () => {
  const root = await sandbox(READS);
  await editJson(root, ".claude-plugin/marketplace.json", (data) => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the plugins of the marketplace
    const [plugin] = data["plugins"] as Record<string, unknown>[];
    if (plugin !== undefined) plugin["version"] = manifest.version;
  });

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.out).toContain("marketplace.json");
});
