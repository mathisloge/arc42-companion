/**
 * The documentation site: `mkdocs.yml`, `docs-site/` and the pages of `docs/guide/`,
 * `docs/architecture/` and `docs/adr/`.
 *
 *     stage   copy the pages to .tmp-docs-site/pages/, in the form the site generator reads
 *     build   stage, then build the site into .tmp-docs-site/html/; a broken link, anchor or
 *             diagram fails it, and a page that does not show what GitHub shows
 *     serve   stage, then serve the site on http://localhost:8000; `stage` in a second
 *             terminal shows a change
 *     mike    stage, then run mike with the arguments after `--`, for example
 *             `mike --ref v0.2.0 -- deploy 0.2`; mike builds the site itself
 *     publish build the version that the release in `package.json` stands for, set the version
 *             the root address opens, and push both to the branch `gh-pages` of `origin`.
 *             0.3.0-dev.57 becomes `dev`; 0.2.1 becomes `0.2`, with links to the tag v0.2.1.
 *             It refuses to replace a version with an older release. The local `gh-pages` is
 *             replaced by the remote one first
 *
 * The sources render on GitHub and stay as they are. The staged copies (`docs-site/page.mjs`)
 * differ in this:
 *
 * - A link to a file that is not on the site leads to GitHub, at the git ref `--ref` (the
 *   release tag of a final version; `develop` when left out). A link without a target fails.
 * - A page whose first heading is `##` (the arc42 chapters) gets it as its title: every
 *   heading moves up one level. The navigation shows a chapter with its number.
 * - A diagram is named after the heading it stands under.
 * - Lists are indented by four spaces, and blocks follow a blank line. GitHub reads them either
 *   way, Python-Markdown only so. What still differs, `docs-site/compare.mjs` finds in the built
 *   pages: `build`, `mike -- deploy` and `publish` then fail, before anything is pushed.
 *
 * The site generator and mike run at the versions and hashes that `docs-site/tools.py` and its
 * lockfile pin. D2 is pinned by its version alone, `TARGET_D2_VERSION` in `ts/diagrams/d2.ts`.
 *
 * Usage: node scripts/docs-site.mjs stage|build|serve|mike [--ref <git ref>] [-- <mike arguments>]
 *        node scripts/docs-site.mjs publish
 * Exit 0 when done, 1 on a broken page or a failed build, 2 on a wrong call.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { parse } from "yaml";

import { firstDifference } from "../docs-site/compare.mjs";
import { fitPage } from "../docs-site/page.mjs";

/** Holds the built versions, one folder each. */
const BRANCH = "refs/heads/gh-pages";
const PAGES = ".tmp-docs-site/pages";
const HTML = ".tmp-docs-site/html";
/** The folders of `docs/` that are on the site. */
const FOLDERS = ["guide", "architecture", "adr"];

/** Every file under a folder, relative to it. */
function filesOf(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));
}

