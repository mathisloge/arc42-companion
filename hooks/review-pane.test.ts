/**
 * The review-pane mod (ADR 0026, ADR 0027), through `claude plugin test`: offline, no model.
 * The hooks here stand for the engine. They answer the mod's CLI calls with what the built CLI
 * prints for the fixture's write (`review-pane.fixture.ts`, held to the CLI by
 * `tests/hooks/review-pane-fixture.test.ts`) and record the git calls, removals and prompts.
 */
import type { On } from "claude-code";
import { expect, test, type Engine as TestEngine } from "claude-code/testing";

import { FILES, REPORT } from "./review-pane.fixture";

const PLUGIN = "arc42-companion";
const TOOL = `mcp__${PLUGIN}__review_write`;
const VERSION = "0.1.0-dev.40";
const CWD = "/repo";

const PANE = {
  plugin: PLUGIN,
  component: "Pane",
  requestId: "review-write",
  props: {
    title: "Write review",
    isFocused: false,
    bodyColumns: 80,
    placement: "dock",
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const;

/** The surfaces that draw the pane. */
const PANE_SURFACES = ["vscode", "desktop", "mobile"] as const;

const [CONTEXT = "", BLOCKS = "", GLOSSARY = ""] = FILES;
const CHANGE_LINE = "+ Treasurer → Mail service: send receipts";
/** A place on the old side. */
const old = (line: number) => ({ line, side: "old" });
/** The button that opens the changed diagram's card. */
const DIAGRAM_TOGGLE = `show:${CONTEXT}:diagram:15`;

type Engine = {
  argvs: string[][];
  removed: string[];
  prompts: string[];
  opened: string[];
};

/** A process result with `stdout`. */
const ran = (stdout: string, exitCode = 0) => ({
  value: { exitCode, stdout, stderr: "", isStdoutTruncated: false, isStderrTruncated: false },
});

/**
 * Hooks that stand for the engine: a session drawn on `surfaces`, the CLI on `npx` at the
 * plugin's version, a git that tracks `tracked`, two SVG files of the diagram, and records of
 * what the mod did; `changes --json --preview` prints `report`.
 */
function engine(
  on: On,
  options: { tracked?: readonly string[]; report?: string; surfaces?: readonly string[] } = {},
): Engine {
  const { tracked = FILES, report = REPORT, surfaces = ["vscode"] } = options;
  const seen: Engine = { argvs: [], removed: [], prompts: [], opened: [] };
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  on("session.cwd", () => ({ value: CWD }));
  on("session.surfaces", () => ({ value: surfaces }));
  on("tool.register", (_, e) => ({ value: { tool: `mcp__${PLUGIN}__${e.name}` } }));
  on("ui.open", (_, e) => {
    seen.opened.push(e.id);
    return { value: { isPlaced: true } };
  });
  on("ui.close", () => ({ value: undefined }));
  on("prompt.submit", (_, e) => {
    seen.prompts.push(e.text);
    return { text: e.text };
  });
  on("fs.remove", (_, e) => {
    seen.removed.push(e.path);
    return { value: undefined };
  });
  on("fs.read", (_, e) => {
    if (e.path.endsWith(".claude-plugin/plugin.json")) {
      return { value: JSON.stringify({ name: PLUGIN, version: VERSION }) };
    }
    if (e.path.endsWith(".after.svg")) return { value: '<svg viewBox="0 0 738 700"></svg>' };
    if (e.path.endsWith(".before.svg")) return { value: '<svg viewBox="0 0 631 736"></svg>' };
    return { deny: `no file ${e.path}` };
  });
  on("process.run", (_, e) => {
    const argv = [...e.argv];
    seen.argvs.push(argv);
    if (argv[0] === "git") {
      if (argv[1] === "ls-files") {
        return ran("", tracked.includes(argv.at(-1) ?? "") ? 0 : 1);
      }
      return ran("");
    }
    const cli = argv.slice(3);
    if (cli[0] === "--version") return ran(`${VERSION}\n`);
    if (cli[0] === "changes" && cli.at(-2) === "--json" && cli.at(-1) === "--preview") {
      return ran(report);
    }
    return ran("", 2);
  });
  return seen;
}

async function review($: TestEngine, surface: string = "vscode") {
  await $.session.start({ cwd: CWD, surface, isInteractive: true });
  return $.tool.call({ tool: TOOL, paths: [...FILES] });
}

/** The report with `change` applied to its parsed JSON. */
function reportWith(change: (report: { files: Record<string, unknown>[] }) => void): string {
  const report = JSON.parse(REPORT) as { files: Record<string, unknown>[] };
  change(report);
  return `${JSON.stringify(report, null, 2)}\n`;
}

/** Every string a found element's children hold, nested elements included, in order. */
function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (typeof node !== "object" || node === null) return "";
  const { children } = node as { children?: unknown };
  return Array.isArray(children) ? children.map(textOf).join("") : "";
}

test("in the terminal review_write opens no pane, runs nothing and returns at once", async ($, on) => {
  const seen = engine(on, { surfaces: ["terminal"] });

  const answer = await review($, "terminal");

  // A tool registered without an output schema answers with a string (#38).
  expect(answer.result).toBe("No review pane in the terminal: take the answer in chat.");
  expect(seen.argvs).toEqual([]);
  expect(seen.opened).toEqual([]);
});

test("review_write runs one `changes --json --preview` and opens the pane", async ($, on) => {
  const seen = engine(on);

  const answer = await review($);

  expect(answer.result).toBe(
    "The review pane shows the write. The user answers with its buttons or in the chat.",
  );
  const cli = seen.argvs.filter((argv) => argv[0] === "npx" && argv[3] !== "--version");
  expect(cli).toEqual([
    ["npx", "--yes", `arc42-companion@${VERSION}`, "changes", ...FILES, "--json", "--preview"],
  ]);
  expect(seen.opened).toEqual(["review-write"]);
});

test("the files and their counts lines sit on top, then Yes and No, then the cards", async ($, on) => {
  engine(on);
  await review($);

  for (const surface of PANE_SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const all = await ui.findAll({});
    const at = (query: (found: (typeof all)[number]) => boolean) => all.findIndex(query);
    const texts = all.filter((found) => found.type === "Text").map((found) => found.text);
    const counts = at((found) => found.type === "Text" && found.text === "1 diagram changed");
    const yes = at((found) => found.key === "yes");
    const no = at((found) => found.key === "no");
    const card = at((found) => found.key === `${GLOSSARY}:changed:8`);

    expect(texts).toContain(CONTEXT);
    expect(texts).toContain("1 added · 1 changed · section text changed");
    expect(texts).toContain("1 changed · 1 renamed · 1 removed");
    expect(all[yes]?.text).toBe("Yes, stage it");
    expect(all[no]?.text).toBe("No, undo it");
    expect(counts).toBeGreaterThan(-1);
    expect(counts).toBeLessThan(yes);
    expect(yes).toBeLessThan(no);
    expect(no).toBeLessThan(card);
    await ui.unmount();
  }
});

test("each Entry is a card with its badge, its place once as a link and its child cards", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const booking = await ui.find({ key: `${BLOCKS}:changed:58` });
  const lock = await ui.find({ key: `${BLOCKS}:added:66` });
  const renamed = await ui.find({ key: `${GLOSSARY}:renamed:7` });

  expect(booking?.props.borderStyle).toBeDefined();
  expect(textOf(booking)).toContain("Changed");
  expect(textOf(booking)).toContain("Building block Booking");
  // The child Entry's card sits inside its parent's card.
  expect(textOf(booking)).toContain("Building block Slot lock");
  expect(textOf(lock)).toContain("Added");
  expect(textOf(lock)).toContain("Holds a slot for one member while the card is charged.");
  expect(textOf(renamed)).toContain("Renamed");
  expect(textOf(renamed)).toContain("was term-court");
  expect(textOf(renamed)).toContain("Glossary term Playing court");

  const links = (await ui.findAll({ type: "Markdown" })).map((found) => found.props.text);
  expect(links).toContain(`[${BLOCKS}:58](file://${CWD}/${BLOCKS}#L58)`);
  expect(links.filter((link) => String(link).includes(`${BLOCKS}:58]`))).toHaveLength(1);
  await ui.unmount();
});

