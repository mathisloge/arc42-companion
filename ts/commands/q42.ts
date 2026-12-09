/**
 * `q42`: list the Q42 tags, filter them by dimension, or resolve a synonym to its canonical
 * tag. Read-only, from the package's bundled characteristic list; it needs no documentation
 * unit. Exit 1 for an unknown tag (`--resolve`), 2 (`UsageError`) for bad arguments.
 */
import { Q42, type Q42Entry } from "../q42/index.js";
import { UsageError, writeJson, type Io } from "./io.js";

function asText(entry: Q42Entry): string {
  return [entry.tag, entry.kind, entry.name, entry.dimensions.join(","), entry.url].join("\t");
}

/** `q42 [--dimension <tag>] [--resolve <tag>] [--json]`. */
export function q42(
  options: { dimension?: string | undefined; resolve?: string | undefined; json: boolean },
  io: Io,
): number {
  const { dimension, resolve, json } = options;
  if (resolve !== undefined) {
    if (dimension !== undefined)
      throw new UsageError("--resolve and --dimension cannot be combined");
    const found = Q42.resolve(resolve);
    if (json) {
      writeJson(
        io,
        found === null
          ? { query: resolve, known: false }
          : { query: resolve, known: true, canonical: found.tag, entry: found },
      );
    } else if (found === null) {
      io.stderr.write(`unknown Q42 tag ${resolve}\n`);
    } else {
      io.stdout.write(`${found.tag}\n`);
    }
    return found === null ? 1 : 0;
  }
  let entries = Q42.all();
  if (dimension !== undefined) {
    const tagged = Q42.inDimension(dimension);
    if (tagged === null) {
      const names = entries.filter(({ kind }) => kind === "dimension").map(({ tag }) => tag);
      throw new UsageError(
        `${dimension} is not a Q42 dimension; the dimensions are ${names.join(", ")}`,
      );
    }
    entries = tagged;
  }
  if (json) writeJson(io, { entries });
  else io.stdout.write(`${entries.map(asText).join("\n")}\n`);
  return 0;
}
