/**
 * The Setup record (`arc42.yml`) of a documentation unit: its zod schema, which is the one
 * definition of the record (the check validates against it, CR-SET-02, and the shipped
 * JSON Schema is generated from it), and the loader that locates every problem at a line.
 *
 * Problem messages follow the wording the CR-SET-02 cases under `tests/rules/` expect.
 */
import { isMap, isScalar, LineCounter, parseDocument } from "yaml";
import { z } from "zod";

import { FORMATS, type FormatName } from "../document/index.js";
import { FORMAT_NEEDED_BY } from "./sites/antora-format.js";
import { SITE_KINDS, type SiteKind } from "./sites/kinds.js";

export const RECORD_NAME = "arc42.yml";

/** Chapter keys of the chapter map, in document order. */
export const CHAPTER_KEYS = [
  "1",
  "1.1",
  "1.2",
  "1.3",
  "1.4",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "10.1",
  "10.2",
  "11",
  "12",
] as const;

export type ChapterKey = (typeof CHAPTER_KEYS)[number];

/** The plugin's ADR templates; any other `adr_template` value is the path of a custom file. */
export const PLUGIN_ADR_TEMPLATES = ["default", "nygard", "madr"] as const;

/** The `format` values: the page formats' names, sorted so the schema does not follow the registry's order. */
const FORMAT_NAMES: readonly FormatName[] = FORMATS.map(({ name }) => name).toSorted();

/** BCP-47 language tag, in the simple language[-subtag]* form. */
const LANGUAGE_TAG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/u;

/** Whether `Intl` takes the tag: the pattern alone also lets through a malformed one (`de-1`). */
function isLanguageTag(tag: string): boolean {
  try {
    return Intl.getCanonicalLocales(tag).length > 0;
  } catch {
    return false;
  }
}

/** Label key: dotted, lowercase kebab-case parts (`scenario.environment`, `section.1.4`). */
const LABEL_KEY = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)+$/u;
/** A tracker's URL pattern: holds the `{id}` a short reference's id replaces. */
const TRACKER_PATTERN = /\{id\}/u;

/** Runs a cross-field rule only on input whose fields are valid, so a wrong field reports once. */
const VALID_FIELDS = {
  when: (payload: { issues: readonly unknown[] }) => payload.issues.length === 0,
};

const site = z
  .strictObject({
    kind: z.enum(SITE_KINDS),
    playbook: z.string().nullable().optional(),
    presentation: z
      .enum(["plain", "styled"])
      .meta({
        description:
          "Where the documentation is read (ADR 0025): `styled` when a site generator the team controls publishes it, so the entry stylesheet is installed; `plain` for a forge's file view or a site another team owns. Absent reads as `plain`.",
      })
      .optional(),
  })
  .meta({ title: "Site", description: "How the unit is published." })
  .refine((value) => value.kind !== "antora" || Boolean(value.playbook), {
    message: "playbook is required when kind is antora",
    ...VALID_FIELDS,
  });

const systemPointer = z
  .strictObject({
    repo: z.string().min(1),
    branch: z.string().min(1),
    path: z.string().min(1),
  })
  .meta({
    title: "SystemPointer",
    description: "Where a subsystem's System documentation lives (plain setups).",
  });

const chapterTarget = z.strictObject({ page: z.string().min(1), anchor: z.string().min(1) }).meta({
  title: "ChapterTarget",
  description: "The page and anchor a chapter-map entry points at.",
});

const chapterEntry = z.union([chapterTarget, z.literal("absent")]);

const chapterMap = z
  .strictObject({
    "1": chapterEntry,
    // Optional: Setup records written before 1.1 had a key leave it out. Missing is not
    // `absent`: 1.1 is then found by its heading on chapter 1's page (`requirementsOverview`).
    "1.1": chapterEntry.optional(),
    "1.2": chapterEntry,
    "1.3": chapterEntry,
    "1.4": chapterEntry,
    "2": chapterEntry,
    "3": chapterEntry,
    "4": chapterEntry,
    "5": chapterEntry,
    "6": chapterEntry,
    "7": chapterEntry,
    "8": chapterEntry,
    "9": chapterEntry,
    "10": chapterEntry,
    "10.1": chapterEntry,
    "10.2": chapterEntry,
    "11": chapterEntry,
    "12": chapterEntry,
  } satisfies Record<ChapterKey, z.ZodType>)
  .meta({
    title: "ChapterMap",
    description: "One entry per chapter key: `{page, anchor}` or `absent`.",
  });

