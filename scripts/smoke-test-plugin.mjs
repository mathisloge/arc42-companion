/**
 * CI check (packaging smoke test): `claude plugin validate` passes and lists exactly the
 * skills of the plugin root's skill folders (`skills/<name>/`), so adding a skill needs no
 * edit here.
 *
 * Usage: node scripts/smoke-test-plugin.mjs [repo-root]
 * Set CLAUDE to the claude binary if it is not on PATH.
 * Exit 0 when the plugin validates and lists every skill folder; otherwise 1, or the exit
 * code of a failing `claude plugin validate`.
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const PLUGIN = "arc42-companion";

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The skills the plugin root's skill folders provide, sorted. */
function expectedSkills(root) {
  return readdirSync(path.join(root, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${PLUGIN}:${entry.name}`)
    .toSorted(byText);
}

/** Run `claude plugin validate`; return its exit code, or 0 and the skills it lists. */
function main(root, claude) {
  const validated = spawnSync(claude, ["plugin", "validate", root], { stdio: "inherit" });
  if (validated.error !== undefined) {
    console.error(`${claude}: ${validated.error.message}`);
    return 1;
  }
  if (validated.status !== 0) return validated.status ?? 1;
  const json = spawnSync(claude, ["plugin", "validate", root, "--json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (json.status !== 0) return json.status ?? 1;
  const listed = (JSON.parse(json.stdout).provides?.skills ?? []).toSorted(byText);
  const expected = expectedSkills(root);
  if (listed.join("\n") !== expected.join("\n")) {
    console.log(`skills listed:\n${listed.join("\n")}\n\nexpected:\n${expected.join("\n")}`);
    return 1;
  }
  console.log("plugin validates and lists every skill folder");
  return 0;
}

process.exitCode = main(process.argv[2] ?? ".", process.env.CLAUDE ?? "claude");
