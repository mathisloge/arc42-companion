/**
 * The chat text of `changes` (tool-package.md, *The text output*): the said model laid out as
 * nested lists, long texts cut by the cut rule. No word is chosen here but the cut's mark.
 * Internal to `changes.ts`.
 */
import {
  wordsMore,
  writeNoChange,
  type Line,
  type Place,
  type SaidFile,
  type SaidItem,
} from "./said.js";
import { previewDetails } from "./sketch.js";

/** The most characters of a text an item shows before it is cut. */
const CUT_AT = 100;
/** What joins an added Entry's fields; never counted as a word. */
const JOIN = "·";

/**
 * The cut rule: a text longer than 100 characters is cut after the last whole word that ends
 * at or before character 100, followed by `… (<n> words more)`.
 */
function cut(text: string): string {
  if (text.length <= CUT_AT) return text;
  const words = text.split(" ");
  const kept: string[] = [];
  for (const word of words) {
    if ([...kept, word].join(" ").length > CUT_AT) break;
    kept.push(word);
  }
  while (kept.at(-1) === JOIN) kept.pop();
  const more = words.slice(kept.length).filter((word) => word !== JOIN).length;
  return `${kept.join(" ")}… ${wordsMore(more)}`;
}

/** A line with each of its texts cut. */
const cutLine = (line: Line): string =>
  line.map((piece) => (typeof piece === "string" ? piece : cut(piece.text))).join("");

/** A place as the chat prints it: `<path>:<line>`, or `:<line>` on the old side. */
const placeText = ({ line, side }: Place, shown: string): string =>
  `${side === "old" ? "" : shown}:${line}`;

/** Lines indented one level of a GFM list deeper. */
const indent = (lines: readonly string[]): string[] => lines.map((text) => `  ${text}`);

/** An item's list lines: its headline and place, its details, runs, units and children. */
function itemLines(said: SaidItem, shown: string): string[] {
  return [
    `- ${cutLine(said.headline)} · ${placeText(said.place, shown)}`,
    // A diagram's details, as `d2 preview` prints them below its header.
    ...indent(said.preview === null ? [] : previewDetails(said.preview)),
    ...indent(said.runs.map((run) => `- ${cutLine(run)}`)),
    ...indent(
      said.units.map((unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`),
    ),
    ...indent(said.children.flatMap((child) => itemLines(child, shown))),
  ];
}

/** The chat text of a write: a block per file, or one line when nothing changed. */
export function changeText(files: readonly SaidFile[]): string {
  const none = writeNoChange(files);
  if (none !== null) return `${none}\n`;
  const texts = files.map(
    ({ shown, header, noChange, countsLine, items, rewordedTitle, reworded }) => {
      if (header === null) return noChange ?? "";
      const units = reworded.map(
        (unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`,
      );
      return [
        header,
        ...(countsLine === null ? [] : [countsLine]),
        ...items.flatMap((item) => itemLines(item, shown)),
        ...(rewordedTitle === null ? [] : [rewordedTitle, ...units]),
      ].join("\n");
    },
  );
  return `${texts.join("\n\n")}\n`;
}