/** Cross-field rules, repeated as JSON Schema conditions for editors. */
const SCHEMA_CONDITIONS = [
  {
    if: {
      required: ["site"],
      properties: { site: { required: ["kind"], properties: { kind: { const: "antora" } } } },
    },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema's if/then keyword, never awaited
    then: {
      properties: { format: { const: FORMAT_NEEDED_BY.antora }, diagram_bridge: { const: false } },
    },
  },
  {
    if: {
      required: ["mode", "site"],
      properties: {
        mode: { const: "subsystem" },
        site: { required: ["kind"], properties: { kind: { const: "plain" } } },
      },
    },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema's if/then keyword, never awaited
    then: { required: ["system"], properties: { system: { type: "object" } } },
    else: { properties: { system: { type: "null" } } },
  },
  {
    if: {
      required: ["site"],
      properties: { site: { required: ["kind"], properties: { kind: { const: "plain" } } } },
    },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema's if/then keyword, never awaited
    then: { not: { required: ["diagram_style"] } },
  },
];

/** The cross-field rules of the record, each with its message. */
function crossFieldProblems(record: {
  site: { kind: SiteKind };
  format: string;
  mode: string;
  diagram_bridge: boolean;
  diagram_style?: string | undefined;
  system?: unknown;
}): string | null {
  const needed = FORMAT_NEEDED_BY[record.site.kind];
  if (needed !== null && record.format !== needed) {
    return `site.kind ${record.site.kind} needs format ${needed}`;
  }
  if (record.diagram_bridge && record.site.kind !== "plain") {
    return "diagram_bridge is true only with site.kind plain";
  }
  if (record.diagram_style !== undefined && record.site.kind !== "antora") {
    return "diagram_style is allowed only with site.kind antora";
  }
  const needsSystem = record.mode === "subsystem" && record.site.kind === "plain";
  const hasSystem = record.system !== undefined && record.system !== null;
  if (needsSystem && !hasSystem) return "system is required for a subsystem with site.kind plain";
  if (!needsSystem && hasSystem)
    return "system is allowed only for a subsystem with site.kind plain";
  return null;
}

export const setupRecordSchema = z
  .strictObject({
    version: z.literal(1),
    mode: z.enum(["single-repo", "system", "subsystem"]),
    format: z.enum(FORMAT_NAMES),
    site,
    language: z
      .string()
      .regex(LANGUAGE_TAG, { abort: true })
      .refine(isLanguageTag, { message: "not a valid BCP-47 language tag" }),
    system: systemPointer.nullable().optional(),
    chapters: chapterMap,
    labels: z.record(z.string().regex(LABEL_KEY), z.string()).optional(),
    diagram_bridge: z.boolean(),
    adr_template: z
      .string()
      .min(1)
      .meta({
        description: `The body form of chapter 9 ADRs: ${PLUGIN_ADR_TEMPLATES.map((name) => `\`${name}\``).join(", ")}, or the path of a custom ADR template file relative to the unit folder. Absent: \`default\`, or in a Subsystem documentation the System documentation's value.`,
        examples: [
          ...PLUGIN_ADR_TEMPLATES,
          ...FORMATS.map(({ suffixes: [suffix] }) => `adr-template${suffix}`),
        ],
      })
      .optional(),
    adr_pages: z
      .string()
      .min(1)
      .meta({
        description:
          "The ADR folder when chapter 9 keeps one ADR per page: on a plain Site a folder path relative to the unit folder, anywhere in the unit's repository; under Antora a module of the unit's component (`adr`, read from `modules/adr/pages/`) or a folder inside one, written `<module>/<folder>` (`ROOT/adr`, read from `modules/ROOT/pages/adr/`). Absent: every ADR is a sub-heading of the chapter 9 page. Not inherited by a Subsystem documentation.",
        examples: ["adr", "../../doc/adr", "ROOT/adr"],
      })
      .optional(),
    trackers: z
      .record(z.string().min(1), z.string().regex(TRACKER_PATTERN))
      .meta({
        description:
          "Short-reference prefix → URL pattern holding `{id}`, for *Work items* in ADRs and risk items: `SHOP-123` resolves to the `SHOP-` pattern with `{id}` replaced by `123`. A Subsystem documentation inherits its System documentation's map; its own entries override per prefix.",
        examples: [
          {
            "SHOP-": "https://example.atlassian.net/browse/SHOP-{id}",
            "#": "https://github.com/example/shop/issues/{id}",
          },
        ],
      })
      .optional(),
    diagram_style: z
      .string()
      .min(1)
      .meta({
        description:
          "Antora only: the file name of the partial in modules/ROOT/partials/ that is the unit's style file, whatever the diagrams include (ADR 0029); written by `arc42-setup` in every System or Single-repo documentation. Without it the style is not decided (CR-STY-16); a Subsystem documentation reads its System documentation's and ignores its own (CR-STY-34).",
        examples: ["diagram-style.d2"],
      })
      .optional(),
  })
  .meta({
    title: "arc42-companion Setup record (arc42.yml)",
    description: "The committed setup of one documentation unit (ADR 0009).",
    allOf: SCHEMA_CONDITIONS,
  })
  .superRefine((record, context) => {
    const message = crossFieldProblems(record);
    if (message !== null) context.addIssue({ code: "custom", message, input: record });
  }, VALID_FIELDS);

