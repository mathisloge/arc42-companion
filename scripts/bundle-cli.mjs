/**
 * Build step: bundles the CLI, `ts/cli/bin.ts` with everything it imports, into `build/cli/`,
 * so that a run loads a few files instead of several hundred. It stays two levels below the
 * package root, where `ts/cli/` is, so a data file has one relative path in both.
 *
 * What `package.json` lists in `dependencies` is not bundled and is installed with the package:
 * what brings a native binary, wasm or a worker, and Asciidoctor.js, which ships no licence text.
 * Every other package is a development dependency; the ones bundled have their licence texts in
 * `build/cli/THIRD-PARTY-LICENSES.txt`. Nothing is minified, so a stack trace keeps its names.
 *
 * Usage: node scripts/bundle-cli.mjs
 * Exit 0 when bundled; it throws on an import that does not resolve, a bundled package without
 * a licence text, and one under another licence than MIT or ISC, which `package.json` names.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { rolldown } from "rolldown";

const OUT = "build/cli";
const LICENCES = ["MIT", "ISC"];
/** The folder of the package a module's file is in. */
const PACKAGE = /^.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+(?=[\\/])/u;

/** The `package.json` of a package's folder. */
const manifestOf = (folder) => JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8"));

/** A bundled package's name, version and licence text. */
function noticeOf(folder) {
  const { name, version, license } = manifestOf(folder);
  if (!LICENCES.includes(license)) {
    throw new Error(`${name}: its licence ${license} is not one of ${LICENCES.join(", ")}`);
  }
  const file = readdirSync(folder).find((entry) => /^licen[cs]e/iu.test(entry));
  if (file === undefined) {
    throw new Error(`${name}: ships no licence text, so it belongs in dependencies`);
  }
  const text = readFileSync(path.join(folder, file), "utf8").trim();
  return `${name} ${version} (${license})\n\n${text}\n`;
}

const installed = Object.keys(manifestOf(".").dependencies);
const bundle = await rolldown({
  input: "ts/cli/bin.ts",
  platform: "node",
  external: (id) => installed.some((name) => id === name || id.startsWith(`${name}/`)),
  // An import that does not resolve is only a warning.
  onLog(_level, { message }) {
    throw new Error(message);
  },
});
const { output } = await bundle.write({ dir: OUT, format: "esm", cleanDir: true });
const folders = output
  .flatMap((file) => (file.type === "chunk" ? file.moduleIds : []))
  .flatMap((id) => PACKAGE.exec(id)?.[0] ?? []);
const notices = [...new Set(folders)].toSorted().map(noticeOf);
writeFileSync(path.join(OUT, "THIRD-PARTY-LICENSES.txt"), notices.join(`\n${"-".repeat(80)}\n\n`));
