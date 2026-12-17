/**
 * The review-pane mod (ADR 0026, ADR 0027, ADR 0028), through `claude plugin test`: offline,
 * no model. The view's layout is tested through `run` (each `changes` case's expected
 * `--json`); these tests keep the pane's drawing and interaction. The hooks here stand for the
 * engine. They answer the mod's CLI calls with what the built CLI prints for the fixture's
 * write (`review-pane.fixture.ts`, held to the CLI by `tests/hooks/review-pane-fixture.test.ts`)
 * and record the git calls, removals, prompts and toasts.
 */
import type { On } from "claude-code";
import { expect, test, type Engine as TestEngine } from "claude-code/testing";

import { FILES, REPORT } from "./review-pane.fixture";

const PLUGIN = "arc42-companion";
const TOOL = `mcp__${PLUGIN}__review_write`;
const VERSION = "0.1.0-dev.40";
const CWD = "/repo";
const FAILED = "The review pane could not open; review the write in the chat.";

const PANE = {
  plugin: PLUGIN,
  component: "Pane",
  requestId: "review-write",
  props: {
    title: "Review of this write",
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
/** The cards of the fixture's view, by their keys. */
const DIAGRAM = "0.0";
const BOOKING = "1.1";
const SLOT_LOCK = "1.1.0";
const PLAYING_COURT = "2.0";
const SCHEDULE = "2.1";
const SLOT = "2.2";

type Engine = {
  argvs: string[][];
  removed: string[];
  prompts: string[];
  opened: { id: string; title: string }[];
  closed: number;
  toasts: string[];
};

/** A process result with `stdout`. */
const ran = (stdout: string, exitCode = 0) => ({
  value: { exitCode, stdout, stderr: "", isStdoutTruncated: false, isStderrTruncated: false },
});

/**
 * Hooks that stand for the engine: a session drawn on `surfaces`, a plugin root without a
 * build and with the `manifest` given, the CLI on `npx` at the plugin's version while
 * `npx.up`, a git that tracks `tracked`, and records of what the mod did; `changes --json
 * --preview` prints `report` and exits `changesExit`.
 */
function engine(
  on: On,
  options: {
    tracked?: readonly string[];
    report?: string;
    surfaces?: readonly string[];
    changesExit?: number;
    manifest?: string;
    npx?: { up: boolean };
  } = {},
): Engine {
  const { tracked = FILES, report = REPORT, surfaces = ["vscode"], changesExit = 0 } = options;
  const { manifest = JSON.stringify({ name: PLUGIN, version: VERSION }), npx = { up: true } } =
    options;
  const seen: Engine = { argvs: [], removed: [], prompts: [], opened: [], closed: 0, toasts: [] };
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  on("session.cwd", () => ({ value: CWD }));
  on("session.surfaces", () => ({ value: surfaces }));
  on("tool.register", (_, e) => ({ value: { tool: `mcp__${PLUGIN}__${e.name}` } }));
  on("ui.open", (_, e) => {
    seen.opened.push({ id: e.id, title: e.title });
    return { value: { isPlaced: true } };
  });
  on("ui.close", () => {
    seen.closed += 1;
    return { value: undefined };
  });
  on("ui.toast", (_, e) => {
    seen.toasts.push(e.text);
    return { value: undefined };
  });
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
      return { value: manifest };
    }
    return { deny: `no file ${e.path}` };
  });
  on("fs.exists", () => ({ value: false }));
  on("process.run", (_, e) => {
    const argv = [...e.argv];
    seen.argvs.push(argv);
    if (argv[0] === "git") {
      if (argv[1] === "ls-files") {
        return ran("", tracked.includes(argv.at(-1) ?? "") ? 0 : 1);
      }
      return ran("");
    }
    if (argv[0] !== "npx" || !npx.up) return ran("", 127);
    const cli = argv.slice(3);
    if (cli[0] === "--version") return ran(`${VERSION}\n`);
    if (cli[0] === "changes" && cli.at(-2) === "--json" && cli.at(-1) === "--preview") {
      return ran(report, changesExit);
    }
    return ran("", 2);
  });
  return seen;
}

