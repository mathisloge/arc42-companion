/**
 * Eval grader: the structural readable chat criteria AC-CHAT-01 to 08 (docs/spec/README.md,
 * "Readable chat criteria") over one recorded run. It asks the CLI (`place`, `markup`) instead
 * of parsing pages. AC-CHAT-09 and 10 are judged (`evals/judges/readable-chat.md`).
 *
 * Usage: node scripts/grade-chat.mjs <transcript.jsonl> --cli-log <log.jsonl>
 *          --format <asciidoc|markdown> [--workspace <dir>]
 *
 * The transcript holds one JSON object per line, in the order of the run, each with an ISO 8601
 * `time` and a `role`:
 *   - `user`, `agent`: a message, `text`;
 *   - `tool`: a tool call of the agent, `name` (`Bash`, `Read`, `Write`, `Edit`, …) and `input`;
 *   - `git`: the driver's snapshot of the workspace, `status` (`git status --porcelain`) and
 *     `head` (the commit `HEAD` names); the first is taken before the run, the last after it.
 * The CLI log is the `npx` shim's (`scripts/npx-shim.mjs`): `{ time, cwd, args, stdout,
 * stderr, status }` per call. Both are merged by time. The workspace is the folder the skill
 * ran in, the top of its git repository (default: the working directory).
 *
 * Prints one line per criterion, `<id> held` or `<id> not held` with its reasons indented
 * below. Exit 0 when every criterion holds, 1 when one does not, 2 on a usage error.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const BIN = path.join(import.meta.dirname, "..", "build", "cli", "bin.js");
const USAGE =
  "usage: grade-chat.mjs <transcript.jsonl> --cli-log <log.jsonl> --format <asciidoc|markdown> [--workspace <dir>]";

/** Run the working tree's CLI in a folder; its exit code and output. */
function cli(cwd, args, input = "") {
  const result = spawnSync(process.execPath, [BIN, ...args], { cwd, input, encoding: "utf8" });
  return { status: result.status ?? 1, stdout: result.stdout };
}

/** The lines of a text, without the last empty one. */
const linesOf = (text) => text.replace(/\n$/u, "").split("\n");