test("a changed field shows its words with the add and del segments highlighted", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const slot = await ui.find({ key: `${GLOSSARY}:changed:8` });
  const texts = await ui.findAll({ type: "Text" });
  const segment = (text: string) => texts.find((found) => found.text === text);

  expect(textOf(slot)).toContain("Definition: A bookable period of 60 45 minutes on one court.");
  expect(segment("45")?.props.backgroundColor).toBe("diffAddedWord");
  expect(segment("60")?.props.backgroundColor).toBe("diffRemovedWord");
  expect(segment("60")?.props.strikethrough).toBe(true);
  expect(segment("minutes on one court.")?.props.backgroundColor).toBeUndefined();
  await ui.unmount();
});

test("a section-text card shows the old and the new unit", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const text = textOf(await ui.find({ key: `${BLOCKS}:section_text:47` }));

  expect(text).toContain("Section text: Building Block View");
  expect(text).toContain("neither may slow down or block a booking.");
  expect(text).toContain("neither may block a booking.");
  await ui.unmount();
});

test("a removed Entry starts with its content collapsed, its name and old place shown", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const card = () => ui.find({ key: `${GLOSSARY}:removed:8` });

  expect(textOf(await card())).toContain("Removed");
  expect(textOf(await card())).toContain("Glossary term Schedule");
  expect(textOf(await card())).toContain(":8");
  expect(textOf(await card())).not.toContain(
    "The page that shows every court and its free and taken slots for one day.",
  );
  await ui.press({ key: `show:${GLOSSARY}:removed:8` });
  expect(textOf(await card())).toContain(
    "The page that shows every court and its free and taken slots for one day.",
  );
  expect(
    (await ui.findAll({ type: "Markdown" })).filter((found) =>
      String(found.props.text).startsWith("[:8]"),
    ),
  ).toEqual([]);
  await ui.unmount();
});

