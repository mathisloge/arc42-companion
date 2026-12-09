/**
 * The review-pane mod (ADR 0026, packaging §1): an optional Claude Code extra that no skill
 * depends on. A skill calls its `review_write` tool with the paths of one write's files during
 * a git Write review. The mod runs one `changes <file>… --json --preview` through the run
 * command and opens a pane beside the chat: the files, the Yes and No buttons, the Change
 * summary as the CLI prints it, then each changed diagram After, then Before, at one scale.
 * Yes runs `git add`, No runs `git restore` and deletes new files; both start the next turn.
 */
import type { EngineInterface, Register } from "claude-code";

const TOOL = "review_write";
const PANE = "review-write";
const TITLE = "Write review";
/** The width in CSS pixels of the wider of a diagram's After and Before. */
const WIDE = 640;
/** The most characters an `Svg` element takes. */
const SVG_LIMIT = 131072;

/** One changed diagram: its change lines, and its After and Before SVG (null when none). */
type Diagram = { id: string; changes: string[]; after: string | null; before: string | null };

/** The write under review: its files, the Change summary, its changed diagrams. */
type Review = { files: string[]; summary: string; diagrams: Diagram[] };

let review: Review | undefined;
let runCommand: string[] | undefined;

/**
 * The run command of `shared/companion/run-command.md`: `npx`, then `pnpm dlx`, then an
 * `arc42-companion` on `PATH`, the first that prints the plugin's version.
 */
