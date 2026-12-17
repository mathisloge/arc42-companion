/**
 * The diagram style of a unit: its style file (conventions-and-diagrams.md section 3) and
 * how a Subsystem documentation shares its system's (ADR 0006): a copy beside its 1.4 page,
 * which the check compares, or an include of the system component's partial, whose target
 * the check resolves. Where the style file is and how it is shared is the Site's
 * (`sites/plain.ts`, `sites/antora.ts`); this module holds what both Sites give, and decides
 * once, from what each Site knows, whether the unit's style is decided and readable, and why
 * not (`StyleUnread`, ADR 0029).
 *
 * The style file is a recorded or fixed fact, never read from what the diagrams include. An
 * AsciiDoc unit whose style file is not recorded or does not exist has no style: its style
 * is not decided. A Markdown unit without one follows the default style.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { DEFAULT_STYLE_TEXT, styleOf, type Diagram, type Style } from "../diagrams/index.js";
import { FORMATS, formatOf } from "../document/index.js";
import type { SetupRecord } from "./setup-record.js";

/** A diagram whose style include names a partial that does not exist. */
export interface MissingPartial {
  readonly diagram: Diagram;
  /** The include's target, as written. */
  readonly target: string;
}

/** How a unit gets its system's style file (ADR 0006). */
export type StyleSharing =
  /** Plain: the unit keeps its own file; a Subsystem documentation keeps a copy of its system's. */
  | {
      readonly kind: "copy";
      /** The unit's own style file, as read; null when it has none. */
      readonly own: Style | null;
      /** A Subsystem documentation's system's style file; null when not reached or it has none. */
      readonly system: Style | null;
    }
  /** Antora: the diagrams include a partial; a Subsystem documentation's names the system component's. */
  | {
      readonly kind: "partial";
      /**
       * Each diagram whose style include names a partial that does not exist, with the
       * include's target. A partial in a component the playbook's local sources do not reach
       * is not decided and not listed.
       */
      readonly missingPartials: readonly MissingPartial[];
    };

/**
 * Why a unit has no effective style, as facts; `commands` words it (tool-package.md, *The
 * unit's style, not decided* and *The system's style, unread*). The first three say the
 * unit's own style is not decided (check-rules.md, STY); the others say a Subsystem
 * documentation cannot read its system's, the first case that applies.
 */
export type StyleUnread =
  /** Under Antora, the record of a System or Single-repo documentation, or an Antora candidate, has no `diagram_style` (CR-STY-16). */
  | {
      readonly kind: "unrecorded";
      /** The one `.d2` partial the unit's D2 diagrams include, by name, for the finding to suggest; null when not exactly one. */
      readonly included: string | null;
    }
  /** The record holds `diagram_style: none`, which names no partial (CR-STY-33). */
  | { readonly kind: "recorded-none" }
  /** An AsciiDoc unit's style file does not exist (CR-STY-33); `file` relative to the working directory. */
  | { readonly kind: "no-file"; readonly file: string }
  /** `system_checkout` names no folder, as written, and no other local step reaches the system. */
  | { readonly kind: "checkout-no-folder"; readonly value: string }
  /** A local step finds the System documentation missing; the resolution's own reason. */
  | { readonly kind: "missing"; readonly reason: string }
  /** `system_checkout` is unset and only a fetch of these repositories would reach the system. */
  | { readonly kind: "not-local"; readonly repositories: readonly string[] }
  /** Under Antora, the reached System documentation records no `diagram_style`. */
  | { readonly kind: "system-unrecorded" }
  /** The diagrams include a partial of the system's component that it does not hold, as written. */
  | { readonly kind: "no-partial"; readonly target: string }
  /** The System documentation is reached and the style file it names does not exist. */
  | { readonly kind: "no-style-file" };

/** The kinds of `StyleUnread` that say the unit's own style is not decided. */
const NOT_DECIDED = new Set<StyleUnread["kind"]>(["unrecorded", "recorded-none", "no-file"]);

/** Whether `unread` says the unit's own style is not decided, rather than its system's unread. */
export const notDecided = (unread: StyleUnread): boolean => NOT_DECIDED.has(unread.kind);

/** The style a unit's diagrams follow, or why it has none. */
type Followed =
  | {
      /** The style the unit's diagrams follow: its own file; a Subsystem documentation without one reads its system's. Null when there is none. */
      readonly style: Style | null;
      /**
       * The unit's effective style (check-rules.md, STY): `style`, else, in a Markdown unit,
       * the default style. What a copied style block is written, refreshed and compared
       * with, and what a Diagram bridge is hashed with.
       */
      readonly effective: Style;
      readonly unread: null;
    }
  | {
      /**
       * No effective style, and `unread` says why: the unit's own style is not decided, or a
       * Subsystem documentation cannot read its system's. No copied style block is written
       * or compared, no bridge hashed, and `tree` and `d2` stop.
       */
      readonly style: null;
      readonly effective: null;
      readonly unread: StyleUnread;
    };

/** The style side of a unit, read once when the workspace opens. */
export type DiagramStyle = Followed & {
  readonly sharing: StyleSharing;
  /** The line that brings the style file into an AsciiDoc D2 block on `page`; null when the unit has no style. */
  includeLine(page: string): string | null;
};

