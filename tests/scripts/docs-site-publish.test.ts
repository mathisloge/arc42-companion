/**
 * `scripts/docs-site.mjs publish`: which version of the documentation site a release becomes,
 * which one the root address opens, and what reaches the branch `gh-pages` of the remote. git
 * is real; a stand-in for `uvx` commits what mike would, without building a site.
 */
import { chmod } from "node:fs/promises";
import path from "node:path";

import { beforeEach, expect, it } from "vitest";

import { emptySandbox, git, GIT_ENV, runScript, write, type Outcome } from "./support.js";

/** `mike deploy <version>` and `mike set-default <version>`, as commits to the local `gh-pages`. */
const UVX = `#!/usr/bin/env node
import { execFileSync, execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const git = (args, input = "") => execFileSync("git", args, { input, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] }).trim();
const attempt = (args) => { try { return git(args); } catch { return ""; } };
const [command, version] = process.argv.slice(process.argv.indexOf("mike") + 1);
const parent = attempt(["rev-parse", "--verify", "refs/heads/gh-pages"]);
const files = { "versions.json": attempt(["show", "refs/heads/gh-pages:versions.json"]) || "[]", "index.html": attempt(["show", "refs/heads/gh-pages:index.html"]) };
if (command === "deploy") {
  const others = JSON.parse(files["versions.json"]).filter((entry) => entry.version !== version);
  const page = readFileSync(".tmp-docs-site/pages/guide/index.md", "utf8");
  files["versions.json"] = JSON.stringify([...others, { version, page }]);
} else {
  files["index.html"] = version;
}
const tree = git(["mktree"], Object.entries(files).map(([name, text]) => "100644 blob " + git(["hash-object", "-w", "--stdin"], text) + "\\t" + name + "\\n").join(""));
git(["update-ref", "refs/heads/gh-pages", git(["commit-tree", tree, "-m", command, ...(parent ? ["-p", parent] : [])])]);
if (command === "deploy" && process.env.MEANWHILE) execSync(process.env.MEANWHILE);
`;

let root = "";
let remote = "";
let bin = "";

/** Publish the working copy as the given release. */
async function publish(version: string, env: NodeJS.ProcessEnv = {}): Promise<Outcome> {
  await write(root, "package.json", JSON.stringify({ version }));
  return runScript("docs-site.mjs", ["publish"], {
    cwd: root,
    env: { ...GIT_ENV, PATH: `${bin}${path.delimiter}${process.env["PATH"] ?? ""}`, ...env },
  });
}

/** The versions on the remote's `gh-pages`, each with its guide page. */
function published(): Record<string, string> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the stand-in above writes it
  const versions = JSON.parse(git(remote, "show", "gh-pages:versions.json")) as {
    version: string;
    page: string;
  }[];
  return Object.fromEntries(versions.map(({ version, page }) => [version, page]));
}

/** The version the root address opens. */
const rootVersion = (): string => git(remote, "show", "gh-pages:index.html");

beforeEach(async () => {
  bin = await emptySandbox();
  await write(bin, "package.json", '{"type":"module"}');
  await write(bin, "uvx", UVX);
  await chmod(path.join(bin, "uvx"), 0o755);

  remote = await emptySandbox();
  git(remote, "init", "--quiet", "--bare");
  root = await emptySandbox();
  git(root, "init", "--quiet");
  git(root, "remote", "add", "origin", remote);
  await write(root, "mkdocs.yml", "repo_url: https://github.com/owner/repo\n");
  await write(root, "docs-site/nav.yml", "nav: []\n");
  await write(root, "docs-site/index.md", "# Start\n");
  await write(root, "docs/guide/index.md", "# Guide\n\n[x](../../ts/diagrams/d2.ts)\n");
  await write(root, "docs/architecture/README.md", "# Architecture\n");
  await write(root, "docs/adr/0001-first.md", "# First\n");
  await write(root, "ts/diagrams/d2.ts", 'const TARGET_D2_VERSION = "0.0.0";\n');
});

const guide = (ref: string): string =>
  `# Guide\n\n[x](https://github.com/owner/repo/blob/${ref}/ts/diagrams/d2.ts)\n`;

it("publishes a dev release as dev, which the root opens until there is a final release", async () => {
  const result = await publish("0.2.0-dev.7");

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(published()).toEqual({ dev: guide("develop") });
  expect(rootVersion()).toBe("dev");
});

it("publishes a final release under its minor version, linked to its tag, and opens it", async () => {
  await publish("0.2.0-dev.7");

  const result = await publish("0.2.0");

  expect(result.err).toBe("");
  expect(published()).toEqual({ dev: guide("develop"), "0.2": guide("v0.2.0") });
  expect(rootVersion()).toBe("0.2");
});

it("replaces the version of a patched minor release, and keeps the root at the newest one", async () => {
  await publish("0.9.0");
  await publish("0.10.0");
  await publish("0.10.1");
  await publish("0.11.0-dev.8");

  expect(published()).toEqual({
    dev: guide("develop"),
    "0.9": guide("v0.9.0"),
    "0.10": guide("v0.10.1"),
  });
  expect(rootVersion()).toBe("0.10");
});

it("starts from the remote's gh-pages in a fresh clone, or when the local one is behind", async () => {
  await publish("0.2.0");
  const first = git(root, "rev-parse", "gh-pages").trim();
  await publish("0.3.0-dev.8");
  git(root, "update-ref", "refs/heads/gh-pages", first);
  await publish("0.3.0-dev.9");
  git(root, "update-ref", "-d", "refs/heads/gh-pages");

  const result = await publish("0.3.0");

  expect(result.err).toBe("");
  expect(Object.keys(published()).toSorted()).toEqual(["0.2", "0.3", "dev"]);
});

it("fails when gh-pages moved meanwhile, keeps what is there, and succeeds when run again", async () => {
  await publish("0.2.0");
  const theirs = git(root, "commit-tree", "gh-pages^{tree}", "-p", "gh-pages", "-m", "x").trim();
  const push = `git push --quiet origin ${theirs}:refs/heads/gh-pages`;

  const rejected = await publish("0.3.0-dev.8", { MEANWHILE: push });

  expect(rejected.err).toContain("[rejected]");
  expect(rejected.code).toBe(1);
  expect(git(remote, "rev-parse", "gh-pages").trim()).toBe(theirs);

  expect((await publish("0.3.0-dev.8")).code).toBe(0);
  expect(Object.keys(published()).toSorted()).toEqual(["0.2", "dev"]);
  expect(git(remote, "log", "--format=%H", "gh-pages")).toContain(theirs);
});
