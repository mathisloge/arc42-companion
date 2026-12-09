/**
 * Local check AC-CHAT-11 (docs/spec/README.md, Readable chat criteria): the skill text holds
 * the rules of a readable chat.
 *
 * - Every Refinement order in a skill's `SKILL.md` or its own reference files
 *   (`skills/<name>/references/*.md`) has one question line per stage. A Refinement order is
 *   a table with a `Stage` column, whose `Question` column holds each stage's question, or
 *   the numbered list under a heading or a `**Refinement order**` line that names it, where
 *   each item holds exactly one `Question: "…?"`.
 * - A skill whose `SKILL.md` follows "Refine one Entry at a time" holds at least one.
 * - No skill or shared reference says "show the full diff" (ADR 0026: a write is reviewed
 *   unstaged, through its Change summary).
 *
 * Usage: node scripts/check-skill-text.mjs [repo-root]
 * Exit 0 when the skill text holds the rules, 1 otherwise.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, ".."));

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const FULL_DIFF = /\bshow(?:s|n|ing)?\s+(?:the\s+|a\s+)?full\s+diff/iu;
const QUESTION = /Question:\s*"[^"]*\?"/gu;
const QUOTED_QUESTION = /"[^"]*\?"/u;
const HEADING = /^#{1,6}\s/u;
const ITEM = /^(\d+)\.\s+(.*)$/u;
const TABLE_ROW = /^\s*\|/u;

/** @param {string} file The repository-relative form of a path. */
const relative = (file) => path.relative(root, file).split(path.sep).join("/");

/** Every Markdown file under a folder, sorted. */
function markdownUnder(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".md"))
    .map((name) => path.join(folder, name))
    .toSorted(byText);
}

/** The skill folders: folders under `skills/` that hold a `SKILL.md`. */
function skillFolders() {
  return readdirSync(path.join(root, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, "skills", entry.name))
    .filter((folder) => existsSync(path.join(folder, "SKILL.md")))
    .toSorted(byText);
}

/** A skill's own text: its `SKILL.md` and the files directly in its `references/`. */
function ownFiles(folder) {
  const references = path.join(folder, "references");
  const own = existsSync(references)
    ? readdirSync(references, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
        .map((entry) => path.join(references, entry.name))
        .toSorted(byText)
    : [];
  return [path.join(folder, "SKILL.md"), ...own];
}

/** @param {string} line The cells of a table row, trimmed. */
const cells = (line) =>
  line
    .trim()
    .replace(/^\|/u, "")
    .replace(/\|$/u, "")
    .split("|")
    .map((cell) => cell.trim());

/** @param {string} cell A cell or item's text without emphasis. */
const plain = (cell) => cell.replaceAll("*", "").trim();

/** The stage name of a list item: its bold lead, else its first words. */
function stageName(text) {
  const bold = /^\*\*([^*]+)\*\*/u.exec(text);
  const name = bold ? bold[1] : text.split(/[:.,]/u)[0];
  return name.replace(/[:.]$/u, "").trim();
}

/**
 * The Refinement orders of one file, each as its stages: `{ name, line, questions }` (line is
 * 1-based), or a problem line for a stage table without a Question column.
 * @param {string[]} lines
 */
function ordersOf(lines) {
  /** @type {{ stages: { name: string, line: number, questions: number }[], problem?: { line: number, text: string } }[]} */
  const orders = [];
  const tableAt = new Set();

  // Tables with a Stage column.
  for (let i = 0; i < lines.length; i += 1) {
    if (!TABLE_ROW.test(lines[i]) || (i > 0 && TABLE_ROW.test(lines[i - 1]))) continue;
    const header = cells(lines[i]).map(plain);
    const stage = header.indexOf("Stage");
    if (stage < 0) continue;
    tableAt.add(i);
    const question = header.indexOf("Question");
    if (question < 0) {
      orders.push({
        stages: [],
        problem: { line: i + 1, text: "Refinement order table has no Question column" },
      });
      continue;
    }
    const stages = [];
    for (let j = i + 2; j < lines.length && TABLE_ROW.test(lines[j]); j += 1) {
      const row = cells(lines[j]);
      stages.push({
        name: plain(row[stage] ?? ""),
        line: j + 1,
        questions: QUOTED_QUESTION.test(row[question] ?? "") ? 1 : 0,
      });
    }
    orders.push({ stages });
  }

  // Numbered lists under a heading or a `**Refinement order**` line.
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const opens =
      (HEADING.test(line) && /Refinement order/u.test(line)) ||
      (!HEADING.test(line) && !ITEM.test(line) && /\*\*Refinement order\*\*/u.test(line));
    if (!opens) continue;
    // The first list or table after it, before the next heading.
    let j = i + 1;
    while (j < lines.length && !HEADING.test(lines[j])) {
      if (ITEM.test(lines[j]) || TABLE_ROW.test(lines[j])) break;
      j += 1;
    }
    if (j >= lines.length || HEADING.test(lines[j]) || tableAt.has(j) || !ITEM.test(lines[j])) {
      continue;
    }
    const stages = [];
    let current;
    for (; j < lines.length; j += 1) {
      const text = lines[j];
      const item = ITEM.exec(text);
      if (item) {
        current = { name: stageName(item[2]), line: j + 1, questions: 0 };
        stages.push(current);
      } else if (text.trim() !== "" && !/^\s/u.test(text)) break;
      current.questions += (text.match(QUESTION) ?? []).length;
    }
    orders.push({ stages });
  }
  return orders;
}

const problems = [];
let orderCount = 0;
let stageCount = 0;
let skillCount = 0;

for (const file of [
  ...markdownUnder(path.join(root, "skills")),
  ...markdownUnder(path.join(root, "shared")),
]) {
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, index) => {
      if (FULL_DIFF.test(line))
        problems.push(`${relative(file)}:${index + 1}: says "show the full diff"`);
    });
}

for (const folder of skillFolders()) {
  skillCount += 1;
  let found = 0;
  for (const file of ownFiles(folder)) {
    for (const order of ordersOf(readFileSync(file, "utf8").split("\n"))) {
      found += 1;
      if (order.problem) {
        problems.push(`${relative(file)}:${order.problem.line}: ${order.problem.text}`);
        continue;
      }
      for (const stage of order.stages) {
        stageCount += 1;
        if (stage.questions === 0) {
          problems.push(
            `${relative(file)}:${stage.line}: stage ${stage.name} has no question line`,
          );
        } else if (stage.questions > 1) {
          problems.push(
            `${relative(file)}:${stage.line}: stage ${stage.name} has ${stage.questions} question lines`,
          );
        }
      }
    }
  }
  orderCount += found;
  const skillText = readFileSync(path.join(folder, "SKILL.md"), "utf8");
  if (found === 0 && skillText.includes("Refine one Entry at a time")) {
    problems.push(
      `${relative(path.join(folder, "SKILL.md"))}: refines Entries but holds no Refinement order`,
    );
  }
}

if (problems.length > 0) {
  for (const problem of problems.toSorted(byText)) console.log(problem);
  console.log(
    `${problems.length} problems in the skill text: one question line per stage, and a write is reviewed, never shown as a full diff (AC-CHAT-11)`,
  );
  process.exit(1);
}
console.log(
  `skill text: ${orderCount} Refinement orders with ${stageCount} stages in ${skillCount} skills checked`,
);
