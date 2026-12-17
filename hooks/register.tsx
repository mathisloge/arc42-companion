/**
 * The review-pane mod (ADR 0026, ADR 0027, packaging §1): an optional Claude Code extra that no
 * skill depends on. A skill calls its `review_write` tool with the paths of one write's files
 * during a git Write review. In the terminal the tool opens nothing and returns at once. On
 * every other surface the mod runs one `changes <file>… --json --preview` through the run
 * command and opens a pane beside the chat that lays out the said model of its JSON: the files
 * and their counts lines, the Yes and No buttons, then per file its header, one card per item
 * in the JSON's order (badge, headline and place, then its text, fields, units and a
 * diagram's sketches under their captions at one scale), children inside, and the Removed or
 * reworded block under its title. What the JSON marks collapsed starts collapsed. The mod
 * derives nothing: no counts line, badge, headline, block title, caption, side of a place or
 * order of its own. Yes runs `git add`, No runs `git restore` and deletes new files; both
 * start the next turn.
 */
import type { EngineInterface, Register } from "claude-code";

const TOOL = "review_write";
const PANE = "review-write";
const TITLE = "Write review";
/** What `review_write` returns where only the terminal draws (packaging §1). */
const IN_TERMINAL = "No review pane in the terminal: take the answer in chat.";
/** What `review_write` returns once the pane shows the write. */
const PANE_OPEN =
  "The review pane shows the write. The user answers with its buttons or in the chat.";
/** The width in CSS pixels of the wider of a diagram's After and Before. */
const WIDE = 640;
/** The most characters an `Svg` element takes. */
const SVG_LIMIT = 131072;

/** A line and its side: `new` is a line of the file now, `old` one of its earlier version. */
type Place = { line: number; side: string };

/** What every item and unit of the said model says (tool-package.md, *The said model*). */
type Said = { headline: string; badge: string; place: Place; collapsed: boolean };

/** One word segment of a changed field. */
type Segment = { op: string; text: string };

/** One changed field of an Entry. */
type Field = { field: string; place: Place; segments: Segment[] };

/** One unit of section text, or its removed template text. */
type Unit = Said & { kind: string; paragraphs?: string[] };

/** A changed diagram's sketches, paths relative to the cwd, and its change lines. */
type Preview = { svg_before: string | null; svg_after: string | null; changes: string[] };

/** A diagram preview's words: its two sketches' titles, and why it was not rendered. */
type Captions = { after: string; before: string; not_rendered: string | null };

/** One item of the said model, as `changes --json` writes it. */
type Item = Said & {
  kind: string;
  children: Item[];
  text?: string;
  fields?: Field[];
  units?: Unit[];
  preview?: Preview;
  captions?: Captions;
};

/** One file's block of the said model. */
type FileBlock = {
  file: string;
  header: string | null;
  counts_line: string | null;
  items: Item[];
  reworded_title: string | null;
  reworded: { headline: string; place: Place }[];
};

/** The write under review: its files, its said model per file, its diagrams' SVG texts. */
type Review = { files: string[]; cwd: string; blocks: FileBlock[]; svgs: Map<string, string> };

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

/** What `changes <file>… --json --preview` prints (tool-package.md, `--json`). */
type ChangesReport = { files: FileBlock[]; exit_code: number };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isPath = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

const isPlace = (value: unknown): value is Place =>
  isRecord(value) && typeof value.line === "number" && typeof value.side === "string";

const isSaid = (value: unknown): value is Said =>
  isRecord(value) &&
  typeof value.headline === "string" &&
  typeof value.badge === "string" &&
  isPlace(value.place) &&
  typeof value.collapsed === "boolean";

const isCaptions = (value: unknown): value is Captions =>
  isRecord(value) &&
  typeof value.after === "string" &&
  typeof value.before === "string" &&
  isPath(value.not_rendered);

function isPreview(value: unknown): value is Preview {
  return (
    isRecord(value) &&
    isPath(value.svg_before) &&
    isPath(value.svg_after) &&
    Array.isArray(value.changes) &&
    value.changes.every((change) => typeof change === "string")
  );
}

function isItem(value: unknown): value is Item {
  return (
    isSaid(value) &&
    typeof value.kind === "string" &&
    Array.isArray(value.children) &&
    value.children.every(isItem) &&
    (value.units === undefined || (Array.isArray(value.units) && value.units.every(isSaid))) &&
    (value.preview === undefined || isPreview(value.preview)) &&
    (value.captions === undefined || isCaptions(value.captions))
  );
}

