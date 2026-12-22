/**
 * `contrast`: the WCAG 2 contrast ratio of colours on their backgrounds, so that `arc42-setup`
 * can warn about a colour the user brings (conventions-and-diagrams.md section 3, Own
 * colours). Read-only; it needs no documentation unit. A low ratio is a warning, never a
 * failure: the exit code is 0. A colour that is not opaque hex is a `UsageError`.
 */
import { colord, extend, type Colord } from "colord";
import a11y from "colord/plugins/a11y";

import { UsageError, type Io } from "./io.js";

extend([a11y]);

const TEXT_LIMIT = 4.5;
const LINE_LIMIT = 3;

/** A `#rgb` or `#rrggbb` colour; colord alone would also take alpha and `rgb(…)`. */
function opaque(colour: string): Colord {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(colour)) {
    throw new UsageError(`${colour} is not a hex colour such as "#0f766e"`);
  }
  return colord(colour);
}

function verdict(ratio: number): string {
  if (ratio < LINE_LIMIT) {
    return `, too low for text (${TEXT_LIMIT}:1) and for lines (${LINE_LIMIT}:1)`;
  }
  return ratio < TEXT_LIMIT ? `, too low for text (${TEXT_LIMIT}:1)` : "";
}

/** `contrast <colour…> --on <background>…`. */
export function contrast(
  { colours, backgrounds }: { colours: readonly string[]; backgrounds: readonly string[] },
  io: Io,
): number {
  const lines = colours.flatMap((colour) =>
    backgrounds.map((background) => {
      // Cut to two decimals, not rounded, so a ratio under a limit never reads as the limit.
      const ratio = opaque(colour).contrast(opaque(background));
      return `${colour} on ${background}: ${ratio.toFixed(2)}:1${verdict(ratio)}\n`;
    }),
  );
  io.stdout.write(lines.join(""));
  return 0;
}
