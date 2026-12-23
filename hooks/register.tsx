/**
 * The review-pane mod (ADR 0026, ADR 0027, ADR 0028, packaging §1): an optional Claude Code
 * extra that no skill depends on. A skill calls its `review_write` tool with the paths of one
 * write's files during a git Write review. Where only the terminal draws, the tool opens
 * nothing and returns at once. On every other surface the mod runs one
 * `changes <file>… --json --preview` through the CLI `chooseCli` picks (`choose-cli.ts`) and
 * opens a pane beside the chat that draws the output's review view (`draw-view.ts`), when its
 * format is the pane's own. This file keeps only what needs the engine, whose `claude-code`
 * types exist only in the mod runtime, so it stays outside the `tsconfig`: the drawing
 * interface in the engine's elements, the Yes and No buttons, git, and the wiring of the choice
 * of CLI to the engine's file and process calls. Yes runs `git add`, No runs `git restore`
 * and deletes new files; both start the next turn.
 */
import type {
  ClientElements,
  ElementConstructor,
  EngineInterface,
  Register,
  SvgProps,
} from "claude-code";

import { chooseCli } from "./choose-cli";
import { drawView, FAILED, viewOf } from "./draw-view";
import type { Draw, Look, ReviewView } from "./draw-view";

const TOOL = "review_write";
const PANE = "review-write";
/** What `review_write` returns where only the terminal draws (packaging §1). */
const IN_TERMINAL = "No review pane in the terminal: take the answer in chat.";
/** What `review_write` returns once the pane shows the write. */
const PANE_OPEN =
  "The review pane shows the write. The user answers with its buttons or in the chat.";
/** The most characters an `Svg` element takes. */
const SVG_LIMIT = 131072;
/** How long a CLI call may take: probing `npx` can take minutes. */
const TIMEOUT_MS = 120_000;

/** The write under review: its files, the folder `changes` ran in, and its review view. */
type Review = { files: string[]; cwd: string; view: ReviewView };

let review: Review | undefined;
/** The keys of the collapsed cards the user opened. */
const opened = new Set<string>();
/**
 * The CLI to run, kept once chosen for the mod load: the root and version cannot change before
 * a reload. A failed choice is not kept, so the next write tries again.
 */
let cli: readonly string[] | undefined;

