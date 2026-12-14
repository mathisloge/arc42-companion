/**
 * The review-pane mod (ADR 0026, ADR 0027, packaging §1): an optional Claude Code extra that no
 * skill depends on. A skill calls its `review_write` tool with the paths of one write's files
 * during a git Write review. In the terminal the tool opens nothing and returns at once. On
 * every other surface the mod runs one `changes <file>… --json --preview` through the run
 * command and opens a pane beside the chat that draws the grouped Change summary: the files
 * and their counts lines, the Yes and No buttons, one card per Entry with its child Entries
 * inside, section-text cards, the Removed or reworded block, then each changed diagram After,
 * then Before, at one scale. Removed Entries, removed and template text and the diagrams start
 * collapsed. Yes runs `git add`, No runs `git restore` and deletes new files; both start the
 * next turn.
 */
import type { EngineInterface, Register } from "claude-code";

const TOOL = "review_write";
const PANE = "review-write";
const TITLE = "Write review";
/** What `review_write` returns where only the terminal draws (packaging §1). */
const IN_TERMINAL = "No review pane in the terminal: take the answer in chat.";
/** The width in CSS pixels of the wider of a diagram's After and Before. */
const WIDE = 640;
/** The most characters an `Svg` element takes. */
const SVG_LIMIT = 131072;

/** One changed diagram: its change lines, and its After and Before SVG (null when none). */
type Diagram = { id: string; changes: string[]; after: string | null; before: string | null };

/** One word segment of a changed field. */
type Segment = { op: string; text: string };

/** One changed field of an Entry. */
type Field = { field: string; line: number; segments: Segment[] };

/** One unit of section text, or its removed template text. */
type Unit = {
  kind: string;
  line: number;
  text?: string;
  old?: string;
  new?: string;
  paragraphs?: number;
};

/** One item of the grouped Change summary, as `changes --json` writes it. */
type Item = {
  kind: string;
  line: number;
  children: Item[];
  entry_kind?: string | null;
  name?: string;
  text?: string;
  was?: string;
  from?: number;
  from_section?: string;
  to_section?: string;
  fields?: Field[];
  title?: string;
  lines?: number;
  units?: Unit[];
  key?: string;
  edges_added?: number | null;
  edges_removed?: number | null;
  change?: string;
};

/** One file's block of the Change summary. */
type FileBlock = {
  file: string;
  header: string | null;
  counts: Record<string, number | boolean>;
  items: Item[];
  reworded: { text: string; line: number }[];
};

/** The write under review: its files, its Change summary per file, its changed diagrams. */
type Review = { files: string[]; cwd: string; blocks: FileBlock[]; diagrams: Diagram[] };

let review: Review | undefined;
/** The keys of the collapsed parts the user opened. */
const opened = new Set<string>();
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