/** The unit's own style file, as its Site names it (check-rules.md, STY). */
export type OwnStyle =
  /**
   * A file the record or the Site fixes: `file` relative to the unit folder, `shown` to the
   * working directory; `style` null when it does not exist.
   */
  | {
      readonly kind: "file";
      readonly file: string;
      readonly shown: string;
      readonly style: Style | null;
    }
  /** Under Antora, no `diagram_style`; see `StyleUnread`. */
  | { readonly kind: "unrecorded"; readonly included: string | null }
  /** Under Antora, `diagram_style: none`. */
  | { readonly kind: "recorded-none" }
  /** An Antora Subsystem documentation: its style file is its system's. */
  | { readonly kind: "system" };

/** What a Site read of a unit's style files. */
export interface StyleRead {
  readonly own: OwnStyle;
  /**
   * Its reached System documentation's style file, as read; null when it is not reached or
   * the file does not exist, and `unrecorded` when, under Antora, its record names none.
   */
  readonly system: Style | "unrecorded" | null;
  /** The include target of a partial of the reached system's component that it does not hold; null for none. */
  readonly absentPartial: string | null;
}

/**
 * What a Subsystem documentation's Site knows of the way to its System documentation. `reach`
 * is `SystemLink["reach"]` (`unit.ts`) as far as the why reads it; it is not imported from
 * there, because `unit.ts` imports this module and the import rules allow no cycle.
 */
export interface SystemRoute {
  /** How far the resolution order got. */
  readonly reach:
    | { readonly state: "reached" | "unverified" }
    | { readonly state: "missing"; readonly reason: string };
  /** The `system_checkout` value when it names no folder; null otherwise. */
  readonly checkoutNoFolder: string | null;
  /** The repositories only a fetch reaches: the pointer's `repo`, or the playbook's remote content sources. */
  readonly repositories: readonly string[];
}

/** The style file at `file` in `folder`, as read; null when there is none or it cannot be read. */
export async function readStyle(folder: string, file: string | null): Promise<Style | null> {
  if (file === null) return null;
  const text = await readFile(path.join(folder, file), "utf8").catch(() => null);
  return text === null ? null : styleOf(text, file);
}

/**
 * The include of a style file from a page, by its path relative to the unit folder, as the
 * page's format writes it; null where the format has no include.
 */
export function relativeInclude(page: string, file: string): string | null {
  return formatOf(page)?.include(path.posix.relative(path.posix.dirname(page), file)) ?? null;
}

/** Why a Subsystem documentation cannot read its system's style: the first case that applies. */
function unreadOf(read: StyleRead, route: SystemRoute): StyleUnread {
  const { reach } = route;
  if (reach.state !== "reached") {
    if (route.checkoutNoFolder !== null) {
      return { kind: "checkout-no-folder", value: route.checkoutNoFolder };
    }
    return reach.state === "missing"
      ? { kind: "missing", reason: reach.reason }
      : { kind: "not-local", repositories: route.repositories };
  }
  if (read.system === "unrecorded") return { kind: "system-unrecorded" };
  return read.absentPartial === null
    ? { kind: "no-style-file" }
    : { kind: "no-partial", target: read.absentPartial };
}

/** How the diagrams of a unit's format carry the style (ADR 0006). */
const carrierOf = (record: SetupRecord): string | undefined =>
  FORMATS.find(({ name }) => name === record.format)?.styleCarrier;

/** Why the unit's own style is not decided; null when it is (check-rules.md, STY). */
function notDecidedOf(record: SetupRecord, own: OwnStyle): StyleUnread | null {
  switch (own.kind) {
    case "unrecorded":
      return { kind: "unrecorded", included: own.included };
    case "recorded-none":
      return { kind: "recorded-none" };
    case "file":
      // A format whose diagrams take the style only through an include needs the file (ADR 0029).
      return own.style === null && carrierOf(record) === "include"
        ? { kind: "no-file", file: own.shown }
        : null;
    case "system":
      return null;
    default:
      return own satisfies never;
  }
}

/**
 * The style a unit's diagrams follow from what its Site read: its own file and its system's.
 * The one place that decides whether a unit's style is decided and readable (ADR 0029): an
 * own style that is not decided comes first; then a Subsystem documentation without a file of
 * its own reads its system's, and learns why it cannot from `route`, the way its Site found
 * to its System documentation; any other unit (`route` null) follows the default style.
 */
export function followedStyle(
  record: SetupRecord,
  read: StyleRead,
  route: SystemRoute | null,
): Followed {
  const undecided = notDecidedOf(record, read.own);
  if (undecided !== null) return { style: null, effective: null, unread: undecided };
  const own = read.own.kind === "file" ? read.own.style : null;
  if (own !== null) return { style: own, effective: own, unread: null };
  if (record.mode === "subsystem" && route !== null) {
    const { system } = read;
    if (system !== null && system !== "unrecorded") {
      return { style: system, effective: system, unread: null };
    }
    return { style: null, effective: null, unread: unreadOf(read, route) };
  }
  return { style: null, effective: styleOf(DEFAULT_STYLE_TEXT, null), unread: null };
}