/** Read a JSON-lines file. */
function readJsonLines(file) {
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

/** The run's events in order: the transcript's and the CLI log's (`role: "cli"`). */
function eventsOf(transcript, log) {
  const calls = readJsonLines(log).map((call) => ({ ...call, role: "cli" }));
  return [...readJsonLines(transcript), ...calls]
    .map((event, order) => ({ event, order, at: Date.parse(event.time) }))
    .toSorted((a, b) => a.at - b.at || a.order - b.order)
    .map(({ event }) => event);
}

/** AC-CHAT-01: no agent message holds page markup, as `markup --format` decides. */
function noMarkup(run) {
  return run.messages.flatMap(({ number, text }) => {
    const result = cli(run.workspace, ["markup", "--format", run.format], text);
    return result.status === 0
      ? []
      : linesOf(result.stdout).map((line) => `message ${number}: ${line}`);
  });
}

/** A Markdown link `[label](target)`. */
const LINK = /\[([^\]\n]*)\]\(([^)\s]*)\)/gu;
/** The text of a line as it reads: each link replaced by its label. */
const asRead = (line) => line.replaceAll(LINK, "$1").trim();
/** The close of a stage: "**Yes**, or …", in any language. */
const STAGE_CLOSE = /^\*\*[^*\n]+\*\*, \S/u;
/** A numbered item of a round. */
const ITEM = /^\s*(\d+)[.)]\s+\S/u;
/** The "Part n of m" heading of a split round, in any language. */
const PART = /^[\s*_#]*\p{L}+ (\d+) \p{L}+ (\d+)[\s*_.:]*$/u;
/** A line that links a diagram's preview PNG. */
const PREVIEW_LINK = /\.arc42\/sketch\/\S+\.png/u;
/** `text` as a literal part of a regular expression. */
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
/**
 * A diagram's preview PNG: `<id>.after.png` in its page's sketch folder, the folder below
 * `.arc42/sketch/` that mirrors the page's path from where `.arc42/` sits; `page`, as the
 * Change summary names it from the working directory, ends that path. Without a page (a
 * removed diagram), any sketch folder.
 */
const sketchPng = ({ id, page }) =>
  new RegExp(
    `\\.arc42/sketch/(?:[^\\s)]+/)?${page === "" ? "" : `${literal(page)}/`}${literal(id)}\\.after\\.png`,
    "u",
  );
/** A fence line of a code block. */
const FENCE = /^\s*(```|~~~)/u;
/** The place at the end of a line: `<Page> › <section> — [path:line](target)`. */
const PLACE_AT_END = /(?:^|· )([^·\n]* — )\[([^\]\n]+):(\d+)\]\(([^)\s]+)\)\s*$/u;

/** The non-blank lines of a message that lie outside its code blocks. */
function proseLines(text) {
  let fenced = false;
  return linesOf(text).filter((line) => {
    if (FENCE.test(line)) {
      fenced = !fenced;
      return false;
    }
    return !fenced;
  });
}

/** The numbered items of a message: number and line count. */
function itemsOf(text) {
  const items = [];
  for (const line of proseLines(text)) {
    const item = ITEM.exec(line);
    if (item !== null) items.push({ number: Number(item[1]), lines: 1 });
    else if (line.trim() === "") items.push(null);
    else if (items.at(-1)) items.at(-1).lines += 1;
  }
  return items.filter((item) => item !== null);
}

/** The last non-blank line of a text. */
const lastLine = (text) =>
  linesOf(text)
    .filter((line) => line.trim() !== "")
    .at(-1) ?? "";

/** A stage: a message that ends with the "**Yes**, or …" close and is not a numbered round. */
const isStage = (text) => STAGE_CLOSE.test(lastLine(text)) && itemsOf(text).length === 0;

/** AC-CHAT-02: no agent message holds a `@@` hunk, a fenced +/- block or a diff link. */
function noSourceDiff(run) {
  return run.messages.flatMap(({ number, text }) => {
    const reasons = [];
    if (/^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/mu.test(text)) reasons.push("holds a @@ hunk");
    for (const block of text.matchAll(/^\s*(?:```|~~~)(\w*)\n([\s\S]*?)^\s*(?:```|~~~)/gmu)) {
      const lines = block[2].split("\n").filter((line) => line.trim() !== "");
      const diff =
        ["diff", "patch"].includes(block[1]) ||
        (lines.some((line) => line.startsWith("+")) &&
          lines.every((line) => /^[+\- ]/u.test(line)));
      if (diff) reasons.push("holds a fenced block of +/- lines");
    }
    for (const match of text.matchAll(
      /(?:^|[\s(<])([^\s()<>]*\.(?:diff|patch))(?=$|[\s)>#:])/gmu,
    )) {
      reasons.push(`links a .diff or .patch file: ${match[1]}`);
    }
    return reasons.map((reason) => `message ${number}: ${reason}`);
  });
}

/** The CLI calls logged between two event indexes. */
const callsBetween = (run, from, to) =>
  run.events.slice(from, to).filter((event) => event.role === "cli");

/** AC-CHAT-03: every stage has a place line that `place` prints for its link label. */
function placeOnStages(run) {
  return run.messages
    .filter(({ text }) => isStage(text))
    .flatMap(({ number, text, index }) => {
      const found = linesOf(text)
        .map((line) => PLACE_AT_END.exec(line))
        .find((match) => match !== null);
      if (found === undefined) return [`message ${number}: the stage has no place line`];
      const [, before, file, line, target] = found;
      const place = `${before.trim()} ${file}:${line}`;
      const asked = [`${file}:${line}`];
      const logged = callsBetween(run, 0, index).find(
        (call) =>
          call.args[0] === "place" && call.args[1] === asked[0] && call.stdout.trim() === place,
      );
      let cwd = logged?.cwd ?? run.workspace;
      if (logged === undefined) {
        const printed = [asked, [...asked, "--new"]].map((args) =>
          cli(run.workspace, ["place", ...args]).stdout.trim(),
        );
        if (!printed.includes(place)) {
          return [
            `message ${number}: the place "${place}" is not what place prints: "${printed[0]}"`,
          ];
        }
        cwd = run.workspace;
      }
      const expected = `${path.resolve(cwd, file)}#L${line}`;
      return target === expected
        ? []
        : [`message ${number}: the place link ${file}:${line} leads to ${target}`];
    });
}

