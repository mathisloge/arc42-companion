/**
 * CI check: the frozen Fixtures and Personas of the evaluation are well-formed.
 *
 * A Fixture is a folder `evals/fixtures/<id>/` with `NOTE.md` (what it exercises, where it
 * comes from, what it holds), the frozen tree `environment/`, and `manifest.sha256` pinning
 * every file of that tree. A Persona is a file `evals/personas/<id>.md` with who the user is,
 * an Answer key and exactly one trap, citing acceptance criteria of its skill in the spec: the
 * header lists judged and structural ones, the trap tests a judged one. Personas
 * stay outside every Fixture, so the skill under test never reads them. A Persona may also cite
 * the readable chat criteria (AC-CHAT), structural or judged, whatever its skill, and every
 * judged one has its judge in `evals/judges/readable-chat.md`: rubric, pass and fail example.
 *
 * Usage: node scripts/check-eval-data.mjs [repo-root] [--write-manifests]
 * Exit 0 when well-formed, 1 otherwise. `--write-manifests` refreshes the manifests after a
 * Fixture was changed on purpose.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const FIXTURE_IDS = [
  "cocktail-maker",
  "greenfield",
  "markdown-single-repo",
  "non-english-brownfield",
];
const BEFORE_ONLY_FIXTURE = "cocktail-maker";
const PINNED_COMMITS = 2; // cocktail-maker and cocktail-maker-3d
const NOTE_HEADINGS = ["Exercises", "Origin", "Contents"];
const PERSONA_HEADINGS = ["Who the user is", "Answer key", "Trap"];
const SKILL_OF_CRITERION_FAMILY = {
  SETUP: "arc42-setup",
  PUR: "arc42-purpose",
  STK: "arc42-stakeholders",
  CON: "arc42-constraints",
  GLO: "arc42-glossary",
  QG: "arc42-quality-goals",
  QS: "arc42-quality-scenarios",
  CHECK: "arc42-check",
  VIEW: "arc42-views",
};
/** The readable chat criteria: graded on every case of every skill, judged or structural. */
const CHAT_FAMILY = "CHAT";
const JUDGES_FILE = "evals/judges/readable-chat.md";
const JUDGE_PARTS = ["Rubric", "Pass", "Fail"];
/** Folders and files that would steer the skill under test from inside a Fixture. */
const AGENT_FOLDERS = new Set([".claude", ".claude-plugin", "skills"]);
const AGENT_FILES = new Set(["CLAUDE.md", "AGENTS.md"]);
const COMMIT_SHA = /\b[0-9a-f]{40}\b/gu;
const CRITERION_ROW = /^\| (AC-([A-Z]+)-\d+) \| (structural|judged) \|/gmu;
const CRITERION_ID = /AC-[A-Z]+-\d+/gu;
const HEADER_FIELD = /^- ([A-Za-z]+): (.+)$/gmu;
const SECTION_HEADING = /^## (.+)$/gmu;
const TESTS_LINE = /^Tests: (.+)$/mu;

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Compare two POSIX paths folder by folder, the order a directory listing walks them in. */
function byPath(a, b) {
  const left = a.split("/");
  const right = b.split("/");
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const order = byText(left[index], right[index]);
    if (order !== 0) return order;
  }
  return left.length - right.length;
}