/** The CLI of the plugin's own tree (`chooseCli`), through the engine's file and process calls. */
async function cliOf($: EngineInterface): Promise<readonly string[] | null> {
  if (cli !== undefined) return cli;
  const root = $.plugin.root;
  const manifest: unknown = JSON.parse(await $.fs.read(`${root}/.claude-plugin/plugin.json`));
  const version = (manifest as { version?: unknown }).version;
  if (typeof version !== "string") return null;
  const chosen = await chooseCli({
    root,
    version,
    exists: (file) => $.fs.exists(file),
    run: (argv) => $.process.run([...argv], { timeoutMs: TIMEOUT_MS }),
  });
  if (chosen !== null) cli = chosen;
  return chosen;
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

/** The write cannot be shown: forget it, close the pane, and say so. */
async function fail($: EngineInterface, text: string): Promise<void> {
  review = undefined;
  opened.clear();
  await $.ui.close({ id: PANE });
  await $.ui.toast(text);
}

/** No pane for this write: say so on screen and to the model, so the answer is taken in chat. */
async function refuse($: EngineInterface, text: string): Promise<{ deny: string }> {
  await $.ui.toast(text);
  return { deny: text };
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

/** Each look of the view in this surface's text props. */
const LOOKS: Record<Look, Record<string, unknown>> = {
  plain: {},
  muted: { dimColor: true },
  strong: { weight: "semibold" },
  name: { size: "heading", weight: "bold" },
  small: { dimColor: true, size: "footnote" },
  removed: { color: "error" },
  add: { backgroundColor: "diffAddedWord" },
  del: { backgroundColor: "diffRemovedWord", strikethrough: true },
};
/** Each badge tone in this surface's colours. */
const TONES = { added: "success", removed: "error", moved: "suggestion", changed: "warning" };

/**
 * A row of `Box` that never wraps (the pane's rows wrapped by default): `fixed` keeps its
 * width, at least `minWidth`, and `grows` takes what is left, wrapping inside it. `fixed` comes
 * first, or last with `fixedLast`; `grows` lays out its children as a column at its own width,
 * so a long word breaks there. Each part keeps its own height, at the top of the row.
 */
function rowOf(
  Box: ClientElements["Box"],
  fixed: unknown,
  grows: unknown,
  { fixedLast = false, minWidth }: { fixedLast?: boolean; minWidth?: number } = {},
): unknown {
  const kept = (
    <Box flexShrink={0} minWidth={minWidth}>
      {fixed}
    </Box>
  );
  const rest = (
    <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
      {grows}
    </Box>
  );
  return (
    <Box
      flexDirection="row"
      flexWrap="nowrap"
      alignItems="flex-start"
      justifyContent="space-between"
      gap={1}
    >
      {fixedLast ? rest : kept}
      {fixedLast ? kept : rest}
    </Box>
  );
}

/**
 * The drawing interface in a surface's elements; `Svg` is undefined where the surface has none.
 * A toggle opens or closes its card and draws the pane again; a link opens the file at its line.
 */
function drawWith(
  {
    Box,
    Text,
    Button,
    Markdown,
    Svg,
  }: Pick<ClientElements, "Box" | "Text" | "Button" | "Markdown"> & {
    Svg?: ElementConstructor<SvgProps>;
  },
  $: EngineInterface,
  cwd: string,
): Draw<unknown> {
  return {
    // Each run is a text inside the line, so a background covers its words, never the line's width.
    text: (runs) => (
      <Text>
        {runs.map((run) => (
          <Text {...LOOKS[run.look]}>{run.text}</Text>
        ))}
      </Text>
    ),
    badge: (text, tone) => (
      <Text>
        <Text backgroundColor={TONES[tone]} color="inverseText" size="footnote" weight="semibold">
          {` ${text} `}
        </Text>
      </Text>
    ),
    link: (label, { file, line }) => (
      <Markdown text={`[${escaped(label)}](${encodeURI(`file://${cwd}/${file}`)}#L${line})`} />
    ),
    sketch: ({ svg, width, alt }) =>
      Svg !== undefined && svg.length <= SVG_LIMIT ? (
        <Svg source={svg} alt={alt} width={width} />
      ) : (
        <Text dimColor>{alt}</Text>
      ),
    toggle: (key, label) => (
      <Button
        key={`show:${key}`}
        label={label}
        onPress={() => {
          if (!opened.delete(key)) opened.add(key);
          $.ui.invalidate("ui.render");
        }}
      />
    ),
    column: (children, { key, frame = false, spaced = false } = {}) =>
      frame ? (
        <Box key={key} flexDirection="column" borderStyle="round" borderDimColor paddingX={1}>
          {children}
        </Box>
      ) : (
        <Box key={key} flexDirection="column" gap={spaced ? 1 : 0}>
          {children}
        </Box>
      ),
    head: (badge, name, end) => {
      const start = name === null ? badge : rowOf(Box, badge, name);
      return end === null ? start : rowOf(Box, end, start, { fixedLast: true });
    },
    field: (label, value) => rowOf(Box, label, value, { minWidth: 13 }),
    item: (content) => rowOf(Box, <Text>•</Text>, content),
  };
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
    const run = await cliOf($);
    if (run === null) return refuse($, "The arc42-companion CLI cannot run; no review pane.");
    const changes = await $.process.run([...run, "changes", ...files, "--json", "--preview"], {
      timeoutMs: TIMEOUT_MS,
    });
    if (changes.exitCode !== 0) return refuse($, `changes failed: ${changes.stderr.trim()}`);
    const found = viewOf(changes.stdout);
    if ("failure" in found) return refuse($, found.failure);
    review = { files, cwd: await $.session.cwd(), view: found.view };
    opened.clear();
    await $.ui.open({ id: PANE, title: found.view.title });
    $.ui.invalidate("ui.render");
    return { result: PANE_OPEN };
  }).catch(($, e, next) =>
    next.called
      ? // oxlint-disable-next-line promise/no-callback-in-promise -- the mod API's error handler, not a Promise: `next` hands the error on
        next(e)
      : refuse($, FAILED),
  );

  on("ui.render", { component: "Pane", requestId: PANE }, ($, e) => {
    const elements = $.ui.resolve(e);
    const { Box, Text, Button, Markdown } = elements;
    // The terminal has no `Svg`: there, and for an SVG too large to draw, the alt text shows.
    const Svg = e.surface !== "terminal" && "Svg" in elements ? elements.Svg : undefined;
    const shown = review;
    if (shown === undefined) return <Text dimColor>No write to review.</Text>;

    const draw = drawWith({ Box, Text, Button, Markdown, Svg }, $, shown.cwd);

    const answer = (
      <Box flexDirection="row" gap={1}>
        <Button key="yes" label="Yes, stage it" onPress={() => stage($, shown.files)} />
        <Button key="no" label="No, undo it" onPress={() => undo($, shown.files)} />
      </Box>
    );
    try {
      return drawView(shown.view, draw, { opened, answer });
    } catch {
      void fail($, FAILED);
      return <Text dimColor>No write to review.</Text>;
    }
  });
};
