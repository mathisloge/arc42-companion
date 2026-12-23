/**
 * Labels: the fixed wording of the strict forms, English plus a unit's overrides.
 *
 * `shared/arc42-cc-by-sa/en/labels.yml` defines which Label keys exist. The npm package
 * ships that file (`files` in `package.json`), so the check parses the strict forms from
 * the same source the skills read. `ts/labels/` and `build/labels/` both sit two levels
 * below the package root, so one relative path finds the file in development and installed.
 * v1 ships English only: a unit in another language reads the English text of every Label
 * its `labels:` does not override (documentation-structure.md section 10). The help text of
 * each chapter-map key (`help.md`, and the plugin's `help-1.4.md`) ships the same way.
 */
import { existsSync, readFileSync } from "node:fs";

import { parse } from "yaml";
import { z } from "zod";

const ENGLISH_FILE = new URL("../../shared/arc42-cc-by-sa/en/labels.yml", import.meta.url);

/** The English Labels as a map from key to text, in the file's order. */
const english: Readonly<Record<string, string>> = z
  .record(z.string(), z.string())
  .parse(parse(readFileSync(ENGLISH_FILE, "utf8")));

/** How the check compares Label texts: without case. */
function fold(text: string): string {
  return text.toLowerCase();
}

/** The English text of each Label key, by its folded text. */
const keysByText = new Map<string, string[]>();
for (const [key, text] of Object.entries(english)) {
  keysByText.set(fold(text), [...(keysByText.get(fold(text)) ?? []), key]);
}

/** The Labels of one unit: the English Labels with the unit's `labels:` entries on top. */
export interface Labels {
  readonly language: string;
  /** The text of a Label: its override, else the English text. */
  text(key: string): string;
  /**
   * The keys of the Labels whose English text is `text`, without regard to case. An override is
   * not matched: this finds English wording left in a translated page.
   */
  keysOf(text: string): readonly string[];
  /** Whether the unit's `labels:` has an entry for the key. */
  overridden(key: string): boolean;
  /**
   * The help text of a chapter-map key, as a scaffolded page carries it: the key's section of
   * `shared/arc42-cc-by-sa/<language>/help.md`, English where the package has none, and
   * `shared/companion/help-1.4.md` for 1.4. Empty for a key without help.
   */
  help(key: string): string;
}

/**
 * The Labels of a unit in `language` whose `labels:` entries (its own, and its system's) are
 * `overrides`. It takes plain values and no unit, because `workspace` imports this module.
 */
export function labelsFor(language: string, overrides: Readonly<Record<string, string>>): Labels {
  const texts = new Map(Object.entries({ ...english, ...overrides }));
  return {
    language,
    text(key) {
      const text = texts.get(key);
      if (text === undefined) throw new Error(`not a Label key: ${key}`);
      return text;
    },
    keysOf: (text) => keysByText.get(fold(text)) ?? [],
    overridden: (key) => Object.hasOwn(overrides, key),
    help: (key) => helpText(language, key),
  };
}

const SHARED = new URL("../../shared/", import.meta.url);
/** 1.4's help is the plugin's own, apart from the template's (documentation-structure.md section 8). */
const HELP_14 = "1.4";
const HELP_HEADING = /^## (\S+)\s*$/u;

/** Per help file, the help text of each chapter-map key; the file read once. */
const helpFiles = new Map<string, ReadonlyMap<string, string>>();

/** The help text of each key in a help file (`## <key>` sections); empty when the file does not exist. */
function helpSections(file: string): ReadonlyMap<string, string> {
  const known = helpFiles.get(file);
  if (known !== undefined) return known;
  const sections = new Map<string, string>();
  const url = new URL(file, SHARED);
  if (existsSync(url)) {
    let key: string | null = null;
    for (const line of readFileSync(url, "utf8").split(/\r?\n/u)) {
      const heading = HELP_HEADING.exec(line)?.[1];
      if (heading !== undefined) key = heading;
      else if (key !== null) sections.set(key, `${sections.get(key) ?? ""}${line}\n`);
    }
  }
  helpFiles.set(file, sections);
  return sections;
}

/** The help text of a chapter-map key in a language, else in its primary language, else in English. */
function helpText(language: string, key: string): string {
  if (key === HELP_14) return (helpSections("companion/help-1.4.md").get(key) ?? "").trim();
  const primary = language.split("-")[0] ?? language;
  for (const folder of [language, primary, "en"]) {
    const text = helpSections(`arc42-cc-by-sa/${folder}/help.md`).get(key);
    if (text !== undefined) return text.trim();
  }
  return "";
}