async function runCommandOf($: EngineInterface): Promise<string[] | undefined> {
  if (runCommand !== undefined) return runCommand;
  const manifest: unknown = JSON.parse(
    await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`),
  );
  const version = (manifest as { version?: unknown }).version;
  if (typeof version !== "string") return undefined;
  const packageSpec = `arc42-companion@${version}`;
  for (const candidate of [
    ["npx", "--yes", packageSpec],
    ["pnpm", "dlx", packageSpec],
    ["arc42-companion"],
  ]) {
    const probe = await $.process
      .run([...candidate, "--version"], { timeoutMs: 120_000 })
      .catch(() => undefined);
    if (probe?.exitCode === 0 && probe.stdout.trim() === version) {
      runCommand = candidate;
      return candidate;
    }
  }
  return undefined;
}

/** A changed diagram as `changes --json --preview` reports it; paths relative to the cwd. */
type ReportedDiagram = {
  id: string;
  line: number;
  png: string | null;
  svg_before: string | null;
  svg_after: string | null;
  changes: string[];
  rendered: boolean;
};

/** What `changes <file>… --json --preview` prints (tool-package.md, `changes`). */
type ChangesReport = {
  files: { file: string; header: string | null; diagrams: ReportedDiagram[] }[];
  summary: string;
  exit_code: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isPath = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

function isReportedDiagram(value: unknown): value is ReportedDiagram {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.line === "number" &&
    isPath(value.png) &&
    isPath(value.svg_before) &&
    isPath(value.svg_after) &&
    Array.isArray(value.changes) &&
    value.changes.every((change) => typeof change === "string") &&
    typeof value.rendered === "boolean"
  );
}

/** The report in `stdout`; undefined when it is not one. */
function reportOf(stdout: string): ChangesReport | undefined {
  let value: unknown;
  try {
    value = JSON.parse(stdout);
  } catch {
    return undefined;
  }
  if (!isRecord(value) || typeof value.summary !== "string" || !Array.isArray(value.files)) {
    return undefined;
  }
  const files = value.files.every(
    (file) =>
      isRecord(file) &&
      typeof file.file === "string" &&
      Array.isArray(file.diagrams) &&
      file.diagrams.every(isReportedDiagram),
  );
  return files ? (value as ChangesReport) : undefined;
}

/** The SVG document of a file, from its `<svg` on; null when it is missing. */
async function svgOf($: EngineInterface, file: string | null): Promise<string | null> {
  if (file === null) return null;
  const text = await $.fs.read(file).catch(() => null);
  if (typeof text !== "string") return null;
  const start = text.indexOf("<svg");
  return start === -1 ? null : text.slice(start);
}

/** The changed diagrams of the write, each with its SVGs read. */
async function diagramsOf($: EngineInterface, report: ChangesReport): Promise<Diagram[]> {
  const diagrams: Diagram[] = [];
  for (const entry of report.files.flatMap((file) => file.diagrams)) {
    diagrams.push({
      id: entry.id,
      changes: entry.changes,
      after: await svgOf($, entry.svg_after),
      before: await svgOf($, entry.svg_before),
    });
  }
  return diagrams;
}

/** The width an SVG document gives in its `viewBox` or `width`, in its own units. */
function widthOf(svg: string): number {
  const box = /viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)/.exec(svg);
  const width = Number(box?.[1] ?? /width="([\d.]+)/.exec(svg)?.[1]);
  return Number.isFinite(width) && width > 0 ? width : WIDE;
}

/** Close the review: forget it, close the pane, and start the next turn with `text`. */
async function settle($: EngineInterface, text: string): Promise<void> {
  review = undefined;
  await $.ui.close({ id: PANE });
  await $.prompt.submit({ text, asUser: true });
}

/** Yes: stage every file of the write. */
async function stage($: EngineInterface, files: string[]): Promise<void> {
  const ran = await $.process.run(["git", "add", "--", ...files]);
  if (ran.exitCode !== 0) return $.ui.toast(`git add failed: ${ran.stderr.trim()}`);
  await settle($, "Staged.");
}

/** No: restore every tracked file of the write and delete every new one. */
async function undo($: EngineInterface, files: string[]): Promise<void> {
  const tracked: string[] = [];
  for (const file of files) {
    const known = await $.process.run(["git", "ls-files", "--error-unmatch", "--", file]);
    if (known.exitCode === 0) tracked.push(file);
    else await $.fs.remove(file);
  }
  if (tracked.length > 0) {
    const ran = await $.process.run(["git", "restore", "--", ...tracked]);
    if (ran.exitCode !== 0) return $.ui.toast(`git restore failed: ${ran.stderr.trim()}`);
  }
  await settle($, "Undone. What should change?");
}

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    await $.tool.register({
      name: TOOL,
      title: "Review write",
      isDeferred: false,
      description:
        "Shows one git Write review of an arc42-companion skill in a pane beside the chat: the " +
        "Change summary of `changes`, the changed diagrams After and Before, and Yes and No " +
        "buttons that stage or undo the write. Call it with the paths of the files of the " +
        "write after writing them unstaged; never in the workspace fallback.",
      inputSchema: {
        type: "object",
        properties: {
          paths: {
            type: "array",
            items: { type: "string" },
            minItems: 1,
            description: "The files of the write, as passed to `changes`.",
          },
        },
        required: ["paths"],
      },
    });
    return next(e);
  });

  on("tool.call", { tool: `mcp__arc42-companion__${TOOL}` }, async ($, e) => {
    const paths: unknown = (e as { paths?: unknown }).paths;
    if (!Array.isArray(paths) || paths.length === 0 || !paths.every((p) => typeof p === "string")) {
      return { deny: "review_write takes `paths`, the files of the write." };
    }
    const files = paths as string[];
    const cli = await runCommandOf($);
    if (cli === undefined) return { deny: "The arc42-companion CLI cannot run; no review pane." };
    const changes = await $.process.run([...cli, "changes", ...files, "--json", "--preview"], {
      timeoutMs: 120_000,
    });
    if (changes.exitCode !== 0) return { deny: `changes failed: ${changes.stderr.trim()}` };
    const report = reportOf(changes.stdout);
    if (report === undefined) return { deny: "changes printed no report; no review pane." };
    review = { files, summary: report.summary.trimEnd(), diagrams: await diagramsOf($, report) };
    await $.ui.open({ id: PANE, title: TITLE });
    $.ui.invalidate("ui.render");
    return {
      result: {
        text: "The review pane shows the write. The user answers with its buttons or in the chat.",
      },
    };
  }).catch((_$, e, next) =>
    next.called
      ? // oxlint-disable-next-line promise/no-callback-in-promise -- the mod API's error handler, not a Promise: `next` hands the error on
        next(e)
      : { deny: "The review pane could not open; review the write in the chat." },
  );

  on("ui.render", { component: "Pane", requestId: PANE }, ($, e) => {
    const elements = $.ui.resolve(e);
    const { Box, Text, Button } = elements;
    // The terminal has no `Svg`: there, and for an SVG too large to draw, the alt text shows.
    const Svg = e.surface !== "terminal" && "Svg" in elements ? elements.Svg : undefined;
    const shown = review;
    if (shown === undefined) return <Text dimColor>No write to review.</Text>;
    const picture = (label: string, svg: string | null, width: number, alt: string) =>
      svg === null ? null : (
        <Box flexDirection="column">
          <Text bold>{label}</Text>
          {Svg !== undefined && svg.length <= SVG_LIMIT ? (
            <Svg source={svg} alt={alt} width={width} />
          ) : (
            <Text dimColor>{alt}</Text>
          )}
        </Box>
      );
    return (
      <Box flexDirection="column">
        <Text>{shown.files.join(", ")}</Text>
        <Box flexDirection="row">
          <Button key="yes" label="Yes, stage it" onPress={() => stage($, shown.files)} />
          <Button key="no" label="No, undo it" onPress={() => undo($, shown.files)} />
        </Box>
        <Text>{shown.summary}</Text>
        {shown.diagrams.map((diagram) => {
          const alt = diagram.changes.join("\n");
          const widths = [diagram.after, diagram.before].map((svg) =>
            svg === null ? 0 : widthOf(svg),
          );
          const scale = WIDE / Math.max(...widths, 1);
          return (
            <Box flexDirection="column">
              <Text>Diagram {diagram.id}</Text>
              {diagram.after === null && diagram.before === null ? (
                <Text dimColor>{alt}</Text>
              ) : null}
              {picture("After", diagram.after, Math.round((widths[0] ?? 0) * scale), alt)}
              {picture("Before", diagram.before, Math.round((widths[1] ?? 0) * scale), alt)}
            </Box>
          );
        })}
      </Box>
    );
  });
};
