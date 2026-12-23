/**
 * The CLI: the package's one external seam. `run` parses the arguments, calls the
 * subcommand and turns its outcome into an exit code; the `bin` calls it with the process. Tests
 * may import no other file of `ts/` (dependency-cruiser holds them to it), so what they
 * need is exported here.
 */
import { readFileSync } from "node:fs";

import { Command, CommanderError } from "@commander-js/extra-typings";

import { bridgeVerify } from "../commands/bridge.js";
import { changes } from "../commands/changes.js";
import { contrast } from "../commands/contrast.js";
import { d2 } from "../commands/d2.js";
import { d2Preview } from "../commands/d2-preview.js";
import { d2ReadBack } from "../commands/d2-read-back.js";
import { systemBrowser } from "../commands/browser.js";
import { vsCodeEditor } from "../commands/editor.js";
import { markup } from "../commands/markup.js";
import { place } from "../commands/place.js";
import { q42 } from "../commands/q42.js";
import { todos } from "../commands/todos.js";
import { tree } from "../commands/tree.js";
import {
  check,
  EnvironmentError,
  gitFetcher,
  ParserUnavailable,
  parseOwner,
  UsageError,
  type Fetcher,
  type Io,
  type SkillOwner,
} from "../commands/index.js";

export { gitFetcher, systemBrowser, vsCodeEditor, type Fetcher, type Io };
/** The real D2.js, the `Io.d2` a run takes when none is given. */
export { loadD2 } from "../diagrams/index.js";

/** The package's version, which is the plugin's version. */
function packageVersion(): string {
  // ts/cli/ in development and build/cli/ when installed sit two levels below package.json.
  const file = new URL("../../package.json", import.meta.url);
  const manifest: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (typeof manifest === "object" && manifest !== null && "version" in manifest) {
    if (typeof manifest.version === "string") return manifest.version;
  }
  throw new Error(`${file.pathname}: no version`);
}

/** The failures that are the user's or the machine's: a message and exit code 2, no stack. */
const EXPECTED = [UsageError, EnvironmentError, ParserUnavailable];

const UNIT_HELP = "Only this unit folder, relative to the working directory; repeat for more.";
const OWNER_HELP = "Report only what this skill, or user, owns; repeat for more.";

/** Collects a repeated option's values in the order given. */
function collect(value: string, previous: readonly string[] = []): string[] {
  return [...previous, value];
}

/** Collects the repeated `--owner`, each parsed to the owner it names. */
function collectOwner(value: string, previous: readonly SkillOwner[]): SkillOwner[] {
  return [...previous, parseOwner(value)];
}