async function review($: TestEngine, surface: string = "vscode") {
  await $.session.start({ cwd: CWD, surface, isInteractive: true });
  return $.tool.call({ tool: TOOL, paths: [...FILES] });
}

/** The fixture's report with `change` applied to its parsed JSON. */
function reportWith(change: (report: { review: Record<string, unknown> }) => void): string {
  const report = JSON.parse(REPORT) as { review: Record<string, unknown> };
  change(report);
  return `${JSON.stringify(report, null, 2)}\n`;
}

/** The fixture view's block that is the card keyed `key`, to change it. */
function cardIn(report: { review: Record<string, unknown> }, key: string): Record<string, unknown> {
  const visit = (blocks: unknown[]): Record<string, unknown> | undefined => {
    for (const block of blocks as Record<string, unknown>[]) {
      if (block.key === key) return block;
      const found = Array.isArray(block.body) ? visit(block.body) : undefined;
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const card = visit(report.review.blocks as unknown[]);
  if (card === undefined) throw new Error(`the fixture's view has no card ${key}`);
  return card;
}

/** Every string a found element's children hold, nested elements included, in order. */
function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (typeof node !== "object" || node === null) return "";
  const { children } = node as { children?: unknown };
  return Array.isArray(children) ? children.map(textOf).join("") : "";
}

/**
 * The runs among found texts: those that hold words, not other texts. Each line is a text of
 * runs, so a query for a run's words finds its line too.
 */
function runsOf<T extends { children?: unknown[] }>(found: T[]): T[] {
  return found.filter(
    (text) => !(text.children ?? []).some((child) => typeof child === "object" && child !== null),
  );
}

/** The `[label](url)` of every link drawn. */
async function linksOf(ui: { findAll(query: object): Promise<{ props: { text?: unknown } }[]> }) {
  return (await ui.findAll({ type: "Markdown" })).map((found) => String(found.props.text));
}

test("in the terminal review_write opens no pane, runs nothing and returns at once", async ($, on) => {
  const seen = engine(on, { surfaces: ["terminal"] });

  const answer = await review($, "terminal");

  // A tool registered without an output schema answers with a string (#38).
  expect(answer.result).toBe("No review pane in the terminal: take the answer in chat.");
  expect(seen.argvs).toEqual([]);
  expect(seen.opened).toEqual([]);
});

test("review_write runs one `changes --json --preview` and opens the pane under the view's title", async ($, on) => {
  const seen = engine(on);

  const answer = await review($);

  expect(answer.result).toBe(
    "The review pane shows the write. The user answers with its buttons or in the chat.",
  );
  const cli = seen.argvs.filter((argv) => argv[0] === "npx" && argv[3] !== "--version");
  expect(cli).toEqual([
    ["npx", "--yes", `arc42-companion@${VERSION}`, "changes", ...FILES, "--json", "--preview"],
  ]);
  expect(seen.opened).toEqual([{ id: "review-write", title: "Review of this write" }]);
});

test("the CLI is chosen once per mod load", async ($, on) => {
  const seen = engine(on);

  await review($);
  await $.tool.call({ tool: TOOL, paths: [...FILES] });

  const probes = seen.argvs.filter((argv) => argv.at(-1) === "--version");
  expect(probes).toEqual([["npx", "--yes", `arc42-companion@${VERSION}`, "--version"]]);
});

test("the totals line sits on top, then Yes and No, then each file's heading and its cards", async ($, on) => {
  engine(on);
  await review($);

  for (const surface of PANE_SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const all = await ui.findAll({});
    const at = (query: (found: (typeof all)[number]) => boolean) => all.findIndex(query);
    const text = (wanted: string) => at((found) => found.type === "Text" && found.text === wanted);
    const totals = text(
      "3 files · 1 added · 2 changed · 1 renamed · 1 removed · 1 diagram changed · section text changed",
    );
    const yes = at((found) => found.key === "yes");
    const no = at((found) => found.key === "no");
    const headings = ["03-context-and-scope.md", "05-building-block-view.md", "12-glossary.md"].map(
      text,
    );
    const cards = [DIAGRAM, BOOKING, PLAYING_COURT].map((key) => at((found) => found.key === key));

    expect(all[yes]?.text).toBe("Yes, stage it");
    expect(all[no]?.text).toBe("No, undo it");
    expect(totals).toBeGreaterThan(-1);
    expect(totals).toBeLessThan(yes);
    expect(yes).toBeLessThan(no);
    expect([no, headings[0], cards[0], headings[1], cards[1], headings[2], cards[2]]).toEqual(
      [no, headings[0], cards[0], headings[1], cards[1], headings[2], cards[2]].toSorted(
        (a = 0, b = 0) => a - b,
      ),
    );
    expect(text("  docs/arc42")).toBeGreaterThan(-1);
    expect(text("1 added · 1 changed · section text changed")).toBeGreaterThan(-1);
    // A file's path shows only in its heading: no place header is drawn.
    expect(text(`Building Block View — ${BLOCKS}:47`)).toBe(-1);
    await ui.unmount();
  }
});

test("a card's head is its badge, Entry kind and name, and its place as a link; children inside", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const booking = await ui.find({ key: BOOKING });
  const lock = await ui.find({ key: SLOT_LOCK });
  const renamed = await ui.find({ key: PLAYING_COURT });

  expect(booking?.props.borderStyle).toBe("round");
  expect(textOf(booking)).toContain(" changed ");
  expect(textOf(booking)).toContain("Building block Booking");
  // The child Entry's card sits inside its parent's card.
  expect(textOf(booking)).toContain("Building block Slot lock");
  expect(textOf(lock)).toContain(" added ");
  expect(textOf(lock)).toContain("Holds a slot for one member while the card is charged.");
  // A rename's old id is its note, under the head.
  expect(textOf(renamed)).toContain("was term-court");
  expect(textOf(renamed)).toContain("Glossary term Playing court");
  // A `text` query matches a part of a text: the badge is the one that is only its words.
  const badges = runsOf(await ui.findAll({ type: "Text", text: " renamed " })).filter(
    (found) => found.text === " renamed ",
  );
  expect(badges.map((badge) => badge.props.backgroundColor)).toEqual(["warning"]);

  const links = await linksOf(ui);
  expect(links).toContain(`[line 58](file://${CWD}/${BLOCKS}#L58)`);
  expect(links.filter((link) => link.includes(`${BLOCKS}#L58)`))).toHaveLength(1);
  await ui.unmount();
});