test("removed and template text start collapsed; Removed or reworded is always open", async ($, on) => {
  const report = reportWith((parsed) => {
    const file = parsed.files[1] as { items: { kind: string; units?: unknown[] }[] };
    file.items[0]?.units?.push(
      {
        kind: "removed",
        headline: "Removed: A paragraph the write took out.",
        badge: "removed",
        place: old(50),
        collapsed: true,
        text: "A paragraph the write took out.",
      },
      {
        kind: "template",
        headline: "Removed: template text (2 paragraphs)",
        badge: "template text removed",
        place: old(52),
        collapsed: true,
        paragraphs: ["Content: what this section holds.", "Motivation: why it matters."],
      },
    );
    (parsed.files[1] as { reworded_title: string }).reworded_title = "Removed or reworded";
    (parsed.files[1] as { reworded: unknown[] }).reworded = [
      {
        id: null,
        text: "Booking owns the schedule.",
        headline: "Booking owns the schedule.",
        place: old(53),
      },
    ];
  });
  engine(on, { report });
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const shown = async () => textOf(await ui.drawn());

  expect(await shown()).toContain("Removed or reworded");
  expect(await shown()).toContain("Booking owns the schedule.");
  expect(await shown()).not.toContain("A paragraph the write took out.");
  expect(await shown()).not.toContain("2 paragraphs");
  expect(await shown()).toContain("template text removed");
  await ui.press({ key: `show:${BLOCKS}:section_text:47:removed:50` });
  await ui.press({ key: `show:${BLOCKS}:section_text:47:template:52` });
  expect(await shown()).toContain("A paragraph the write took out.");
  expect(await shown()).toContain("template text (2 paragraphs)");
  expect(await shown()).toContain("Motivation: why it matters.");
  // Old-side places are plain text, never a link into the file as it is now.
  const links = (await ui.findAll({ type: "Markdown" })).map((found) => String(found.props.text));
  expect(links.filter((link) => /:(?:50|52|53)\]/u.test(link))).toEqual([]);
  await ui.unmount();
});

test("a diagram starts collapsed, then shows After before Before at one scale", async ($, on) => {
  engine(on);
  await review($);

  for (const surface of PANE_SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    expect(await ui.findAll({ type: "Svg" })).toEqual([]);
    await ui.press({ key: DIAGRAM_TOGGLE });
    const svgs = await ui.findAll({ type: "Svg" });

    // The sketches carry the captions the JSON gives them.
    expect(textOf(await ui.drawn())).toContain("After: context-court-booking");
    expect(textOf(await ui.drawn())).toContain("Before: context-court-booking");
    expect(svgs.map((svg) => String(svg.props.source).includes("738"))).toEqual([true, false]);
    // One scale: the wider (After, 738) at the fixed width, Before by the same factor.
    expect(svgs.map((svg) => svg.props.width)).toEqual([640, Math.round((631 * 640) / 738)]);
    expect(svgs.map((svg) => svg.props.alt)).toEqual([CHANGE_LINE, CHANGE_LINE]);
    await ui.press({ key: DIAGRAM_TOGGLE });
    expect(await ui.findAll({ type: "Svg" })).toEqual([]);
    await ui.unmount();
  }
});