/** Make the staging folder hold exactly these files; a file that is the same is not written. */
function writePages(pages) {
  mkdirSync(PAGES, { recursive: true });
  for (const name of filesOf(PAGES)) if (!pages.has(name)) rmSync(path.join(PAGES, name));
  for (const [name, content] of pages) {
    const file = path.join(PAGES, name);
    if (existsSync(file) && readFileSync(file).equals(content)) continue;
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
}

/** Copy the pages into the staging folder; return the problems of their links. */
function stage(ref) {
  const { repo_url: repository } = parse(readFileSync("mkdocs.yml", "utf8"), {
    logLevel: "silent", // MkDocs' own tags (`!!python/name:`, `!ENV`) are read as plain values
  });
  const site = { folders: FOLDERS.map((folder) => `docs/${folder}/`), repository, ref };
  const pages = new Map([
    [".nav.yml", readFileSync("docs-site/nav.yml")],
    ["index.md", readFileSync("docs-site/index.md")],
  ]);
  const problems = [];
  for (const folder of FOLDERS) {
    for (const name of filesOf(`docs/${folder}`)) {
      const file = `docs/${folder}/${name}`;
      const content = readFileSync(file);
      if (!name.endsWith(".md")) {
        pages.set(`${folder}/${name}`, content);
        continue;
      }
      const page = fitPage(content.toString("utf8"), file, site);
      problems.push(...page.problems);
      pages.set(`${folder}/${name}`, Buffer.from(page.text));
    }
  }
  writePages(pages);
  return problems;
}

/** Run a tool of `docs-site/tools.py`, with what `mkdocs.yml` needs: the D2 fence and D2's version. */
function runTool(args, env = {}) {
  const version = /TARGET_D2_VERSION = "([^"]+)"/u.exec(readFileSync("ts/diagrams/d2.ts", "utf8"));
  if (version === null) throw new Error("ts/diagrams/d2.ts: no TARGET_D2_VERSION");
  const result = spawnSync("uv", ["run", "--locked", "--script", "docs-site/tools.py", ...args], {
    stdio: "inherit",
    env: {
      ...process.env,
      PYTHONPATH: path.resolve("docs-site"),
      PYTHONDONTWRITEBYTECODE: "1",
      DOCS_SITE_D2: `d2lang@${version[1]}`,
      ...env,
    },
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

/** Compare each built page with its source; 1 when the site shows one differently than GitHub. */
function compare() {
  let status = 0;
  for (const folder of FOLDERS) {
    for (const name of filesOf(`docs/${folder}`).filter((file) => file.endsWith(".md"))) {
      const file = `docs/${folder}/${name}`;
      const page = name.replace(/(?:(^|\/)(?:index|README))?\.md$/u, "$1");
      const html = readFileSync(path.join(HTML, folder, page, "index.html"), "utf8");
      const line = firstDifference(readFileSync(file, "utf8"), html);
      if (line === undefined) continue;
      console.error(
        `${file}:${line}: the site does not show this as GitHub does; ` +
          "put empty lines around it or write it in a simpler form",
      );
      status = 1;
    }
  }
  return status;
}

const TOOLS = {
  stage: () => 0,
  build: () => runTool(["zensical", "build", "--clean"]) || compare(),
  serve: () => runTool(["zensical", "serve"]),
  mike: (args, env) => runTool(["mike", ...args], env) || (args[0] === "deploy" ? compare() : 0),
};

/** Stage the pages, with links to GitHub at the git ref, and run a tool on them. */
function stageAndRun(command, ref, args, env) {
  const problems = stage(ref);
  for (const problem of problems) console.error(problem);
  return problems.length > 0 ? 1 : TOOLS[command](args, env);
}

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

/** Orders final releases, or dev releases, but not one kind against the other. */
const byNumber = (a, b) => a.localeCompare(b, "en", { numeric: true });

/** Publish the release in `package.json` as a version of the site. */
function publish() {
  const { version: release } = JSON.parse(readFileSync("package.json", "utf8"));
  const minor = /^(\d+\.\d+)\.\d+$/u.exec(release)?.[1];
  const name = minor ?? "dev";

  // The first run finds no branch: mike creates it.
  let versions = [];
  if (git("ls-remote", "origin", BRANCH) !== "") {
    git("fetch", "--quiet", "origin", `+${BRANCH}:${BRANCH}`);
    // Without the file, as on a branch made by hand, mike starts an empty list too.
    if (git("ls-tree", BRANCH, "versions.json") !== "") {
      versions = JSON.parse(git("show", `${BRANCH}:versions.json`));
    }
  }
  // A run that is started again later must not bring an older state back.
  const held = versions.find(({ version }) => version === name)?.properties?.release;
  if (held !== undefined && byNumber(release, held) < 0) {
    console.error(`${name} holds ${held}: the older ${release} does not replace it`);
    return 1;
  }
  const newest = [...versions.map(({ version }) => version), name]
    .filter((version) => /^\d/u.test(version))
    .toSorted(byNumber)
    .at(-1);

  const deployStatus = stageAndRun(
    "mike",
    minor ? `v${release}` : "develop",
    ["deploy", "--prop-set-string", `release=${release}`, name],
    newest === undefined ? {} : { DOCS_SITE_HAS_FINAL_VERSION: "true" },
  );
  if (deployStatus !== 0) return deployStatus;
  const setDefaultStatus = TOOLS.mike(["set-default", newest ?? "dev"]);
  if (setDefaultStatus !== 0) return setDefaultStatus;
  git("push", "--quiet", "origin", BRANCH);
  return 0;
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { ref: { type: "string" } },
  });
  const [command, ...args] = positionals;
  if (command === "publish" && args.length === 0 && values.ref === undefined) return publish();
  if (!Object.hasOwn(TOOLS, command ?? "") || (command !== "mike" && args.length > 0)) {
    console.error(
      "usage: node scripts/docs-site.mjs stage|build|serve|mike [--ref <git ref>] [-- <mike arguments>]\n" +
        "       node scripts/docs-site.mjs publish",
    );
    return 2;
  }
  return stageAndRun(command, values.ref ?? "develop", args);
}

process.exitCode = main();
