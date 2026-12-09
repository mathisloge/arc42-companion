/**
 * The Check rule cases under `tests/rules/<rule-id>/<case>/`, and how to stage one.
 *
 * A case folder is the working directory the check runs in. These names in it are the
 * harness's and are not copied into the working directory:
 *
 * - `expected.json`: the findings a `bad*` case must produce.
 * - `args.json`: extra command-line arguments for the run (for example `["--offline"]`).
 * - `siblings/<name>/`: a folder placed beside the working directory, so `../<name>`
 *   reaches it (a local checkout of another repository).
 * - `remotes/<name>/`: the content of a git repository `https://github.com/example/<name>`.
 *   The harness makes it a local bare repository and the run's `Fetcher` redirects there,
 *   so the check's read-only fetch runs for real through `git` and every other URL fails
 *   at once. No test reaches the network.
 * - `no-d2`: the run simulates D2.js failing to load (`Staged.d2`).
 * - `repository`: the working directory is made a git repository that tracks every
 *   file in it, for the rules that read the files git tracks.
 *
 * Every other case runs outside any repository: while a case is staged,
 * `GIT_CEILING_DIRECTORIES` names the staging folder, so git never finds a repository
 * that encloses it (for example when `TMPDIR` lies inside a checkout).
 *
 * Adding a rule never touches the harness.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { gitFetcher, type Fetcher, type Io } from "../../ts/cli/index.js";

const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");
const RULES = path.join(REPOSITORY, "tests", "rules");

export const EXPECTED = "expected.json";
const ARGS = "args.json";
const SIBLINGS = "siblings";
const REMOTES = "remotes";
const REPOSITORY_MARKER = "repository";
const RESERVED = new Set([EXPECTED, ARGS, SIBLINGS, REMOTES, "no-d2", REPOSITORY_MARKER]);
/** The forge the cases' links and pointers name; its repositories are the `remotes/`. */
const FORGE = "https://github.com/example/";
const NO_SUCH_REMOTE = "file:///no-such-remote/";
/** git needs an identity to commit the fixture; nothing of the machine's own config applies. */
const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: os.devNull,
  GIT_CONFIG_SYSTEM: os.devNull,
  GIT_AUTHOR_NAME: "fixture",
  GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "fixture",
  GIT_COMMITTER_EMAIL: "fixture@example.invalid",
};

interface Case {
  rule: string;
  name: string;
  folder: string;
}

function folders(parent: string): string[] {
  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted();
}

/** Every case of every rule, in rule and case order. */
export function ruleCases(): Case[] {
  return folders(RULES).flatMap((rule) =>
    folders(path.join(RULES, rule)).map((name) => ({
      rule,
      name,
      folder: path.join(RULES, rule, name),
    })),
  );
}

/** A staged case: the working directory, and the extra arguments, fetcher and D2.js of its run. */
interface Staged {
  work: string;
  args: string[];
  fetcher: Fetcher;
  /** A D2.js that cannot load, for a `no-d2` case; undefined: the real D2.js. */
  d2: Io["d2"];
  remove(): Promise<void>;
}

/** The stand-in for a D2.js that fails to load. */
const D2_THAT_CANNOT_LOAD: Io["d2"] = () => Promise.reject(new Error("D2.js could not load"));

function git(cwd: string, ...args: string[]): void {
  execFileSync("git", args, { cwd, env: GIT_ENV, stdio: "pipe" });
}

/** Make a bare repository on branch `main` holding the files of `content`. */
async function publish(content: string, scratch: string, bare: string): Promise<void> {
  await cp(content, scratch, { recursive: true });
  git(scratch, "init", "--quiet", "--initial-branch=main");
  git(scratch, "add", "-A");
  git(scratch, "commit", "--quiet", "-m", "fixture");
  git(scratch, "init", "--quiet", "--bare", "--initial-branch=main", bare);
  git(scratch, "push", "--quiet", bare, "main");
  await rm(scratch, { recursive: true, force: true });
}

/** A fetcher that sends the example forge to the bare repositories and every other URL nowhere. */
function redirecting(real: Fetcher, remotes: string): Fetcher {
  return {
    fetch(request) {
      const name = request.repo.startsWith(FORGE)
        ? request.repo.slice(FORGE.length).replace(/\.git$/u, "")
        : null;
      const repo =
        name === null
          ? NO_SUCH_REMOTE + encodeURIComponent(request.repo)
          : pathToFileURL(path.join(remotes, `${name}.git`)).href;
      return real.fetch({ ...request, repo });
    },
  };
}

/** Copy a case into a new temporary folder (under `TMPDIR`), with its siblings and remotes. */
export async function stage(folder: string): Promise<Staged> {
  const base = await mkdtemp(path.join(os.tmpdir(), "arc42-case-"));
  const work = path.join(base, "work");
  const ceiling = process.env["GIT_CEILING_DIRECTORIES"];
  process.env["GIT_CEILING_DIRECTORIES"] = base;
  await cp(folder, work, {
    recursive: true,
    filter: (source) => path.dirname(source) !== folder || !RESERVED.has(path.basename(source)),
  });
  if (existsSync(path.join(folder, REPOSITORY_MARKER))) {
    git(work, "init", "--quiet", "--initial-branch=main");
    git(work, "add", "-A");
  }
  const siblings = path.join(folder, SIBLINGS);
  if (existsSync(siblings)) {
    for (const name of folders(siblings)) {
      await cp(path.join(siblings, name), path.join(base, name), { recursive: true });
    }
  }
  const remotes = path.join(base, REMOTES);
  await mkdir(remotes);
  const published = path.join(folder, REMOTES);
  if (existsSync(published)) {
    for (const name of folders(published)) {
      await publish(
        path.join(published, name),
        path.join(base, `${REMOTES}-${name}`),
        path.join(remotes, `${name}.git`),
      );
    }
  }
  const argsFile = path.join(folder, ARGS);
  const args = existsSync(argsFile)
    ? // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- args.json holds a list of strings
      (JSON.parse(await readFile(argsFile, "utf8")) as string[])
    : [];
  return {
    work,
    args,
    fetcher: redirecting(gitFetcher(), remotes),
    d2: existsSync(path.join(folder, "no-d2")) ? D2_THAT_CANNOT_LOAD : undefined,
    remove: () => {
      if (ceiling === undefined) delete process.env["GIT_CEILING_DIRECTORIES"];
      else process.env["GIT_CEILING_DIRECTORIES"] = ceiling;
      return rm(base, { recursive: true, force: true });
    },
  };
}