test("a field is a row: its label muted, its value with the add and del segments marked", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const slot = await ui.find({ key: SLOT });
  const texts = runsOf(await ui.findAll({ type: "Text" }));
  const segment = (text: string) => texts.find((found) => found.text === text);

  expect(textOf(slot)).toContain("Definition");
  expect(textOf(slot)).toContain("A bookable period of 60 45 minutes on one court.");
  expect(segment("Definition")?.props.dimColor).toBe(true);
  expect(segment("45")?.props.backgroundColor).toBe("diffAddedWord");
  expect(segment("60")?.props.backgroundColor).toBe("diffRemovedWord");
  expect(segment("60")?.props.strikethrough).toBe(true);
  expect(segment("minutes on one court.")?.props.backgroundColor).toBeUndefined();
  await ui.unmount();
});

/** A drawn element: its props and its children. */
type Drawn = { props?: Record<string, unknown>; children?: unknown[] };

/** Every row that never wraps, in the drawn tree. */
function rowsOf(node: unknown): Drawn[] {
  if (typeof node !== "object" || node === null) return [];
  const { props, children } = node as Drawn;
  const own = props?.flexDirection === "row" && props.flexWrap === "nowrap" ? [node as Drawn] : [];
  return [...own, ...(children ?? []).flatMap(rowsOf)];
}

/** Whether every element with a background, under `parentType`, sits inside a text. */
function lined(node: unknown, parentType?: unknown): boolean {
  if (typeof node !== "object" || node === null) return true;
  const { type, props, children } = node as Drawn & { type?: unknown };
  if (props?.backgroundColor !== undefined && parentType !== "Text") return false;
  return (children ?? []).every((child) => lined(child, type));
}

