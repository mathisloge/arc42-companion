/**
 * The review-pane mod (ADR 0026), through `claude plugin test`: offline, no model. The hooks
 * here stand for the engine. They answer the mod's CLI calls with what the built CLI prints
 * for the fixture's write (`review-pane.fixture.ts`, held to the CLI by
 * `tests/hooks/review-pane-fixture.test.ts`) and record the git calls, removals and prompts.
 */
import type { On } from "claude-code";
import { expect, test, type Engine as TestEngine } from "claude-code/testing";

import { CHANGES, FILES, REPORT } from "./review-pane.fixture";

const PLUGIN = "arc42-companion";
const TOOL = `mcp__${PLUGIN}__review_write`;
const VERSION = "0.1.0-dev.40";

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

const SURFACES = ["terminal", "desktop", "vscode", "mobile"] as const;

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
 * Hooks that stand for the engine: the CLI on `npx` at the plugin's version, a git that
 * tracks `tracked`, two SVG files of the diagram, and records of what the mod did; `changes
 * --json --preview` prints `report`.
 */
function engine(on: On, tracked: readonly string[] = FILES, report = REPORT): Engine {
  const seen: Engine = { argvs: [], removed: [], prompts: [], opened: [] };
  on("session.start", (_, e) => ({ cwd: e.cwd }));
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

async function review($: TestEngine, paths: readonly string[]) {
  await $.session.start({ cwd: "/repo", surface: "desktop", isInteractive: true });
  return $.tool.call({ tool: TOOL, paths: [...paths] });
}

test("review_write runs one `changes --json --preview` and opens a pane with its summary", async ($, on) => {
  const seen = engine(on);

  await review($, FILES);

  const cli = seen.argvs.filter((argv) => argv[0] === "npx" && argv[3] !== "--version");
  expect(cli).toEqual([
    ["npx", "--yes", `arc42-companion@${VERSION}`, "changes", ...FILES, "--json", "--preview"],
  ]);
  expect(seen.opened).toEqual(["review-write"]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    expect((await ui.find({ type: "Text", text: "Glossary term Slot" }))?.text).toBe(
      CHANGES.trimEnd(),
    );
    await ui.unmount();
  }
});

test("the buttons sit on top, then the summary, then the diagram After before Before", async ($, on) => {
  engine(on);
  await review($, FILES);

  for (const surface of ["desktop", "vscode", "mobile"] as const) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const all = await ui.findAll({});
    const at = (query: (found: (typeof all)[number]) => boolean) => all.findIndex(query);
    const yes = at((found) => found.key === "yes");
    const no = at((found) => found.key === "no");
    const summary = at((found) => found.type === "Text" && found.text === CHANGES.trimEnd());
    const svgs = all.filter((found) => found.type === "Svg");
    const after = at((found) => found.type === "Svg" && String(found.props.source).includes("738"));
    const before = at(
      (found) => found.type === "Svg" && String(found.props.source).includes("631"),
    );

    expect(all[yes]?.text).toBe("Yes, stage it");
    expect(all[no]?.text).toBe("No, undo it");
    expect(yes).toBeLessThan(summary);
    expect(no).toBeLessThan(summary);
    expect(summary).toBeLessThan(after);
    expect(after).toBeLessThan(before);
    // One scale: the wider (After, 738) at the fixed width, Before by the same factor.
    expect(svgs.map((svg) => svg.props.width)).toEqual([640, Math.round((631 * 640) / 738)]);
    expect(svgs.map((svg) => svg.props.alt)).toEqual([
      "+ Treasurer → Mail service: send receipts",
      "+ Treasurer → Mail service: send receipts",
    ]);
    await ui.unmount();
  }
});

test("a diagram the CLI could not render shows its change lines", async ($, on) => {
  const unrendered = REPORT.replaceAll(/"(?:svg_before|svg_after|png)": "[^"]*"/gu, (found) =>
    found.replace(/"[^"]*"$/u, "null"),
  ).replace('"rendered": true', '"rendered": false');
  engine(on, FILES, unrendered);
  await review($, FILES);

  const ui = await $.ui.mount({ ...PANE, surface: "desktop" });

  expect(await ui.findAll({ type: "Svg" })).toEqual([]);
  expect(
    (await ui.findAll({ type: "Text", text: "+ Treasurer → Mail service: send receipts" })).map(
      (found) => found.text,
    ),
  ).toEqual(["+ Treasurer → Mail service: send receipts"]);
  await ui.unmount();
});

test("without image support the diagram shows its change lines as alt text", async ($, on) => {
  engine(on);
  await review($, FILES);

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const alts = await ui.findAll({
    type: "Text",
    text: "+ Treasurer → Mail service: send receipts",
  });

  expect(await ui.findAll({ type: "Svg" })).toEqual([]);
  expect(alts.map((alt) => alt.text)).toEqual([
    "+ Treasurer → Mail service: send receipts",
    "+ Treasurer → Mail service: send receipts",
  ]);
  await ui.unmount();
});

test("Yes runs `git add` on every file and starts the next turn", async ($, on) => {
  const seen = engine(on);
  await review($, FILES);

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    if (surface !== "terminal") {
      await ui.unmount();
      continue;
    }
    await ui.press({ key: "yes" });
    await ui.unmount();
  }

  expect(seen.argvs.filter((argv) => argv[0] === "git")).toEqual([["git", "add", "--", ...FILES]]);
  expect(seen.removed).toEqual([]);
  expect(seen.prompts).toEqual(["Staged."]);
});

test("No runs `git restore` on tracked files, deletes new ones and asks what to change", async ($, on) => {
  const [page, added] = FILES;
  const seen = engine(on, [page ?? ""]);
  await review($, FILES);

  const ui = await $.ui.mount({ ...PANE, surface: "desktop" });
  await ui.press({ key: "no" });
  await ui.unmount();

  expect(seen.argvs.filter((argv) => argv[0] === "git" && argv[1] !== "ls-files")).toEqual([
    ["git", "restore", "--", page],
  ]);
  // `$.fs` resolves a relative path against the working directory, as git does.
  expect(seen.removed).toHaveLength(1);
  expect(seen.removed[0]?.endsWith(`/${added}`)).toBe(true);
  expect(seen.prompts).toEqual(["Undone. What should change?"]);
});
