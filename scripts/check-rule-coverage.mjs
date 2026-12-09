/**
 * CI check: the Check rule catalogue, the TypeScript rule registry and the test cases agree.
 *
 * Every registered rule is in `docs/spec/check-rules.md` with the same severity, and has at
 * least one `good*` and one `bad*` case under `tests/rules/<rule-id>/`. Every case folder
 * belongs to a catalogue rule. Catalogue ids not registered yet are listed (their cases
 * wait for the port); `--require-all` turns them into failures (for the release gate).
 *
 * Usage (after `pnpm build`): node scripts/check-rule-coverage.mjs [--require-all]
 * Exit 0 when consistent, 1 otherwise.
 *
 * It reads the built package, which carries no types, so `.oxlintrc.json` turns the
 * type-aware no-unsafe rules off for `scripts/*.mjs`.
 */
import { readdirSync, readFileSync } from "node:fs";

import { catalogue as registry } from "../build/rules/index.js";

const ROOT = new URL("../", import.meta.url);
const HEADING = /^#### (CR-[A-Z]+-\d+)\b/gmu;
const INDEX_ROW = /^\| (CR-[A-Z]+-\d+) \| (error|warning|info) \|/gmu;

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Rule id → severity, from the spec's catalogue index. */
function specCatalogue() {
  const text = readFileSync(new URL("docs/spec/check-rules.md", ROOT), "utf8");
  const severities = new Map([...text.matchAll(INDEX_ROW)].map((match) => [match[1], match[2]]));
  return new Map([...text.matchAll(HEADING)].map(([, id]) => [id, severities.get(id) ?? ""]));
}

/** @param {URL} url The names of the folders in a folder, sorted. */
function folders(url) {
  return readdirSync(url, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted(byText);
}

/** Rule id → names of its case folders under `tests/rules/`. */
function caseFolders() {
  const base = new URL("tests/rules/", ROOT);
  return new Map(folders(base).map((id) => [id, folders(new URL(`${id}/`, base))]));
}

const requireAll = process.argv.includes("--require-all");
const spec = specCatalogue();
const built = new Map(registry.map((rule) => [rule.id, rule.severity]));
const cases = caseFolders();
const problems = [];
for (const [id, severity] of [...built].toSorted(([a], [b]) => byText(a, b))) {
  if (!spec.has(id)) problems.push(`${id}: registered but not in check-rules.md`);
  else if (spec.get(id) !== severity) {
    problems.push(`${id}: severity ${severity}, catalogue says ${spec.get(id)}`);
  }
  for (const kind of ["good", "bad"]) {
    if (!(cases.get(id) ?? []).some((name) => name.startsWith(kind))) {
      problems.push(`${id}: no ${kind}* case under tests/rules/${id}/`);
    }
  }
}
for (const id of [...cases.keys()].toSorted(byText)) {
  if (!spec.has(id)) problems.push(`tests/rules/${id}/: no catalogue rule ${id}`);
}
const unbuilt = [...spec.keys()].filter((id) => !built.has(id)).toSorted(byText);
if (requireAll) problems.push(...unbuilt.map((id) => `${id}: in the catalogue, not built`));
for (const problem of problems) console.log(problem);
console.log(
  `${unbuilt.length} catalogue rules not built yet: ${unbuilt.length > 0 ? unbuilt.join(" ") : "-"}`,
);
process.exitCode = problems.length > 0 ? 1 : 0;