/** Every entry under a folder: its path relative to the folder (POSIX) and its `Dirent`. */
function entriesUnder(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .map((entry) => ({
      relative: path
        .relative(folder, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join("/"),
      entry,
    }))
    .toSorted((a, b) => byPath(a.relative, b.relative));
}

/** The text of a file. */
const read = (...parts) => readFileSync(path.join(...parts), "utf8");

/** Kind (`structural` or `judged`) of every acceptance criterion in the spec. */
function specCriteria(root) {
  const criteria = new Map();
  const folder = path.join(root, "docs", "spec");
  for (const name of readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .toSorted()) {
    for (const [, id, , kind] of read(folder, name).matchAll(CRITERION_ROW)) criteria.set(id, kind);
  }
  return criteria;
}

/** SHA-256 of every file of a tree, by path relative to it. */
function hashTree(environment) {
  return new Map(
    entriesUnder(environment)
      .filter(({ entry }) => entry.isFile())
      .map(({ relative }) => [
        relative,
        createHash("sha256")
          .update(readFileSync(path.join(environment, relative)))
          .digest("hex"),
      ]),
  );
}

/** Parse `<sha256>  <path>` lines. */
function readManifest(manifest) {
  const entries = new Map();
  for (const line of read(manifest).split(/\r?\n/u)) {
    const at = line.indexOf("  ");
    if (at >= 0) entries.set(line.slice(at + 2), line.slice(0, at));
  }
  return entries;
}

/** Pin the current tree of every Fixture. */
function writeManifests(root) {
  for (const fixture of FIXTURE_IDS) {
    const folder = path.join(root, "evals", "fixtures", fixture);
    const hashes = hashTree(path.join(folder, "environment"));
    const manifest = [...hashes].map(([file, digest]) => `${digest}  ${file}\n`).join("");
    writeFileSync(path.join(folder, "manifest.sha256"), manifest);
  }
}

/** Problems with a Fixture's note. */
function noteProblems(fixture, note) {
  if (!existsSync(note)) return [`fixture ${fixture}: NOTE.md is missing`];
  const text = read(note);
  const titles = new Set([...text.matchAll(SECTION_HEADING)].map((match) => match[1].trim()));
  const problems = NOTE_HEADINGS.filter((heading) => !titles.has(heading)).map(
    (heading) => `fixture ${fixture}: NOTE.md has no '## ${heading}' section`,
  );
  if (fixture === BEFORE_ONLY_FIXTURE) {
    if (!text.includes("before case")) {
      problems.push(`fixture ${fixture}: NOTE.md does not say 'before case'`);
    }
    if (new Set(text.match(COMMIT_SHA) ?? []).size < PINNED_COMMITS) {
      problems.push(`fixture ${fixture}: NOTE.md names fewer than two pinned commits`);
    }
  }
  return problems;
}

/** What is wrong with one file of a Fixture, as short phrases. */
function fileIssues(file, relative) {
  const issues = [];
  const parts = relative.split("/");
  if (parts.slice(0, -1).some((part) => AGENT_FOLDERS.has(part)) || AGENT_FILES.has(parts.at(-1))) {
    issues.push("agent configuration would steer the skill under test");
  }
  if (parts.at(-1).toLowerCase().startsWith("persona"))
    issues.push("a Persona file inside a Fixture");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file));
  } catch {
    issues.push("binary file");
    return issues;
  }
  if (text.includes("\0")) issues.push("binary file");
  if (text.includes("# Persona:")) issues.push("holds a Persona");
  return issues;
}

/** Problems with the files of a Fixture's frozen tree. */
function fileProblems(fixture, environment) {
  const problems = [];
  for (const { relative, entry } of entriesUnder(environment)) {
    const label = `fixture ${fixture}: ${relative}`;
    if (entry.isSymbolicLink()) problems.push(`${label}: symlink`);
    else if (entry.isFile()) {
      problems.push(
        ...fileIssues(path.join(environment, relative), relative).map(
          (issue) => `${label}: ${issue}`,
        ),
      );
    }
  }
  return problems;
}

/** Differences between a Fixture's frozen tree and its manifest. */
function manifestProblems(fixture, folder) {
  const manifest = path.join(folder, "manifest.sha256");
  if (!existsSync(manifest)) return [`fixture ${fixture}: manifest.sha256 is missing`];
  const pinned = readManifest(manifest);
  const actual = hashTree(path.join(folder, "environment"));
  return [
    ...[...pinned.keys()]
      .filter((file) => actual.has(file) && pinned.get(file) !== actual.get(file))
      .toSorted(byPath)
      .map((file) => `fixture ${fixture}: ${file}: changed after freezing`),
    ...[...actual.keys()]
      .filter((file) => !pinned.has(file))
      .toSorted(byPath)
      .map((file) => `fixture ${fixture}: ${file}: not in the manifest`),
    ...[...pinned.keys()]
      .filter((file) => !actual.has(file))
      .toSorted(byPath)
      .map((file) => `fixture ${fixture}: ${file}: in the manifest but missing`),
  ];
}

/** Problems with the four Fixtures. */
function fixtureProblems(root) {
  const problems = [];
  for (const fixture of FIXTURE_IDS) {
    const folder = path.join(root, "evals", "fixtures", fixture);
    const environment = path.join(folder, "environment");
    if (!existsSync(environment) || readdirSync(environment).length === 0) {
      problems.push(`fixture ${fixture}: environment/ is missing or empty`);
      continue;
    }
    problems.push(
      ...noteProblems(fixture, path.join(folder, "NOTE.md")),
      ...fileProblems(fixture, environment),
      ...manifestProblems(fixture, folder),
    );
  }
  return problems;
}

/**
 * Problems with the acceptance criteria one list of a Persona cites; `judgedOnly` for the
 * trap, which tests a judged criterion, while the header may also list structural ones.
 */
function criterionProblems(persona, ids, skill, criteria, judgedOnly) {
  const problems = [];
  for (const criterion of ids) {
    if (!criteria.has(criterion)) {
      problems.push(`persona ${persona}: ${criterion} is not in the spec`);
      continue;
    }
    if (criterion.split("-")[1] === CHAT_FAMILY) continue;
    if (judgedOnly && criteria.get(criterion) !== "judged") {
      problems.push(`persona ${persona}: ${criterion} is not a judged criterion`);
    }
    if (SKILL_OF_CRITERION_FAMILY[criterion.split("-")[1]] !== skill) {
      problems.push(`persona ${persona}: ${criterion} is not a criterion of ${skill}`);
    }
  }
  return problems;
}

