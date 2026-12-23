/**
 * CI check: every licence, attribution header and credit the packaging spec asks for.
 *
 * - `shared/arc42-cc-by-sa/` holds the CC BY-SA 4.0 `LICENSE` and an `ATTRIBUTION.md` whose
 *   every source row has an upstream pin (a commit or a date).
 * - Every adapted file in that folder starts with the attribution header.
 * - The Q42 characteristic list, data inside the package (`data/q42/`), keeps its own
 *   `LICENSE`, `ATTRIBUTION.md` and attribution header, all pinned to the commit the shared
 *   `ATTRIBUTION.md` records. The package manifest names the licences
 *   `MIT AND ISC AND CC-BY-SA-4.0 AND OFL-1.1` and ships the list's `LICENSE` (its `files`).
 * - The third-party texts (the `writing-for-agents` excerpt, the adapted `domain-modeling`
 *   text) each keep their MIT notice and name their source at an exact commit.
 * - The README has its "Credits & licences" section, naming the bundled font Source Sans 3
 *   and its licence, and the no-endorsement statement.
 *
 * Usage: node scripts/check-licence-notices.mjs [repo-root]
 * Exit 0 when complete, 1 otherwise.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const CC_FOLDER = "shared/arc42-cc-by-sa";
const Q42_FOLDER = "data/q42";
const Q42_DATA = "characteristics.yml";
const Q42_SITE = "quality.arc42.org-site";
const LICENCE_EXPRESSION = "MIT AND ISC AND CC-BY-SA-4.0 AND OFL-1.1";
const THIRD_PARTY_FOLDERS = [
  "shared/companion/writing-for-agents",
  "shared/companion/domain-modeling",
];
const CC_LICENCE_TITLE = "Attribution-ShareAlike 4.0 International";
const HEADER_LINES = 10;
const HEADER_PARTS = ["Source:", "Adapted from", "CC BY-SA 4.0", "Changes:"];
const PIN = /[0-9a-f]{40}|\d{4}-\d{2}-\d{2}/u;
const COMMIT = /[0-9a-f]{40}/u;
const SOURCE_AT_COMMIT = /Source: \S+\/blob\/[0-9a-f]{40}\/\S+/u;
const NOT_ADAPTED = ["LICENSE", "ATTRIBUTION.md"];

/** The text of a file of the repository, or null when there is none. */
function textOf(root, relative) {
  const file = path.join(root, relative);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

/** The first lines of a file, where its attribution header sits. */
function headerOf(text) {
  return text.split(/\r?\n/u).slice(0, HEADER_LINES).join("\n");
}

/** The parts the attribution header of an adapted file lacks. */
function headerProblems(relative, text) {
  const header = headerOf(text);
  return HEADER_PARTS.filter((part) => !header.includes(part)).map(
    (part) => `${relative}: attribution header lacks "${part}"`,
  );
}

/** Problems with a folder's CC BY-SA LICENSE and its ATTRIBUTION.md. */
function licenceAndAttributionProblems(root, folder) {
  const problems = [];

  const licence = textOf(root, `${folder}/LICENSE`);
  if (licence === null) problems.push(`${folder}/LICENSE: missing`);
  else if (!(licence.split("\n")[0] ?? "").includes(CC_LICENCE_TITLE)) {
    problems.push(`${folder}/LICENSE: not the CC BY-SA 4.0 legal code`);
  }

  const attribution = textOf(root, `${folder}/ATTRIBUTION.md`);
  if (attribution === null) problems.push(`${folder}/ATTRIBUTION.md: missing`);
  else {
    const rows = attribution
      .split(/\r?\n/u)
      .filter((line) => line.startsWith("|") && !/^[|\-\s]+$/u.test(line))
      .slice(1); // the first row is the header
    if (rows.length === 0) problems.push(`${folder}/ATTRIBUTION.md: lists no source`);
    for (const row of rows) {
      if (!PIN.test(row)) {
        problems.push(`${folder}/ATTRIBUTION.md: no upstream pin (commit or date) in: ${row}`);
      }
    }
  }
  return problems;
}

/** Every file under a folder of the repository, as paths relative to the repository, sorted. */
function filesUnder(root, folder) {
  return readdirSync(path.join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
    .map((file) => file.split(path.sep).join("/"))
    .toSorted();
}

/** Problems with the LICENSE, ATTRIBUTION.md and adapted files' headers of the CC BY-SA folder. */
function ccBySaProblems(root) {
  const problems = licenceAndAttributionProblems(root, CC_FOLDER);
  for (const file of filesUnder(root, CC_FOLDER)) {
    const top = file.slice(CC_FOLDER.length + 1);
    if (!NOT_ADAPTED.includes(top)) problems.push(...headerProblems(file, textOf(root, file)));
  }
  return problems;
}

/** The commit the line naming the Q42 site pins, if any. */
function pinnedBy(text) {
  for (const line of text.split(/\r?\n/u)) {
    if (line.includes(Q42_SITE)) {
      const found = COMMIT.exec(line);
      if (found !== null) return found[0];
    }
  }
  return null;
}

/** Whether the manifest's `files` ship a file: an entry names it or a folder that holds it. */
function ships(files, file) {
  return files.some((entry) => {
    const name = entry.replace(/^\.\//u, "").replace(/\/+$/u, "");
    return file === name || file.startsWith(`${name}/`);
  });
}

/** Problems with the Q42 characteristic list's licence, pins and the package manifest. */
function q42Problems(root) {
  const problems = licenceAndAttributionProblems(root, Q42_FOLDER);

  const shared = textOf(root, `${CC_FOLDER}/ATTRIBUTION.md`);
  const pinned = shared === null ? null : pinnedBy(shared);
  const attribution = textOf(root, `${Q42_FOLDER}/ATTRIBUTION.md`);
  if (attribution !== null && pinnedBy(attribution) !== pinned) {
    problems.push(
      `${Q42_FOLDER}/ATTRIBUTION.md: does not pin the commit that ${CC_FOLDER}/ATTRIBUTION.md pinned (${pinned})`,
    );
  }

  const data = `${Q42_FOLDER}/${Q42_DATA}`;
  const text = textOf(root, data);
  if (text === null) problems.push(`${data}: missing`);
  else {
    problems.push(...headerProblems(data, text));
    const source = /Source: \S+\/tree\/([0-9a-f]{40})\//u.exec(headerOf(text));
    if (source === null || source[1] !== pinned) {
      problems.push(
        `${data}: source is not the commit that ${CC_FOLDER}/ATTRIBUTION.md pinned (${pinned})`,
      );
    }
  }

  const manifest = JSON.parse(textOf(root, "package.json"));
  if (manifest.license !== LICENCE_EXPRESSION) {
    problems.push(`package.json: licence is not ${LICENCE_EXPRESSION}`);
  }
  if (!ships(manifest.files ?? [], `${Q42_FOLDER}/LICENSE`)) {
    problems.push(`package.json: files does not ship ${Q42_FOLDER}/LICENSE`);
  }
  return problems;
}

/** Problems with a third-party folder: its MIT notice and the pinned source of each text. */
function thirdPartyProblems(root, folder) {
  const problems = [];

  const notice = textOf(root, `${folder}/LICENSE`);
  if (notice === null) problems.push(`${folder}/LICENSE: missing`);
  else if (
    !["MIT License", "Permission is hereby granted"].every((words) => notice.includes(words))
  ) {
    problems.push(`${folder}/LICENSE: not the MIT licence`);
  }

  const files = readdirSync(path.join(root, folder), { withFileTypes: true })
    .filter((entry) => entry.name !== "LICENSE")
    .map((entry) => `${folder}/${entry.name}`)
    .toSorted();
  if (files.length === 0) problems.push(`${folder}/: holds no third-party text`);
  for (const file of files) {
    if (!SOURCE_AT_COMMIT.test(headerOf(textOf(root, file)))) {
      problems.push(`${file}: source is not pinned to a commit`);
    }
  }
  return problems;
}

/** Problems with the README's credits and its no-endorsement statement. */
function readmeProblems(root) {
  const readme = textOf(root, "README.md");
  const problems = [];
  if (!/^## Credits & licences$/mu.test(readme)) {
    problems.push('README.md: no "Credits & licences" section');
  }
  if (!readme.includes("not affiliated with or endorsed by")) {
    problems.push("README.md: no statement that it is not endorsed by the arc42 authors");
  }
  const credits = readme.split(/^## Credits & licences$/mu)[1]?.split(/^## /mu)[0] ?? "";
  if (!["Source Sans 3", "SIL Open Font License 1.1"].every((words) => credits.includes(words))) {
    problems.push(
      "README.md: the credits do not name the bundled font Source Sans 3 and the SIL Open Font License 1.1",
    );
  }
  return problems;
}

/** Print every problem; return 0 when there is none, else 1. */
function main(root) {
  const problems = [
    ...ccBySaProblems(root),
    ...q42Problems(root),
    ...THIRD_PARTY_FOLDERS.flatMap((folder) => thirdPartyProblems(root, folder)),
    ...readmeProblems(root),
  ];
  for (const problem of problems) console.log(problem);
  if (problems.length > 0) return 1;
  console.log("licences, attribution headers and credits are in place");
  return 0;
}

process.exitCode = main(path.resolve(process.argv[2] ?? process.cwd()));
