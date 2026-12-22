/**
 * `contrast`: the WCAG 2 contrast ratio of colours on their backgrounds, so that `arc42-setup`
 * can warn about a colour the user brings (conventions-and-diagrams.md section 3, Own
 * colours). Read-only; it needs no documentation unit. A low ratio is a warning, never a
 * failure: the exit code is 0. A colour that is not hex is a `UsageError`.
 */
import { UsageError, type Io } from "./io.js";

const TEXT_LIMIT = 4.5;
const LINE_LIMIT = 3;

/** The relative luminance (WCAG 2) of a `#rgb` or `#rrggbb` colour. */
function luminance(colour: string): number {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(colour)) {
    throw new UsageError(`${colour} is not a hex colour such as "#0f766e"`);
  }
  const digits = colour.length === 4 ? colour.replaceAll(/[\da-f]/giu, "$&$&") : colour;
  const channel = (start: number): number => {
    const value = Number.parseInt(digits.slice(start, start + 2), 16) / 255;
    return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function ratioOf(colour: string, background: string): number {
  const [a, b] = [luminance(colour), luminance(background)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function verdict(ratio: number): string {
  if (ratio < LINE_LIMIT) {
    return `, too low for text (${TEXT_LIMIT}:1) and for lines (${LINE_LIMIT}:1)`;
  }
  return ratio < TEXT_LIMIT ? `, too low for text (${TEXT_LIMIT}:1)` : "";
}

/** Two decimals, cut and not rounded, so a ratio under a limit never reads as the limit. */
function shown(ratio: number): string {
  return (Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2);
}

/** `contrast <colour…> --on <background>…`. */
export function contrast(
  { colours, backgrounds }: { colours: readonly string[]; backgrounds: readonly string[] },
  io: Io,
): number {
  const lines = colours.flatMap((colour) =>
    backgrounds.map((background) => {
      const ratio = ratioOf(colour, background);
      return `${colour} on ${background}: ${shown(ratio)}:1${verdict(ratio)}\n`;
    }),
  );
  io.stdout.write(lines.join(""));
  return 0;
}