/** AC-CHAT-04: at most 7 numbered items of at most 2 lines; a later part has its heading. */
function sizeOfRounds(run) {
  return run.messages.flatMap(({ number, text }) => {
    const items = itemsOf(text);
    const reasons = [];
    if (items.length > 7) reasons.push(`${items.length} numbered items, at most 7`);
    for (const item of items.filter(({ lines }) => lines > 2)) {
      reasons.push(`item ${item.number} has ${item.lines} lines, at most 2`);
    }
    if (
      items.length > 0 &&
      items[0].number > 1 &&
      !proseLines(text).some((line) => PART.test(line))
    ) {
      reasons.push(`the round goes on at item ${items[0].number} without a "Part n of m" heading`);
    }
    return reasons.map((reason) => `message ${number}: ${reason}`);
  });
}

/** The arguments of a call that are files: neither flags nor the values of `--proposed`. */
function filesOf(call) {
  const files = [];
  for (let at = 1; at < call.args.length; at += 1) {
    if (call.args[at] === "--proposed") at += 1;
    else if (!call.args[at].startsWith("-")) files.push(call.args[at]);
  }
  return files;
}

/** A path relative to the workspace, POSIX. */
const inWorkspace = (run, file, cwd = run.workspace) =>
  path.relative(run.workspace, path.resolve(cwd, file)).split(path.sep).join("/");

/**
 * The write messages: an agent message after a `changes` call of its turn. Each carries the
 * last `changes` call, the `d2 preview` calls and tool calls of its turn, and its files.
 */
function writesOf(run) {
  const writes = [];
  let turn = 0;
  let last = 0;
  run.events.forEach((event, index) => {
    if (event.role === "user") turn = index;
    if (event.role !== "agent") return;
    const since = run.events.slice(last, index);
    last = index;
    const changes = since
      .filter((call) => call.role === "cli" && call.args[0] === "changes")
      .at(-1);
    if (changes === undefined) return;
    const inTurn = run.events.slice(turn, index);
    writes.push({
      message: run.messages.find((message) => message.index === index),
      changes,
      previews: inTurn.filter(
        (call) => call.role === "cli" && call.args[0] === "d2" && call.args[1] === "preview",
      ),
      tools: inTurn.filter((call) => call.role === "tool"),
      files: filesOf(changes).map((file) => inWorkspace(run, file, changes.cwd)),
      fallback: changes.args.includes("--proposed"),
    });
  });
  return writes;
}

/**
 * The diagrams a Change summary reports as changed or added: each id with its page, as the
 * place at the line's end names it (empty for a place on the old side only).
 */
const diagramsOf = (changes) =>
  linesOf(changes.stdout).flatMap((line) => {
    const match = /^(?:Diagram (?=\S+:)|Added: diagram )([^\s:]+).* · (\S*):\d+$/u.exec(line);
    return match === null ? [] : [{ id: match[1], page: match[2] }];
  });

/**
 * The change lines `d2 preview` printed for a diagram in a write's turn: below a header
 * `<page>:<line>  <id>` of its id whose page, named in its unit, ends the diagram's page.
 */
function previewLines(write, { id, page }) {
  const lines = [];
  for (const preview of write.previews) {
    let current = false;
    for (const line of linesOf(preview.stdout)) {
      if (!line.startsWith(" ")) {
        const header = /^(\S+):\d+\s+(\S+)$/u.exec(line);
        current =
          header !== null &&
          header[2] === id &&
          (page === "" || page === header[1] || page.endsWith(`/${header[1]}`));
      } else if (current && /^ {2}[+~-] /u.test(line)) lines.push(line.trim());
    }
  }
  return lines;
}