export type SetupRecord = z.output<typeof setupRecordSchema>;
export type ChapterTarget = z.output<typeof chapterTarget>;

/**
 * The Setup record's JSON Schema, as shipped in `schema/arc42.schema.json`;
 * `scripts/setup-record-schema.mjs` writes and checks it from the build.
 * @public (knip: used from the build, which knip does not map to this file)
 */
export function setupRecordJsonSchema(): string {
  return `${JSON.stringify(z.toJSONSchema(setupRecordSchema, { io: "input" }), null, 2)}\n`;
}

/** One way an `arc42.yml` breaks its schema, at a line of the file. */
export interface RecordProblem {
  line: number;
  message: string;
}

/** An `arc42.yml` as read: the record when valid, else its problems. */
export interface RecordFile {
  /** The record, or null when it breaks its schema. */
  valid: SetupRecord | null;
  problems: readonly RecordProblem[];
  /** The line of a key path in the file; the nearest enclosing key's line, else 1. */
  lineOf(...path: string[]): number;
}

/** Key path → line of every mapping key in the document. */
function keyLines(
  node: unknown,
  counter: LineCounter,
  prefix: string[],
  lines: Map<string, number>,
): void {
  if (!isMap(node)) return;
  for (const pair of node.items) {
    const key: unknown = pair.key;
    if (!isScalar(key)) continue;
    const keyPath = [...prefix, String(key.value)];
    lines.set(keyPath.join("\0"), counter.linePos(key.range?.[0] ?? 0).line);
    keyLines(pair.value, counter, keyPath, lines);
  }
}

function recordFile(
  valid: SetupRecord | null,
  problems: readonly RecordProblem[],
  lines: ReadonlyMap<string, number>,
): RecordFile {
  return {
    valid,
    problems,
    lineOf(...path: string[]): number {
      for (let length = path.length; length > 0; length -= 1) {
        const line = lines.get(path.slice(0, length).join("\0"));
        if (line !== undefined) return line;
      }
      return 1;
    },
  };
}

/**
 * One zod issue (parsed with `reportInput`) as problems: its key path and message. zod's own
 * message serves, except where it would not tell the author what to do: a missing field, an
 * unknown field (one problem per key, at its line), a key of `labels` that is no Label key,
 * and a chapter entry.
 */
function describeIssue(
  issue: z.core.$ZodIssue,
  path: readonly PropertyKey[] = [],
): { path: string[]; message: string }[] {
  const at = [...path, ...issue.path].map(String);
  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((key) => ({ path: [...at, key], message: "unknown field" }));
  }
  if (issue.input === undefined && issue.code !== "custom")
    return [{ path: at, message: "required" }];
  if (issue.code === "invalid_key") {
    const message =
      at[0] === "labels"
        ? "not a Label key (dotted lowercase kebab-case: scenario.environment)"
        : (issue.issues[0]?.message ?? issue.message);
    return [{ path: at, message }];
  }
  if (issue.code === "invalid_union") {
    // A chapter entry: a map is read as a target, anything else as `absent`.
    const { input } = issue;
    return typeof input === "object" && input !== null && !Array.isArray(input)
      ? (issue.errors[0] ?? []).flatMap((inner) => describeIssue(inner, at))
      : [{ path: at, message: "should be `absent` or a map with page and anchor" }];
  }
  return [{ path: at, message: issue.message }];
}

/** Read and validate the text of an `arc42.yml`. */
export function loadRecord(text: string): RecordFile {
  const counter = new LineCounter();
  // YAML 1.1, as PyYAML reads it; a repeated key keeps its last value, as PyYAML does.
  const document = parseDocument(text, { version: "1.1", uniqueKeys: false, lineCounter: counter });
  const error = document.errors[0];
  if (error !== undefined) {
    const line = error.linePos?.[0].line ?? 1;
    const problem = error.message.split("\n")[0] ?? error.message;
    return recordFile(null, [{ line, message: `not valid YAML: ${problem}` }], new Map());
  }
  const lines = new Map<string, number>();
  keyLines(document.contents, counter, [], lines);
  const data: unknown = document.toJS();
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return recordFile(null, [{ line: 1, message: "expected a mapping of fields" }], lines);
  }
  const parsed = setupRecordSchema.safeParse(data, { reportInput: true });
  if (parsed.success) return recordFile(parsed.data, [], lines);
  const locator = recordFile(null, [], lines);
  const problems = new Map<string, RecordProblem>();
  for (const issue of parsed.error.issues) {
    for (const { path, message } of describeIssue(issue)) {
      const where = path.join(".");
      const problem = {
        line: locator.lineOf(...path),
        message: where === "" ? message : `${where}: ${message}`,
      };
      problems.set(`${problem.line}\0${problem.message}`, problem);
    }
  }
  return recordFile(null, [...problems.values()], lines);
}