test("a removed diagram shows the JSON's headline and its old place, never a link", async ($, on) => {
  const report = reportWith((parsed) => {
    const [item] = (parsed.files[0] as { items: Record<string, unknown>[] }).items;
    if (item === undefined) throw new Error("the fixture has no diagram item");
    Object.assign(item, {
      headline: "Diagram context-court-booking: 0 edges added, 3 removed",
      badge: "diagram removed",
      place: { line: 15, side: "old" },
      change: "removed",
      edges_added: 0,
      edges_removed: 3,
    });
    delete item.preview;
    delete item.captions;
  });
  engine(on, { report });
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const card = await ui.find({ key: `${CONTEXT}:diagram:15` });

  expect(textOf(card)).toContain("diagram removed");
  expect(textOf(card)).toContain("Diagram context-court-booking: 0 edges added, 3 removed");
  expect(textOf(card)).toContain(":15");
  const links = (await ui.findAll({ type: "Markdown" })).map((found) => String(found.props.text));
  expect(links.filter((link) => link.includes(`${CONTEXT}:15`))).toEqual([]);
  await ui.unmount();
});

test("a diagram the CLI could not render shows the JSON's reason and its change lines", async ($, on) => {
  const unrendered = REPORT.replaceAll(/"(?:svg_before|svg_after|png)": "[^"]*"/gu, (found) =>
    found.replace(/"[^"]*"$/u, "null"),
  )
    .replace('"rendered": true', '"rendered": false')
    .replace('"not_rendered": null', '"not_rendered": "Not rendered: it includes other files"');
  engine(on, { report: unrendered });
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await ui.press({ key: DIAGRAM_TOGGLE });

  expect(await ui.findAll({ type: "Svg" })).toEqual([]);
  expect(
    (await ui.findAll({ type: "Text", text: "Not rendered: it includes other files" })).length,
  ).toBe(1);
  expect(
    (await ui.findAll({ type: "Text", text: CHANGE_LINE })).map((found) => found.text),
  ).toEqual([CHANGE_LINE]);
  await ui.unmount();
});

test("without image support the diagram shows its change lines as alt text", async ($, on) => {
  engine(on, { surfaces: ["terminal", "desktop"] });
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await ui.press({ key: DIAGRAM_TOGGLE });
  const alts = await ui.findAll({ type: "Text", text: CHANGE_LINE });

  expect(await ui.findAll({ type: "Svg" })).toEqual([]);
  expect(alts.map((alt) => alt.text)).toEqual([CHANGE_LINE, CHANGE_LINE]);
  await ui.unmount();
});

test("Yes runs `git add` on every file and starts the next turn", async ($, on) => {
  const seen = engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await ui.press({ key: "yes" });
  await ui.unmount();

  expect(seen.argvs.filter((argv) => argv[0] === "git")).toEqual([["git", "add", "--", ...FILES]]);
  expect(seen.removed).toEqual([]);
  expect(seen.prompts).toEqual(["Staged."]);
});

test("No runs `git restore` on tracked files, deletes new ones and asks what to change", async ($, on) => {
  const seen = engine(on, { tracked: [CONTEXT, BLOCKS] });
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await ui.press({ key: "no" });
  await ui.unmount();

  expect(seen.argvs.filter((argv) => argv[0] === "git" && argv[1] !== "ls-files")).toEqual([
    ["git", "restore", "--", CONTEXT, BLOCKS],
  ]);
  // `$.fs` resolves a relative path against the working directory, as git does.
  expect(seen.removed).toHaveLength(1);
  expect(seen.removed[0]?.endsWith(`/${GLOSSARY}`)).toBe(true);
  expect(seen.prompts).toEqual(["Undone. What should change?"]);
});
