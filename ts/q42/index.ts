/**
 * The Q42 characteristic list: tags, dimensions and synonyms.
 *
 * The list is CC BY-SA data (`data/q42/characteristics.yml`, with its own LICENSE and
 * ATTRIBUTION.md beside it, same upstream pin as the rest of the repository). It holds
 * names, dimension tags, page URLs and the synonym to canonical mapping, and no
 * definitions. The `q42` subcommand and CR-QG-08 read it through `Q42`. `ts/q42/` and
 * the bundle in `build/cli/` both sit two levels below the package root, so one relative path
 * finds the file in development and installed; `package.json` ships `data/`.
 */
import { readFileSync } from "node:fs";

import { parse } from "yaml";
import { z } from "zod";

const LIST_FILE = new URL("../../data/q42/characteristics.yml", import.meta.url);

const listSchema = z.object({
  dimensions: z.array(z.object({ tag: z.string(), url: z.string() })),
  characteristics: z.array(
    z.object({
      tag: z.string(),
      name: z.string(),
      dimensions: z.array(z.string()),
      url: z.string(),
    }),
  ),
  /** Synonym tag → canonical tag. */
  synonyms: z.record(z.string(), z.string()),
});

/** A Q42 dimension or characteristic, with the synonyms that resolve to it. */
export interface Q42Entry {
  /** `#safe` */
  readonly tag: string;
  readonly kind: "dimension" | "characteristic";
  readonly name: string;
  /** Empty for a dimension. */
  readonly dimensions: readonly string[];
  readonly url: string;
  readonly synonyms: readonly string[];
}

/** A tag, name or synonym written as a Q42 tag, such as `#high-availability`. */
function tagOf(text: string): string {
  return `#${text
    .trim()
    .replace(/^#+/u, "")
    .trim()
    .replace(/[\s_]+/gu, "-")
    .toLowerCase()}`;
}

function load(): { entries: readonly Q42Entry[]; canonicalOf: ReadonlyMap<string, string> } {
  const data = listSchema.parse(parse(readFileSync(LIST_FILE, "utf8")));
  const synonymsOf = new Map<string, string[]>();
  for (const [synonym, canonical] of Object.entries(data.synonyms)) {
    synonymsOf.set(canonical, [...(synonymsOf.get(canonical) ?? []), synonym]);
  }
  const entries: Q42Entry[] = [
    ...data.dimensions.map(({ tag, url }) => ({
      tag,
      kind: "dimension" as const,
      name: tag.replace(/^#+/u, ""),
      dimensions: [],
      url,
      synonyms: [],
    })),
    ...data.characteristics.map(({ tag, name, dimensions, url }) => ({
      tag,
      kind: "characteristic" as const,
      name,
      dimensions,
      url,
      synonyms: (synonymsOf.get(tag) ?? []).toSorted(),
    })),
  ];
  return { entries, canonicalOf: new Map(Object.entries(data.synonyms)) };
}

let loaded: ReturnType<typeof load> | null = null;

/** The list, read when it is first asked for. */
const list = (): ReturnType<typeof load> => (loaded ??= load());

/** The entry a tag, name or synonym stands for, or null when it is unknown. */
function resolve(text: string): Q42Entry | null {
  const { entries, canonicalOf } = list();
  const tag = tagOf(text);
  const canonical = canonicalOf.get(tag) ?? tag;
  return entries.find((entry) => entry.tag === canonical) ?? null;
}

/** The characteristics tagged with a dimension; null when `tag` is not one of the nine dimensions. */
function inDimension(tag: string): readonly Q42Entry[] | null {
  const wanted = resolve(tag);
  if (wanted?.kind !== "dimension") return null;
  return list().entries.filter((entry) => entry.dimensions.includes(wanted.tag));
}

/** The Q42 list of the package. */
export const Q42 = Object.freeze({
  /** The nine dimensions, then the characteristics, in listing order. */
  all: (): readonly Q42Entry[] => list().entries,
  resolve,
  inDimension,
  /** A text written as a Q42 tag, known or not: `High Availability` is `#high-availability`. */
  tagOf,
});