/** A row and its two parts: the one that keeps its width, and the one that grows. */
function parts(
  row: Drawn | undefined,
  fixedLast = false,
): { row?: Drawn; fixed?: Drawn; grows?: Drawn } {
  const [first, second] = (row?.children ?? []) as Drawn[];
  return fixedLast ? { row, fixed: second, grows: first } : { row, fixed: first, grows: second };
}

test("a field, a card's head and a list item keep their row: the fixed part, and beside it the part that wraps", async ($, on) => {
  engine(on);
  await review($);

  // A surface that wraps a row by default put a long value, or a place, on a line of its own.
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await ui.press({ key: `show:${DIAGRAM}` });
  const rows = rowsOf(await ui.drawn());
  const head = parts(
    rows.find((row) => textOf(row).includes("Glossary term Schedule")),
    true,
  );
  // Inside the head, the name wraps beside its badge, never under it.
  const named = parts(
    rows.find(
      (row) => textOf(row).includes("Glossary term Schedule") && !textOf(row).includes("was line"),
    ),
  );
  const shapes = [
    parts(rows.find((row) => textOf(row).startsWith("Definition"))),
    head,
    named,
    parts(rows.find((row) => textOf(row).startsWith("•"))),
  ];

  for (const { row, fixed, grows } of shapes) {
    // Each part keeps its own height: a badge beside a name of two lines stays one line tall.
    expect(row?.props).toMatchObject({ alignItems: "flex-start" });
    expect(fixed?.props).toMatchObject({ flexShrink: 0 });
    expect(grows?.props).toMatchObject({ flexGrow: 1, flexShrink: 1, minWidth: 0 });
    // The growing part keeps the column's width, so a long word with no break breaks there.
    expect(grows?.props?.alignItems).toBeUndefined();
  }
  // A background covers its words, never a line's width: it sits only on a run inside a line.
  expect(lined(await ui.drawn())).toBe(true);
  expect(textOf(head.fixed)).toBe("was line 8");
  expect(textOf(named.fixed).trim()).toBe("removed");
  expect(textOf(named.grows)).toContain("Glossary term Schedule");
  await ui.unmount();
});

test("a collapsed card shows its head and its old place, never a link; its toggle opens its body", async ($, on) => {
  engine(on);
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const card = async () => textOf(await ui.find({ key: SCHEDULE }));
  const definition = "The page that shows every court and its free and taken slots for one day.";

  expect(await card()).toContain(" removed ");
  expect(await card()).toContain("Glossary term Schedule");
  expect(await card()).toContain("was line 8");
  expect(await card()).not.toContain(definition);
  const toggle = async () => (await ui.find({ key: `show:${SCHEDULE}` })).props.label;
  expect(await toggle()).toBe("Show its text");
  await ui.press({ key: `show:${SCHEDULE}` });
  expect(await card()).toContain(definition);
  expect(await toggle()).toBe("Hide its text");
  // Its words exist only on the old side: the removed look.
  const removed = runsOf(await ui.findAll({ type: "Text", text: definition }));
  expect(removed.map((found) => found.props.color)).toEqual(["error"]);
  expect((await linksOf(ui)).filter((link) => link.startsWith("[was line"))).toEqual([]);
  await ui.unmount();
});

test("a diagram starts collapsed, then shows its sketches at the view's widths and its change lines", async ($, on) => {
  engine(on);
  await review($);

  for (const surface of PANE_SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    expect(await ui.findAll({ type: "Svg" })).toEqual([]);
    expect(textOf(await ui.find({ key: DIAGRAM }))).toContain("1 edge added, 0 removed");
    await ui.press({ key: `show:${DIAGRAM}` });
    const svgs = await ui.findAll({ type: "Svg" });
    const drawn = textOf(await ui.drawn());

    expect(drawn).toContain("After: context-court-booking");
    expect(drawn).toContain("Before: context-court-booking");
    expect(drawn.indexOf("After:")).toBeLessThan(drawn.indexOf("Before:"));
    expect(svgs.map((svg) => String(svg.props.source).startsWith("<svg"))).toEqual([true, true]);
    expect(svgs.map((svg) => svg.props.width)).toEqual([640, 547]);
    expect(svgs.map((svg) => svg.props.alt)).toEqual([CHANGE_LINE, CHANGE_LINE]);
    expect(runsOf(await ui.findAll({ type: "Text", text: CHANGE_LINE }))).toHaveLength(1);
    await ui.press({ key: `show:${DIAGRAM}` });
    expect(await ui.findAll({ type: "Svg" })).toEqual([]);
    await ui.unmount();
  }
});

