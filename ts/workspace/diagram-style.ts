/**
 * The diagram style of a unit: its style file (conventions-and-diagrams.md section 3) and
 * how a Subsystem documentation shares its system's (ADR 0006): a copy beside its 1.4 page,
 * which the check compares, or an include of the system component's partial, whose target
 * the check resolves. Where the style file is and how it is shared is the Site's
 * (`sites/plain.ts`, `sites/antora.ts`); this module holds what both Sites give, and decides
 * once, from what each Site knows, why a Subsystem documentation cannot read its system's
 * style (`StyleUnread`).
 *
 * A unit without a style file has no Diagram guide style: its diagrams are not held to a
 * style, and a new diagram written for it follows the default style.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { DEFAULT_STYLE_TEXT, styleOf, type Diagram, type Style } from "../diagrams/index.js";
import { formatOf } from "../document/index.js";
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
      /** The `include::` target that names the style file (`partial$diagram-style.d2`); null while undecided. */
      readonly include: string | null;
      /** Without `diagram_style`: the partials the D2 diagrams include when that is not exactly one (CR-STY-16), empty when they include none; null when the style file is decided. */
      readonly undecided: readonly string[] | null;
      /**
       * Each diagram whose style include names a partial that does not exist, with the
       * include's target. A partial in a component the playbook's local sources do not reach
       * is not decided and not listed.
       */
      readonly missingPartials: readonly MissingPartial[];
    };

/**
 * Why a Subsystem documentation's diagrams cannot read its system's style (tool-package.md,
 * *The system's style, unread*): the first case that applies, as facts; `commands` words it.
 */
export type StyleUnread =
  /** The unit's own style file is undecided (CR-STY-16), whether or not its system is reached. */
  | { readonly kind: "undecided" }
  /** `system_checkout` names no folder, as written, and no other local step reaches the system. */
  | { readonly kind: "checkout-no-folder"; readonly value: string }
  /** A local step finds the System documentation missing; the resolution's own reason. */
  | { readonly kind: "missing"; readonly reason: string }
  /** `system_checkout` is unset and only a fetch of these repositories would reach the system. */
  | { readonly kind: "not-local"; readonly repositories: readonly string[] }
  /** The diagrams include a partial of the system's component that it does not hold, as written. */
  | { readonly kind: "no-partial"; readonly target: string }
  /** The System documentation is reached and has no style file. */
  | { readonly kind: "no-style-file" };

/** The style a unit's diagrams follow, or why a Subsystem documentation cannot read its system's. */
type Followed =
  | {
      /** The style the unit's diagrams follow: its own file; a Subsystem documentation without one reads its system's. Null when there is none. */
      readonly style: Style | null;
      /**
       * The unit's effective style (check-rules.md, STY): `style`, else the default style.
       * What a copied style block is written, refreshed and compared with, and what a
       * Diagram bridge is hashed with.
       */
      readonly effective: Style;
      readonly unread: null;
    }
  | {
      /**
       * The effective style is not decided: the style file is undecided (CR-STY-16), or a
       * Subsystem documentation cannot read its system's style (`unread`: why; null for any
       * other unit). No copied style block is written or compared, no bridge hashed.
       */
      readonly style: null;
      readonly effective: null;
      readonly unread: StyleUnread | null;
    };

/** The style side of a unit, read once when the workspace opens. */
export type DiagramStyle = Followed & {
  readonly sharing: StyleSharing;
  /** The line that brings the style file into an AsciiDoc D2 block on `page`; null when the unit has no style file. */
  includeLine(page: string): string | null;
};

/** What a Site read of a unit's style files. */
export interface StyleRead {
  /** The unit's own style file, as read; null when it has none. */
  readonly own: Style | null;
  /**
   * Its reached System documentation's style file, as read; null when there is none, and
   * `none` when that system records that it has none (`diagram_style: none`).
   */
  readonly system: Style | "none" | null;
  /** Whether the unit's own style file is decided (CR-STY-16). */
  readonly decided: boolean;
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
  if (!read.decided) return { kind: "undecided" };
  if (reach.state !== "reached") {
    if (route.checkoutNoFolder !== null) {
      return { kind: "checkout-no-folder", value: route.checkoutNoFolder };
    }
    return reach.state === "missing"
      ? { kind: "missing", reason: reach.reason }
      : { kind: "not-local", repositories: route.repositories };
  }
  return read.absentPartial === null
    ? { kind: "no-style-file" }
    : { kind: "no-partial", target: read.absentPartial };
}

/**
 * The style a unit's diagrams follow from what its Site read: its own file and its system's.
 * An undecided style file decides no style and no effective style. A Subsystem documentation
 * that follows none learns why from `route`, the way its Site found to its System
 * documentation, unless its system records that it has none; a unit with none (`route` null:
 * any unit but a Subsystem documentation) follows the default style.
 */
export function followedStyle(
  record: SetupRecord,
  read: StyleRead,
  route: SystemRoute | null,
): Followed {
  const subsystem = record.mode === "subsystem";
  const system = subsystem && read.system !== "none" ? read.system : null;
  const style = read.decided ? (read.own ?? system) : null;
  if (style !== null) return { style, effective: style, unread: null };
  const held = subsystem && route !== null && (!read.decided || read.system !== "none");
  if (held) return { style: null, effective: null, unread: unreadOf(read, route) };
  if (!read.decided) return { style: null, effective: null, unread: null };
  return { style, effective: styleOf(DEFAULT_STYLE_TEXT, null), unread: null };
}
