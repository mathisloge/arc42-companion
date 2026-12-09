/**
 * `markup --format <format>`: whether the text on stdin holds page markup of the format
 * (AC-CHAT-01). Read-only; it needs no documentation unit. Exit 1 with each offending line
 * and the markup on it, else 0 and silent; 2 (`UsageError`) for a format that is no page
 * format.
 */
import { FORMAT_NAMES, pageMarkup } from "../domain/index.js";
import { readStdin, UsageError, type Io } from "./io.js";

/** `markup --format <format>`. */
export async function markup(options: { format: string }, io: Io): Promise<number> {
  const found = pageMarkup(options.format, await readStdin(io));
  if (found === null) {
    throw new UsageError(
      `${options.format} is not a page format; the formats are ${FORMAT_NAMES.join(", ")}`,
    );
  }
  for (const { line, text, markup: held } of found) {
    io.stdout.write(`${line}: ${held.join(", ")} · ${text}\n`);
  }
  return found.length === 0 ? 0 : 1;
}
