/**
 * CI check: all version files agree, and marketplace.json carries no version.
 *
 * The version source is `package.json`, where commitizen's `npm` provider reads and writes
 * the version, and the version files are every entry of `version_files` in `.cz.yaml`, so
 * this check and the release bump read the same list.
 *
 * Usage: node scripts/check-version-agreement.mjs [repo-root]
 * Exit 0 when all agree, 1 otherwise.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "yaml";

const SEMVER = /\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?/gu;

/** Print every disagreeing version file; return 0 when all agree, else 1. */
function main(root) {
  const read = (...parts) => readFileSync(path.join(root, ...parts), "utf8");
  const expected = JSON.parse(read("package.json")).version;
  const versionFiles = parse(read(".cz.yaml")).commitizen.version_files;
  const problems = [];
  let found = 0;

  for (const entry of versionFiles) {
    const colon = entry.indexOf(":");
    const file = entry.slice(0, colon);
    const pattern = new RegExp(entry.slice(colon + 1), "u");
    const lines = read(file)
      .split(/\r?\n/u)
      .map((line, index) => ({ number: index + 1, line }))
      .filter(({ line }) => pattern.test(line));
    if (lines.length === 0) problems.push(`${file}: no line matches '${pattern.source}'`);
    for (const { number, line } of lines) {
      const versions = line.match(SEMVER) ?? [];
      found += versions.length;
      if (versions.length === 0) problems.push(`${file}:${number}: no version on the line`);
      for (const version of versions) {
        if (version !== expected) {
          problems.push(`${file}:${number}: ${version} != package.json ${expected}`);
        }
      }
    }
  }

  const marketplace = JSON.parse(read(".claude-plugin", "marketplace.json"));
  if (
    "version" in (marketplace.metadata ?? {}) ||
    (marketplace.plugins ?? []).some((plugin) => "version" in plugin)
  ) {
    problems.push(
      ".claude-plugin/marketplace.json: carries a version; it lives only in plugin.json",
    );
  }

  for (const problem of problems) console.log(problem);
  if (problems.length > 0) return 1;
  console.log(`version files agree: ${expected} (${found} occurrences)`);
  return 0;
}

process.exitCode = main(path.resolve(process.argv[2] ?? process.cwd()));