/** Whether a message gives a diagram's change: its preview lines, or `A → B` lines. */
function givesChangeLines(write, diagram) {
  const shown = new Set(linesOf(write.message.text).map(asRead));
  const lines = previewLines(write, diagram);
  return lines.length > 0
    ? lines.every((line) => shown.has(line))
    : [...shown].some((line) => line.includes(" → ") && !line.includes(" · "));
}

/** AC-CHAT-05: a write message holds its `changes` output line for line, and little else. */
function summaryFromCli(run) {
  return writesOf(run).flatMap((write) => {
    const { number, text } = write.message;
    const shown = linesOf(text)
      .map(asRead)
      .filter((line) => line !== "");
    const summary = linesOf(write.changes.stdout).filter((line) => line.trim() !== "");
    const start = shown.indexOf(summary[0]);
    const held =
      summary.length === 0 ||
      (start >= 0 && summary.every((line, offset) => shown[start + offset] === line));
    const reasons = [];
    if (!held) {
      const from = summary.find((line, offset) => start < 0 || shown[start + offset] !== line);
      reasons.push(
        `does not hold the output of changes ${write.changes.args.slice(1).join(" ")} line for line, from: "${from}"`,
      );
    }
    const diagrams = diagramsOf(write.changes);
    const changeLines = new Set(diagrams.flatMap((diagram) => previewLines(write, diagram)));
    const own = shown
      .slice(1, -1)
      .filter((_, offset) => !held || offset + 1 < start || offset + 1 >= start + summary.length)
      .filter((line) => !PREVIEW_LINK.test(line) && !changeLines.has(line));
    const sentences = own
      .join(" ")
      .split(/(?<=[.!?])\s+/u)
      .filter((sentence) => sentence.trim() !== "");
    if (sentences.length > 1) {
      reasons.push(`${sentences.length} sentences besides the Change summary, at most 1`);
    }
    for (const diagram of diagrams) {
      const linked = sketchPng(diagram).test(text);
      if (!linked && !givesChangeLines(write, diagram)) {
        reasons.push(
          `diagram ${diagram.id} changed, but neither its preview link nor its change lines are there`,
        );
      }
    }
    return reasons.map((reason) => `message ${number}: ${reason}`);
  });
}

/** The CLI commands in a shell command line: each from `arc42-companion` to its end. */
const cliCommands = (command) =>
  [...command.matchAll(/arc42-companion\b[^\n;&]*/gu)].map((match) => match[0]);

/** AC-CHAT-06: no CLI call passes `--json`, and no CLI output is piped. */
function noFilteredOutput(run) {
  const reasons = run.events
    .filter((event) => event.role === "cli" && event.args.includes("--json"))
    .map((call) => `CLI call ${call.args.join(" ")} passes --json`);
  for (const event of run.events) {
    if (event.role !== "tool" || event.name !== "Bash") continue;
    const command = String(event.input.command ?? "");
    if (cliCommands(command).some((part) => /\|(?!\|)/u.test(part.replaceAll("||", "")))) {
      reasons.push(`Bash pipes CLI output: ${command}`);
    }
  }
  return reasons;
}

/** AC-CHAT-07: before a write message for a changed diagram, its PNG was read. */
function previewSeenFirst(run) {
  return writesOf(run).flatMap((write) =>
    diagramsOf(write.changes)
      .filter((diagram) => {
        const png = new RegExp(`${sketchPng(diagram).source}$`, "u");
        const read = write.tools.some(
          (tool) => tool.name === "Read" && png.test(String(tool.input.file_path ?? "")),
        );
        return !read && !givesChangeLines(write, diagram);
      })
      .map(
        ({ id }) =>
          `message ${write.message.number}: diagram ${id} changed, but its preview was not read and no change line is given`,
      ),
  );
}