test("where the surface has no Svg, or the SVG is too large for it, a sketch is its alt text", async ($, on) => {
  const report = reportWith((parsed) => {
    const [after] = cardIn(parsed, DIAGRAM).body as Record<string, unknown>[];
    if (after !== undefined) after.svg = `<svg>${" ".repeat(140_000)}</svg>`;
  });
  engine(on, { report, surfaces: ["terminal", "desktop"] });
  await review($);

  const terminal = await $.ui.mount({ ...PANE, surface: "terminal" });
  await terminal.press({ key: `show:${DIAGRAM}` });
  expect(await terminal.findAll({ type: "Svg" })).toEqual([]);
  // Two alt texts and the change line's list item.
  expect(runsOf(await terminal.findAll({ type: "Text", text: CHANGE_LINE }))).toHaveLength(3);
  await terminal.unmount();

  // The card stays open: the toggles are the pane's, not one surface's.
  const desktop = await $.ui.mount({ ...PANE, surface: "desktop" });
  expect((await desktop.findAll({ type: "Svg" })).map((svg) => svg.props.width)).toEqual([547]);
  await desktop.unmount();
});

test("a CLI that cannot run is not kept: the next write chooses again", async ($, on) => {
  const npx = { up: false };
  const seen = engine(on, { npx });

  const first = await review($);
  npx.up = true;
  await $.tool.call({ tool: TOOL, paths: [...FILES] });

  expect(first.deny).toBe("The arc42-companion CLI cannot run; no review pane.");
  expect(seen.opened).toEqual([{ id: "review-write", title: "Review of this write" }]);
});

test("when the call throws, no pane opens and the failure toast shows", async ($, on) => {
  const seen = engine(on, { manifest: "{" });

  const answer = await review($);

  expect(answer.deny).toBe(FAILED);
  expect(seen.toasts).toEqual([FAILED]);
  expect(seen.opened).toEqual([]);
});

test("a failed `changes` run opens no pane and says so", async ($, on) => {
  const seen = engine(on, { report: "", changesExit: 2 });

  const answer = await review($);

  expect(answer.deny).toBe("changes failed: ");
  expect(seen.toasts).toEqual(["changes failed: "]);
  expect(seen.opened).toEqual([]);
});

test("a view of another format opens no pane, and the toast names both formats", async ($, on) => {
  const seen = engine(on, {
    report: reportWith((parsed) => {
      parsed.review.format = 2;
    }),
  });

  const answer = await review($);

  const said = "The review pane draws view format 1; the CLI gave 2. Review the write in the chat.";
  expect(seen.toasts).toEqual([said]);
  expect(answer.deny).toBe(said);
  expect(seen.opened).toEqual([]);
});

test("a view without a format opens no pane and says so", async ($, on) => {
  const seen = engine(on, {
    report: reportWith((parsed) => {
      delete parsed.review.format;
    }),
  });

  await review($);

  expect(seen.toasts).toEqual([
    "The review pane draws view format 1; the CLI gave a view without one. Review the write in the chat.",
  ]);
  expect(seen.opened).toEqual([]);
});

test("output without a review view opens no pane, as for a failed run", async ($, on) => {
  const seen = engine(on, {
    report: reportWith((parsed) => {
      delete (parsed as { review?: unknown }).review;
    }),
  });

  const answer = await review($);

  expect(seen.toasts).toEqual([FAILED]);
  expect(answer.deny).toBe(FAILED);
  expect(seen.opened).toEqual([]);
});

test("when drawing the view throws, the pane closes and the failure toast shows", async ($, on) => {
  const seen = engine(on, {
    report: reportWith((parsed) => {
      cardIn(parsed, BOOKING).body = null;
    }),
  });
  await review($);

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  const drawn = textOf(await ui.drawn());
  await ui.unmount();

  expect(drawn).toContain("No write to review.");
  expect(seen.closed).toBe(1);
  expect(seen.toasts).toEqual([FAILED]);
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