/** Run the CLI with `argv` (without the node and script paths) and return its exit code. */
export async function run(argv: readonly string[], io: Io): Promise<number> {
  let exitCode = 0;
  const program = new Command("arc42-companion")
    .description("Deterministic tooling for the arc42-companion Claude Code plugin.")
    .version(packageVersion())
    .exitOverride()
    // Options belong to the command they follow: `--id` after `d2 read-back` is read-back's.
    .enablePositionalOptions()
    .configureOutput({
      writeOut: (text) => io.stdout.write(text),
      writeErr: (text) => io.stderr.write(text),
    });
  program
    .command("check")
    .description("Run every Check rule over every unit under the working directory.")
    .option("--json", "Write the findings as JSON.")
    .option("--offline", "Fetch no other repository; targets only a fetch reaches stay unverified.")
    .option("--code", "Also compare chapter 5 with the repository's top-level folders.")
    .option("--unit <folder>", UNIT_HELP, collect, [])
    .option("--owner <skill>", OWNER_HELP, collectOwner, [])
    .action(async (options) => {
      exitCode = await check(
        {
          json: options.json === true,
          offline: options.offline === true,
          code: options.code === true,
          units: options.unit,
          owners: options.owner,
        },
        io,
      );
    });
  const d2Command = program
    .command("d2")
    .description("Ready the D2 diagrams of a page in place: style block, format, validate.")
    .argument("<page>", "The Markdown or AsciiDoc page, relative to the working directory.")
    .option("--id <diagram-id>", "Only the diagram with this id.")
    .option("--json", "Write the result as JSON.")
    .action(async (page, options) => {
      exitCode = await d2({ page, id: options.id, json: options.json === true }, io);
    });
  d2Command
    .command("read-back")
    .description("Read the D2 diagrams of a page back as text from the compiled graph.")
    .argument("<page>", "The Markdown or AsciiDoc page, relative to the working directory.")
    .option("--id <diagram-id>", "Only the diagram with this id.")
    .option("--json", "Write the result as JSON.")
    .action(async (page, options) => {
      exitCode = await d2ReadBack({ page, id: options.id, json: options.json === true }, io);
    });
  d2Command
    .command("preview")
    .description(
      "Render a changed diagram before and after into .arc42/sketch/ and list the change.",
    )
    .argument("<page>", "The Markdown or AsciiDoc page, relative to the working directory.")
    .option("--id <diagram-id>", "Only the diagram with this id.")
    .option("--before <file>", "Compare with this file instead of git's index.")
    .option("--json", "Write the result as JSON.")
    .action(async (page, options) => {
      exitCode = await d2Preview(
        { page, id: options.id, before: options.before, json: options.json === true },
        io,
      );
    });
  program
    .command("bridge")
    .description("The Diagram bridge of the units under the working directory.")
    .command("verify")
    .description("Check every bridge hash and SVG and find orphan SVGs; changes nothing.")
    .option("--json", "Write the result as JSON.")
    .action(async (options) => {
      exitCode = await bridgeVerify({ json: options.json === true }, io);
    });
  program
    .command("q42")
    .description("List the Q42 tags, filter them by dimension, or resolve a synonym.")
    .option("--dimension <tag>", "List only the characteristics tagged with this dimension.")
    .option("--resolve <tag>", "Resolve a tag, name or synonym to its canonical Q42 tag.")
    .option("--json", "Write the result as JSON.")
    .action((options) => {
      exitCode = q42(
        { dimension: options.dimension, resolve: options.resolve, json: options.json === true },
        io,
      );
    });
  program
    .command("tree")
    .description("Print the chapter 10 quality tree of a unit as D2, or write it into 10.1.")
    .argument(
      "<unit-folder>",
      "The documentation unit's folder, relative to the working directory.",
    )
    .option("--write", "Replace the quality tree in 10.1 (the comment and the block under it).")
    .option("--json", "Write the result as JSON.")
    .action(async (unitFolder, options) => {
      exitCode = await tree(
        { unitFolder, write: options.write === true, json: options.json === true },
        io,
      );
    });
  program
    .command("todos")
    .description("List the Open points of every unit under the working directory.")
    .option("--json", "Write the Open points as JSON.")
    .option("--unit <folder>", UNIT_HELP, collect, [])
    .option("--owner <skill>", OWNER_HELP, collectOwner, [])
    .action(async (options) => {
      exitCode = await todos(
        { json: options.json === true, units: options.unit, owners: options.owner },
        io,
      );
    });
  program
    .command("place")
    .description("Print the place of one line of a page: Page › section — path:line.")
    .argument("<file:line>", "The page, relative to the working directory, and the line.")
    .option("--new", "The place of an Entry not written yet, after the given line.")
    .action(async (where, options) => {
      exitCode = await place({ where, added: options.new === true }, io);
    });
  program
    .command("changes")
    .description("Print the Change summary of one write, grouped by Entry, with each place.")
    .argument("<file...>", "The files of the write, relative to the working directory.")
    .option(
      "--proposed <copy>",
      "The proposed copy of a file, once per file in the same order (workspace fallback).",
      (copy: string, copies: string[]) => [...copies, copy],
      [] as string[],
    )
    .option("--open", "Inside VS Code, open each file's diff view and its diagrams' preview PNGs.")
    .option(
      "--preview",
      "Render the before and after of every changed diagram into .arc42/sketch/, as d2 preview does.",
    )
    .option("--json", "Write the Change summary as JSON.")
    .action(async (files, options) => {
      exitCode = await changes(
        {
          files,
          proposed: options.proposed,
          open: options.open === true,
          preview: options.preview === true,
          json: options.json === true,
        },
        io,
      );
    });
  program
    .command("markup")
    .description("Exit 1 when the text on stdin holds page markup of the format, and print it.")
    .requiredOption("--format <format>", "The page format, as the Setup record names it.")
    .action(async (options) => {
      exitCode = await markup({ format: options.format }, io);
    });
  program
    .command("contrast")
    .description("Print the contrast ratio of colours on backgrounds, and the limits it misses.")
    .argument("<colour...>", 'The colours, as quoted hex values ("#0f766e").')
    .requiredOption("--on <background>", "A background; repeat for more.", collect)
    .action((colours, options) => {
      exitCode = contrast({ colours, backgrounds: options.on }, io);
    });
  try {
    await program.parseAsync([...argv], { from: "user" });
    return exitCode;
  } catch (error) {
    if (error instanceof CommanderError) return error.exitCode === 0 ? 0 : 2;
    if (EXPECTED.some((kind) => error instanceof kind) && error instanceof Error) {
      io.stderr.write(`${error.message}\n`);
      return 2;
    }
    throw error;
  }
}