function isFileBlock(value: unknown): value is FileBlock {
  return (
    isRecord(value) &&
    typeof value.file === "string" &&
    isPath(value.header) &&
    isPath(value.counts_line) &&
    isPath(value.reworded_title) &&
    Array.isArray(value.items) &&
    value.items.every(isItem) &&
    Array.isArray(value.reworded) &&
    value.reworded.every(
      (unit) => isRecord(unit) && typeof unit.headline === "string" && isPlace(unit.place),
    )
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
async function svgOf($: EngineInterface, file: string): Promise<string | null> {
  const text = await $.fs.read(file).catch(() => null);
  if (typeof text !== "string") return null;
  const start = text.indexOf("<svg");
  return start === -1 ? null : text.slice(start);
}

/** The previews of items, their children's included, in order. */
const previewsOf = (items: Item[]): Preview[] =>
  items.flatMap((item) => [...(item.preview ? [item.preview] : []), ...previewsOf(item.children)]);

/** The SVG texts of every preview of the write, by path. */
async function svgsOf($: EngineInterface, report: ChangesReport): Promise<Map<string, string>> {
  const svgs = new Map<string, string>();
  for (const preview of previewsOf(report.files.flatMap((file) => file.items))) {
    for (const file of [preview.svg_after, preview.svg_before]) {
      if (file === null || svgs.has(file)) continue;
      const svg = await svgOf($, file);
      if (svg !== null) svgs.set(file, svg);
    }
  }
  return svgs;
}

/** The width an SVG document gives in its `viewBox` or `width`, in its own units. */
function widthOf(svg: string): number {
  const box = /viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)/.exec(svg);
  const width = Number(box?.[1] ?? /width="([\d.]+)/.exec(svg)?.[1]);
  return Number.isFinite(width) && width > 0 ? width : WIDE;
}

/** Escapes the characters Markdown reads as markup in a link's text. */
const escaped = (text: string): string => text.replaceAll(/[\\[\]*_`<>]/gu, (c) => `\\${c}`);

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
      return { result: IN_TERMINAL };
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
      svgs: await svgsOf($, report),
    };
    opened.clear();
    await $.ui.open({ id: PANE, title: TITLE });
    $.ui.invalidate("ui.render");
    return { result: PANE_OPEN };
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
    const toggle = (key: string) => (
      <Button
        key={`show:${key}`}
        label={opened.has(key) ? "Hide" : "Show"}
        onPress={() => {
          if (!opened.delete(key)) opened.add(key);
          $.ui.invalidate("ui.render");
        }}
      />
    );
    /** A place: a link on the new side; on the old side plain text, never a link. */
    const place = (file: string, { line, side }: Place) =>
      side === "new" ? (
        <Markdown
          text={`[${escaped(`${file}:${line}`)}](${encodeURI(`file://${shown.cwd}/${file}`)}#L${line})`}
        />
      ) : (
        <Text dimColor>{`:${line}`}</Text>
      );
    /** A badge as the said model gives it. */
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

    /** A diagram's preview: After, then Before, at one scale; its change lines where neither draws. */
    const preview = (sketch: Preview, captions: Captions) => {
      const alt = sketch.changes.join("\n");
      const [after, before] = [sketch.svg_after, sketch.svg_before].map((file) =>
        file === null ? null : (shown.svgs.get(file) ?? null),
      );
      if (after === null && before === null)
        return [
          captions.not_rendered === null ? null : <Text>{captions.not_rendered}</Text>,
          <Text dimColor>{alt}</Text>,
        ];
      const widths = [after, before].map((svg) => (svg === null ? 0 : widthOf(svg)));
      const scale = WIDE / Math.max(...widths, 1);
      return [
        picture(captions.after, after ?? null, Math.round((widths[0] ?? 0) * scale), alt),
        picture(captions.before, before ?? null, Math.round((widths[1] ?? 0) * scale), alt),
      ];
    };

    /** A unit: its badge and place, then its headline and paragraphs, behind a button if collapsed. */
    const unitOf = (file: string, cardKey: string, unit: Unit) => {
      const key = `${cardKey}:${unit.kind}:${unit.place.line}`;
      const open = !unit.collapsed || opened.has(key);
      return (
        <Box key={key} flexDirection="column">
          <Box flexDirection="row">{badge(unit.badge)}</Box>
          {place(file, unit.place)}
          {unit.collapsed ? toggle(key) : null}
          {open ? <Text>{unit.headline}</Text> : null}
          {open ? (unit.paragraphs ?? []).map((text) => <Text dimColor>{text}</Text>) : null}
        </Box>
      );
    };

    /** One item's card: badge, headline and place, then the rest, its children's cards inside. */
    const card = (file: string, item: Item): unknown => {
      const key = `${file}:${item.kind}:${item.place.line}`;
      const open = !item.collapsed || opened.has(key);
      return (
        <Box key={key} flexDirection="column" borderStyle="round" paddingX={1}>
          <Box flexDirection="row">
            {badge(item.badge)}
            <Text bold> {item.headline}</Text>
          </Box>
          {place(file, item.place)}
          {item.collapsed ? toggle(key) : null}
          {open && item.text !== undefined ? <Text>{item.text}</Text> : null}
          {open ? (item.fields ?? []).map(segments) : null}
          {open ? (item.units ?? []).map((unit) => unitOf(file, key, unit)) : null}
          {open && item.preview !== undefined && item.captions !== undefined
            ? preview(item.preview, item.captions)
            : null}
          {open ? item.children.map((child) => card(file, child)) : null}
        </Box>
      );
    };

    return (
      <Box flexDirection="column">
        {shown.blocks.map((block) => (
          <Box flexDirection="column">
            <Text bold>{block.file}</Text>
            {block.counts_line === null ? null : <Text dimColor>{block.counts_line}</Text>}
          </Box>
        ))}
        <Box flexDirection="row">
          <Button key="yes" label="Yes, stage it" onPress={() => stage($, shown.files)} />
          <Button key="no" label="No, undo it" onPress={() => undo($, shown.files)} />
        </Box>
        {shown.blocks.map((block) =>
          block.header === null ? null : (
            <Box flexDirection="column">
              <Text bold>{block.header}</Text>
              {block.items.map((item) => card(block.file, item))}
              {block.reworded_title === null ? null : (
                <Box flexDirection="column" borderStyle="round" paddingX={1}>
                  <Text bold>{block.reworded_title}</Text>
                  {block.reworded.map((unit) => (
                    <Box flexDirection="column">
                      <Text>{unit.headline}</Text>
                      {place(block.file, unit.place)}
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          ),
        )}
      </Box>
    );
  });
};