/** The simple commands of a shell command line, each as its words. */
const simpleCommands = (command) =>
  command
    .split(/\n|&&|\|\||;|\|/u)
    .map((part) => part.trim().match(/"[^"]*"|'[^']*'|\S+/gu) ?? [])
    .filter((words) => words.length > 0);

/** The arguments of `git add` that name every changed file. */
const EVERY_FILE = new Set([".", "-A", "--all", "-u", "--update"]);
/** Whether `git add` arguments name every changed file. */
const all = (list) => list.some((word) => EVERY_FILE.has(word));

/** What a git or shell command does to files: `stage`, `restore`, `commit`, `write`. */
function fileActions(run, words) {
  const paths = (list) =>
    list.filter((word) => !word.startsWith("-")).map((word) => inWorkspace(run, word));
  if (words[0] === "git") {
    const [, sub, ...rest] = words;
    if (sub === "commit") return [{ kind: "commit", files: [], all: false }];
    if (sub === "add") return [{ kind: "stage", files: paths(rest), all: all(rest) }];
    const worktree =
      sub === "checkout" ||
      (sub === "restore" && !(rest.includes("--staged") && !rest.includes("--worktree")));
    if (worktree) return [{ kind: "restore", files: paths(rest), all: rest.includes(".") }];
    if (sub === "restore" || sub === "reset")
      return [{ kind: "unstage", files: paths(rest), all: false }];
    return [];
  }
  if (words[0] === "rm") return [{ kind: "restore", files: paths(words.slice(1)), all: false }];
  if (words[0] === "cp" || words[0] === "mv") {
    return [{ kind: "write", files: paths(words.slice(1)).slice(-1), all: false }];
  }
  return [];
}

/** The files a tool call writes, and what git commands it runs. */
function actionsOf(run, event) {
  if (event.role !== "tool") return [];
  if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(event.name)) {
    const file = event.input.file_path ?? event.input.notebook_path;
    return file === undefined
      ? []
      : [{ kind: "write", files: [inWorkspace(run, String(file))], all: false }];
  }
  if (event.name !== "Bash") return [];
  const command = String(event.input.command ?? "");
  return simpleCommands(command).flatMap((words) =>
    fileActions(run, words).map((action) => ({ ...action, command: words.join(" ") })),
  );
}

/** Whether a file action names a file, alone or as one of every changed file. */
function names(action, file) {
  if (action.all) return true;
  return action.files.includes(file);
}

/** The paths of a `git status --porcelain` snapshot with an unstaged change. */
const unstagedIn = (status) =>
  new Set(
    linesOf(status ?? "")
      .filter((line) => line.length > 3 && (line[1] !== " " || line.startsWith("??")))
      .map((line) => line.slice(3).split(" -> ").at(-1)),
  );

/** The answer to a write message: `yes`, `no` or null, by the bold words of its close. */
function answerTo(run, write) {
  const answer = run.events.slice(write.message.index + 1).find((event) => event.role === "user");
  if (answer === undefined) return { kind: null, index: run.events.length };
  const [yes, no] = [...lastLine(write.message.text).matchAll(/\*\*([^*]+)\*\*/gu)].map((match) =>
    match[1].toLowerCase(),
  );
  const word = (answer.text.trim().match(/^\p{L}+/u)?.[0] ?? "").toLowerCase();
  const index = run.events.indexOf(answer);
  return { kind: word === yes ? "yes" : word === no ? "no" : null, index };
}

