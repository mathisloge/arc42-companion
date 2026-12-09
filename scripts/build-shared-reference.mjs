/**
 * Build step: copy the shared reference into every skill's `references/` folder.
 *
 *     shared/companion/        -> skills/<name>/references/companion/   (MIT)
 *     shared/arc42-cc-by-sa/   -> skills/<name>/references/arc42/      (CC BY-SA 4.0)
 *
 * A skill is every folder under `skills/` that holds a `SKILL.md`. Copies are committed, so
 * plugins install from git with no build step. With `--check` nothing is written: the command
 * lists every copy that differs from its source and exits 1 (the CI check). commitizen runs
 * the build as its `pre_bump_hooks` (see `.cz.yaml`).
 *
 * Usage: node scripts/build-shared-reference.mjs [--check] [repo-root]
 * Exit 0 when built (or, with --check, when every copy equals its source), 1 otherwise.
 */
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";

/** [source folder under shared/, destination folder under skills/<name>/references/] */
const COPIES = [
  ["companion", "companion"],
  ["arc42-cc-by-sa", "arc42"],
];

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Every skill folder: a folder under `skills/` that holds a `SKILL.md`. */
function skills(root) {
  return readdirSync(path.join(root, "skills"), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() && existsSync(path.join(root, "skills", entry.name, "SKILL.md")),
    )
    .map((entry) => path.join(root, "skills", entry.name))
    .toSorted(byText);
}

/** Every file under a folder, as a map from its path relative to the folder to its path. */
function filesOf(folder) {
  return new Map(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name))
      .map((file) => [path.relative(folder, file).split(path.sep).join("/"), file])
      .toSorted(([a], [b]) => byText(a, b)),
  );
}

/** Make every copy exactly equal to its source. */
function build(root) {
  for (const skill of skills(root)) {
    for (const [sourceName, copyName] of COPIES) {
      const copy = path.join(skill, "references", copyName);
      rmSync(copy, { recursive: true, force: true });
      cpSync(path.join(root, "shared", sourceName), copy, { recursive: true });
    }
  }
}

/** One line per shared folder that does not exist. */
function missingSources(root) {
  return COPIES.filter(([sourceName]) => !isFolder(path.join(root, "shared", sourceName))).map(
    ([sourceName]) => `shared/${sourceName}/: missing source folder`,
  );
}

function isFolder(folder) {
  return existsSync(folder) && statSync(folder).isDirectory();
}

/** One line per copy that is missing, differs from its source, or has no source. */
function problems(root) {
  const found = missingSources(root);
  if (found.length > 0) return found;
  const relative = (file) => path.relative(root, file).split(path.sep).join("/");

  for (const skill of skills(root)) {
    for (const [sourceName, copyName] of COPIES) {
      const copy = path.join(skill, "references", copyName);
      const wanted = filesOf(path.join(root, "shared", sourceName));
      const present = isFolder(copy) ? filesOf(copy) : new Map();
      for (const [name, source] of wanted) {
        const target = relative(path.join(copy, name));
        const copied = present.get(name);
        if (copied === undefined) {
          found.push(`${target}: missing, copy of shared/${sourceName}/${name}`);
        } else if (!readFileSync(copied).equals(readFileSync(source))) {
          found.push(`${target}: differs from shared/${sourceName}/${name}`);
        }
      }
      for (const name of present.keys()) {
        if (!wanted.has(name)) {
          found.push(`${relative(path.join(copy, name))}: not in shared/${sourceName}/`);
        }
      }
    }
  }
  return found;
}

/** Build the copies, or with `--check` report the ones that drifted. */
function main(argv) {
  const check = argv.includes("--check");
  const paths = argv.filter((argument) => argument !== "--check");
  const root = path.resolve(paths[0] ?? process.cwd());

  let found;
  if (check) {
    found = problems(root);
  } else {
    found = missingSources(root);
    if (found.length === 0) {
      build(root);
      console.log(`copied the shared reference into ${skills(root).length} skills`);
      return 0;
    }
  }
  for (const line of found) console.log(line);
  if (found.length > 0) {
    console.log("run `node scripts/build-shared-reference.mjs` and commit the result");
    return 1;
  }
  console.log(`every copy equals its source (${skills(root).length} skills)`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