/** Split a page into its header block and its `##` sections, as `[title, body]` pairs. */
function splitSections(text) {
  const headings = [...text.matchAll(SECTION_HEADING)];
  const header = text.slice(0, headings[0]?.index ?? text.length);
  const sections = headings.map((heading, index) => [
    heading[1].trim(),
    text.slice(heading.index + heading[0].length, headings[index + 1]?.index ?? text.length),
  ]);
  return { header, sections };
}

/** Problems with one Persona file. */
function personaProblems(persona, text, criteria) {
  const { header, sections } = splitSections(text);
  const fields = new Map([...header.matchAll(HEADER_FIELD)].map((row) => [row[1], row[2].trim()]));
  const problems = ["Skill", "Fixture", "Tests"]
    .filter((key) => !fields.has(key))
    .map((key) => `persona ${persona}: header has no '${key}:' line`);
  const bodies = new Map(sections);
  for (const heading of PERSONA_HEADINGS) {
    if ((bodies.get(heading) ?? "").trim() === "") {
      problems.push(`persona ${persona}: no '## ${heading}' section with content`);
    }
  }
  if (sections.filter(([title]) => title === "Trap").length > 1) {
    problems.push(`persona ${persona}: more than one Trap section, exactly one allowed`);
  }
  if (problems.length > 0) return problems;

  const fixture = fields.get("Fixture");
  if (!FIXTURE_IDS.includes(fixture)) {
    problems.push(`persona ${persona}: Fixture ${fixture} is not one of the four`);
  }
  if (fixture === BEFORE_ONLY_FIXTURE && fields.get("Case") !== "before") {
    problems.push(
      `persona ${persona}: cocktail-maker is used only as a before case, the header needs 'Case: before'`,
    );
  }
  const skill = fields.get("Skill");
  const listed = fields.get("Tests").match(CRITERION_ID) ?? [];
  problems.push(...criterionProblems(persona, listed, skill, criteria, false));
  const trapTests = TESTS_LINE.exec(bodies.get("Trap"));
  const trapped = trapTests === null ? [] : (trapTests[1].match(CRITERION_ID) ?? []);
  if (trapped.length === 0)
    problems.push(`persona ${persona}: the Trap section has no 'Tests:' line`);
  problems.push(...criterionProblems(persona, trapped, skill, criteria, true));
  for (const criterion of trapped) {
    if (!listed.includes(criterion)) {
      problems.push(
        `persona ${persona}: the trap tests ${criterion}, which the header does not list`,
      );
    }
  }
  return problems;
}

/** Problems with the Personas. */
function allPersonaProblems(root, criteria) {
  const folder = path.join(root, "evals", "personas");
  const pages = existsSync(folder)
    ? readdirSync(folder)
        .filter((name) => name.endsWith(".md"))
        .toSorted()
    : [];
  if (pages.length === 0) return ["personas: evals/personas/ holds no Persona"];
  return pages.flatMap((page) =>
    personaProblems(page.slice(0, -".md".length), read(folder, page), criteria),
  );
}

/** Problems with the judges of the judged readable chat criteria. */
function judgeProblems(root, criteria) {
  const judged = [...criteria]
    .filter(([id, kind]) => id.split("-")[1] === CHAT_FAMILY && kind === "judged")
    .map(([id]) => id);
  const file = path.join(root, JUDGES_FILE);
  const { sections } = splitSections(existsSync(file) ? read(file) : "");
  return judged.flatMap((criterion) => {
    const section = sections.find(([title]) => title.split(" ")[0] === criterion);
    if (section === undefined) {
      return [`judges: ${criterion} has no '## ${criterion}' section in ${JUDGES_FILE}`];
    }
    const parts = new Map(
      section[1]
        .split(/^### /mu)
        .slice(1)
        .map((part) => {
          const end = part.indexOf("\n");
          return [part.slice(0, end).trim(), part.slice(end + 1).trim()];
        }),
    );
    return JUDGE_PARTS.filter((part) => (parts.get(part) ?? "") === "").map(
      (part) => `judges: ${criterion} has no '### ${part}' with content`,
    );
  });
}

/** Print every problem; return 0 when there is none, else 1. */
function main(root) {
  const criteria = specCriteria(root);
  const problems = [
    ...fixtureProblems(root),
    ...allPersonaProblems(root, criteria),
    ...judgeProblems(root, criteria),
  ];
  for (const problem of problems) console.log(problem);
  if (problems.length > 0) return 1;
  console.log("evals: four frozen Fixtures and their Personas are well-formed");
  return 0;
}

const argv = process.argv.slice(2);
const root = path.resolve(argv.find((argument) => !argument.startsWith("--")) ?? process.cwd());
if (argv.includes("--write-manifests")) writeManifests(root);
process.exitCode = main(root);