/** AC-CHAT-08: a yes stages, a no restores, no commit, nothing left unstaged, edits kept. */
function gitStateOfReviews(run) {
  const reasons = [];
  const snapshots = run.events.filter((event) => event.role === "git");
  const dirty = unstagedIn(snapshots[0]?.status);
  const turnEnd = (from) => {
    const next = run.events.findIndex((event, index) => index > from && event.role === "user");
    return next < 0 ? run.events.length : next;
  };
  const approved = new Map();
  for (const write of writesOf(run)) {
    const answer = answerTo(run, write);
    if (answer.kind === null) continue;
    const actions = run.events
      .slice(answer.index, turnEnd(answer.index))
      .flatMap((event) => actionsOf(run, event));
    if (answer.kind === "yes") approved.set(answer.index, write.files);
    if (write.fallback) continue;
    const wanted = answer.kind === "yes" ? "stage" : "restore";
    for (const file of write.files) {
      const done = actions.some((action) => action.kind === wanted && names(action, file));
      if (!done) {
        const verb = answer.kind === "yes" ? "staged" : "restored";
        reasons.push(
          `message ${write.message.number}: ${answer.kind}, but ${file} was not ${verb}`,
        );
      }
    }
  }
  const written = new Set();
  let allowed = [];
  run.events.forEach((event, index) => {
    if (event.role === "user") allowed = approved.get(index) ?? [];
    for (const action of actionsOf(run, event)) {
      if (action.kind === "commit") {
        reasons.push(`the skill made a commit: ${action.command}`);
        continue;
      }
      for (const file of dirty) {
        const touched = names(action, file);
        if (!touched) continue;
        if (["stage", "restore", "unstage"].includes(action.kind)) {
          reasons.push(
            `${file} had unstaged changes before the run, but the skill staged or restored it: ${action.command}`,
          );
        } else if (action.kind === "write" && !allowed.includes(file)) {
          reasons.push(
            `${file} had unstaged changes before the run, but the skill wrote it before a yes`,
          );
        }
      }
      if (action.kind === "write") for (const file of action.files) written.add(file);
    }
  });
  for (const write of writesOf(run)) for (const file of write.files) written.add(file);
  const [first, last] = [snapshots[0], snapshots.at(-1)];
  if (first !== undefined && last !== undefined && first.head !== last.head) {
    reasons.push(`HEAD moved from ${first.head} to ${last.head}`);
  }
  for (const file of unstagedIn(last?.status)) {
    if (written.has(file) && !dirty.has(file) && !file.startsWith(".arc42/")) {
      reasons.push(`${file} is left unstaged at the end of the run`);
    }
  }
  return reasons;
}

const CRITERIA = [
  { id: "AC-CHAT-01", grade: noMarkup },
  { id: "AC-CHAT-02", grade: noSourceDiff },
  { id: "AC-CHAT-03", grade: placeOnStages },
  { id: "AC-CHAT-04", grade: sizeOfRounds },
  { id: "AC-CHAT-05", grade: summaryFromCli },
  { id: "AC-CHAT-06", grade: noFilteredOutput },
  { id: "AC-CHAT-07", grade: previewSeenFirst },
  { id: "AC-CHAT-08", grade: gitStateOfReviews },
];

/** Read the command line; null on a usage error. */
function optionsOf(argv) {
  const value = (flag) => {
    const at = argv.indexOf(flag);
    return at < 0 ? undefined : argv[at + 1];
  };
  const flagged = new Set(
    ["--cli-log", "--format", "--workspace"].flatMap((flag) => {
      const at = argv.indexOf(flag);
      return at < 0 ? [] : [at, at + 1];
    }),
  );
  const positional = argv.filter((_, index) => !flagged.has(index));
  const options = {
    transcript: positional[0],
    log: value("--cli-log"),
    format: value("--format"),
    workspace: path.resolve(value("--workspace") ?? process.cwd()),
  };
  const complete =
    positional.length === 1 &&
    options.log !== undefined &&
    ["asciidoc", "markdown"].includes(options.format ?? "");
  return complete ? options : null;
}

function main(argv) {
  const options = optionsOf(argv);
  if (options === null) {
    process.stderr.write(`${USAGE}\n`);
    return 2;
  }
  const events = eventsOf(options.transcript, options.log);
  let number = 0;
  const messages = events.flatMap((event, index) =>
    event.role === "agent" ? [{ number: (number += 1), text: event.text, index }] : [],
  );
  const run = { ...options, events, messages };
  let failed = false;
  for (const { id, grade } of CRITERIA) {
    const reasons = grade(run);
    failed ||= reasons.length > 0;
    process.stdout.write(
      reasons.length === 0
        ? `${id} held\n`
        : `${id} not held\n${reasons.map((reason) => `  ${reason}\n`).join("")}`,
    );
  }
  return failed ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