/** What `changes <file>… --json --preview` prints (tool-package.md, `--json`). */
type ChangesReport = {
  files: (FileBlock & { diagrams: ReportedDiagram[] })[];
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

function isItem(value: unknown): value is Item {
  return (
    isRecord(value) &&
    typeof value.kind === "string" &&
    typeof value.line === "number" &&
    Array.isArray(value.children) &&
    value.children.every(isItem)
  );
}

function isFileBlock(value: unknown): value is ChangesReport["files"][number] {
  return (
    isRecord(value) &&
    typeof value.file === "string" &&
    isPath(value.header) &&
    isRecord(value.counts) &&
    Array.isArray(value.items) &&
    value.items.every(isItem) &&
    Array.isArray(value.reworded) &&
    Array.isArray(value.diagrams) &&
    value.diagrams.every(isReportedDiagram)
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
  return isRecord(value) && Array.isArray(value.files) && value.files.every(isFileBlock)
    ? (value as ChangesReport)
    : undefined;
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

/** The counts line of a file, as the text output prints it (tool-package.md, Text output). */
function countsLine(counts: Record<string, number | boolean>): string {
  const parts: string[] = [];
  const count = (key: string, one: string, many = one): void => {
    const n = counts[key];
    if (typeof n === "number" && n > 0) parts.push(`${n} ${n === 1 ? one : many}`);
  };
  for (const kind of ["added", "changed", "renamed", "moved", "removed", "restructured"]) {
    count(kind, kind);
  }
  count("reworded", "reworded");
  count("sections_added", "section added", "sections added");
  count("sections_removed", "section removed", "sections removed");
  count("sections_moved", "section moved", "sections moved");
  count("diagrams_changed", "diagram changed", "diagrams changed");
  if (counts.section_text_changed === true) parts.push("section text changed");
  return parts.join(" · ");
}

/** Escapes the characters Markdown reads as markup in a link's text. */
const escaped = (text: string): string => text.replaceAll(/[\\[\]*_`<>]/gu, (c) => `\\${c}`);

/** A kind of change as a badge says it: `section_added` as `Added`. */
const kindLabel = (kind: string): string =>
  kind.replace(/^section_/u, "").replace(/^./u, (c) => c.toUpperCase());

/** The kinds of change whose item lives on the old side, whose line is never a link. */
const OLD_SIDE = new Set(["removed", "section_removed"]);

/** Close the review: forget it, close the pane, and start the next turn with `text`. */
async function settle($: EngineInterface, text: string): Promise<void> {
  review = undefined;
  opened.clear();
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
        "Change summary of `changes` as cards, the changed diagrams After and Before, and Yes " +
        "and No buttons that stage or undo the write. Call it with the paths of the files of " +
        "the write after writing them unstaged; never in the workspace fallback. In the " +
        "terminal it shows nothing and the answer is taken in the chat.",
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
    const surfaces = await $.session.surfaces();
    if (!surfaces.some((surface) => surface !== "terminal")) {
      return { result: { text: IN_TERMINAL } };
    }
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
    review = {
      files,
      cwd: await $.session.cwd(),
      blocks: report.files,
      diagrams: await diagramsOf($, report),
    };
    opened.clear();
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
    const { Box, Text, Button, Markdown } = elements;
    // The terminal has no `Svg`: there, and for an SVG too large to draw, the alt text shows.
    const Svg = e.surface !== "terminal" && "Svg" in elements ? elements.Svg : undefined;
    const shown = review;
    if (shown === undefined) return <Text dimColor>No write to review.</Text>;

    /** A collapsed part's button: it opens or closes the part keyed `key`. */
    const toggle = (key: string, label: string) => (
      <Button
        key={`show:${key}`}
        label={`${opened.has(key) ? "Hide" : "Show"} ${label}`}
        onPress={() => {
          if (!opened.delete(key)) opened.add(key);
          $.ui.invalidate("ui.render");
        }}
      />
    );
    /** A place: a link on the new side; on the old side `:<line>`, never a link. */
    const place = (file: string, line: number, old: boolean) =>
      old ? (
        <Text dimColor>{`:${line}`}</Text>
      ) : (
        <Markdown
          text={`[${escaped(`${file}:${line}`)}](${encodeURI(`file://${shown.cwd}/${file}`)}#L${line})`}
        />
      );
    /** A kind of change, or an old id, as a badge. */
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- its JSX tags are this surface's elements from `$.ui.resolve`
    const badge = (label: string) => (
      <Text bold inverse>
        {` ${label} `}
      </Text>
    );
    /** A changed field: its words, the `add` and `del` segments highlighted. */
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- its JSX tags are this surface's elements from `$.ui.resolve`
    const segments = (field: Field) => (
      <Text>
        {`${field.field}: `}
        {field.segments.flatMap((segment, index) => [
          index === 0 ? "" : " ",
          segment.op === "add" ? (
            <Text backgroundColor="diffAddedWord">{segment.text}</Text>
          ) : segment.op === "del" ? (
            <Text backgroundColor="diffRemovedWord" strikethrough>
              {segment.text}
            </Text>
          ) : (
            <Text>{segment.text}</Text>
          ),
        ])}
      </Text>
    );

    const unitOf = (file: string, cardKey: string, unit: Unit) => {
      const key = `${cardKey}:${unit.kind}:${unit.line}`;
      if (unit.kind === "removed" || unit.kind === "template") {
        const what = unit.kind === "removed" ? "removed text" : "removed template text";
        return (
          <Box key={key} flexDirection="column">
            {toggle(key, what)}
            {opened.has(key) ? (
              <Text>
                Removed:{" "}
                {unit.kind === "removed"
                  ? (unit.text ?? "")
                  : `template text (${unit.paragraphs ?? 0} ${unit.paragraphs === 1 ? "paragraph" : "paragraphs"})`}
              </Text>
            ) : null}
            {opened.has(key) ? place(file, unit.line, true) : null}
          </Box>
        );
      }
      return (
        <Box key={key} flexDirection="column">
          {unit.kind === "changed" ? (
            <Text>
              Changed:{" "}
              <Text backgroundColor="diffRemovedWord" strikethrough>
                {unit.old ?? ""}
              </Text>
              {" → "}
              <Text backgroundColor="diffAddedWord">{unit.new ?? ""}</Text>
            </Text>
          ) : (
            <Text>
              Added: <Text backgroundColor="diffAddedWord">{unit.text ?? ""}</Text>
            </Text>
          )}
          {place(file, unit.line, false)}
        </Box>
      );
    };

    /** One item's card, its child items' cards inside it. */
    const card = (file: string, item: Item): unknown => {
      const key = `${file}:${item.kind}:${item.line}`;
      const old = OLD_SIDE.has(item.kind);
      const head: unknown[] = [];
      const body: unknown[] = [];
      switch (item.kind) {
        case "section_text":
          head.push(<Text bold>Section text: {item.title ?? ""}</Text>);
          body.push(...(item.units ?? []).map((unit) => unitOf(file, key, unit)));
          break;
        case "section_added":
        case "section_removed":
        case "section_moved":
          head.push(badge(kindLabel(item.kind)), <Text bold> section {item.title ?? ""}</Text>);
          if (item.lines !== undefined) body.push(<Text dimColor>{`${item.lines} lines`}</Text>);
          if (item.from_section !== undefined) {
            body.push(
              <Text>
                from {item.from_section} to {item.to_section ?? ""}
              </Text>,
            );
          }
          break;
        case "diagram":
          head.push(
            <Text bold>
              Diagram {item.key ?? ""}:{" "}
              {item.edges_added === null || item.edges_added === undefined
                ? "changed"
                : `${item.edges_added} ${item.edges_added === 1 ? "edge" : "edges"} added, ${item.edges_removed ?? 0} removed`}
            </Text>,
          );
          break;
        case "file":
          head.push(
            badge(kindLabel(item.change ?? "changed")),
            <Text bold> file {item.name ?? ""}</Text>,
          );
          break;
        default: {
          // An Entry: added, removed, changed, renamed, moved or restructured.
          head.push(badge(kindLabel(item.kind)));
          if (item.was !== undefined) head.push(<Text> </Text>, badge(`was ${item.was}`));
          const named = <Text bold>{[item.entry_kind, item.name].filter(Boolean).join(" ")}</Text>;
          if (item.kind === "removed") {
            body.push(toggle(key, "removed Entry"));
            if (!opened.has(key)) {
              return (
                <Box key={key} flexDirection="column" borderStyle="round" paddingX={1}>
                  <Box flexDirection="row">{head}</Box>
                  {body}
                </Box>
              );
            }
          }
          body.push(named);
          if (item.from !== undefined) body.push(<Text>{`from :${item.from}`}</Text>);
          if (item.from_section !== undefined) {
            body.push(
              <Text>
                from {item.from_section} to {item.to_section ?? ""}
              </Text>,
            );
          }
          if (item.text !== undefined) body.push(<Text>{item.text}</Text>);
          body.push(...(item.fields ?? []).map(segments));
        }
      }
      return (
        <Box key={key} flexDirection="column" borderStyle="round" paddingX={1}>
          <Box flexDirection="row">{head}</Box>
          {body}
          {place(file, item.line, old)}
          {item.children.map((child) => card(file, child))}
        </Box>
      );
    };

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
        {shown.blocks.map((block) => (
          <Box flexDirection="column">
            <Text bold>{block.file}</Text>
            <Text dimColor>
              {block.items.length === 0 ? "No change." : countsLine(block.counts)}
            </Text>
          </Box>
        ))}
        <Box flexDirection="row">
          <Button key="yes" label="Yes, stage it" onPress={() => stage($, shown.files)} />
          <Button key="no" label="No, undo it" onPress={() => undo($, shown.files)} />
        </Box>
        {shown.blocks.map((block) =>
          block.items.length === 0 && block.reworded.length === 0 ? null : (
            <Box flexDirection="column">
              {block.header === null ? null : <Text bold>{block.header}</Text>}
              {block.items.map((item) => card(block.file, item))}
              {block.reworded.length === 0 ? null : (
                <Box flexDirection="column" borderStyle="round" paddingX={1}>
                  <Text bold>Removed or reworded</Text>
                  {block.reworded.map((unit) => (
                    <Box flexDirection="column">
                      <Text>{unit.text}</Text>
                      {place(block.file, unit.line, true)}
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          ),
        )}
        {shown.diagrams.map((diagram) => {
          const key = `diagram:${diagram.id}`;
          const alt = diagram.changes.join("\n");
          const widths = [diagram.after, diagram.before].map((svg) =>
            svg === null ? 0 : widthOf(svg),
          );
          const scale = WIDE / Math.max(...widths, 1);
          return (
            <Box flexDirection="column">
              {toggle(key, `diagram ${diagram.id}`)}
              {!opened.has(key) ? null : diagram.after === null && diagram.before === null ? (
                <Text dimColor>{alt}</Text>
              ) : (
                [
                  picture("After", diagram.after, Math.round((widths[0] ?? 0) * scale), alt),
                  picture("Before", diagram.before, Math.round((widths[1] ?? 0) * scale), alt),
                ]
              )}
            </Box>
          );
        })}
      </Box>
    );
  });
};
