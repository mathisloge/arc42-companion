/**
 * Why a diagram is left undone, as facts and said once for every subcommand (tool-package.md,
 * *Package*): why a unit's style is not decided or a Subsystem documentation's system style is
 * unread (`unreadText`), for `tree`, `d2`, `d2 read-back`, `d2 preview` and the previews of
 * `changes`; why a preview was not rendered or a diagram not read (`reasonText`); and why a
 * source is left unwritten. Internal to `commands`.
 */
import type { SkipReason } from "../diagrams/index.js";
import { notDecided, type StyleUnread } from "../workspace/index.js";

/**
 * Why a diagram's preview was not rendered, as a fact: it includes other files, its system's
 * style is unread (and why), its page is in no unit, D2.js could not load, or the rasteriser
 * failed with its own `message`.
 */
export type NotRendered =
  | SkipReason<StyleUnread>
  | { readonly kind: "no-unit" | "no-engine" }
  | { readonly kind: "message"; readonly message: string };

/** Why the unit has no effective style, said: its own style not decided, or its system's unread (tool-package.md). */
function unreadWhy(unread: StyleUnread): string {
  switch (unread.kind) {
    case "unrecorded":
      return "this unit records no diagram style; run arc42-setup to record diagram_style in arc42.yml (CR-STY-16)";
    case "recorded-none":
      return "diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial (CR-STY-33)";
    case "no-file":
      return `this unit has no style file ${unread.file}; run arc42-setup to write it (CR-STY-33)`;
    case "checkout-no-folder":
      return `system_checkout ${unread.value} in arc42.local.yml is no folder`;
    case "missing":
      return unread.reason;
    case "not-local":
      return `the System documentation is not on this machine and this command does not fetch ${unread.repositories.join(", ")}; name a local checkout of its repository as system_checkout in arc42.local.yml beside arc42.yml`;
    case "system-unrecorded":
      return "the System documentation records no diagram style; run arc42-setup in it (CR-STY-16)";
    case "no-partial":
      return `${unread.target} does not exist in the System documentation`;
    case "no-style-file":
      return "the System documentation has no diagram style file";
    default:
      return unread satisfies never;
  }
}

/** Why a fence or adopted D2 file whose style block has no end marker is left unwritten, by `d2` and `tree`. */
export const NO_END_MARKER = "its style block has no end marker";

/**
 * The unit's style not decided, or its system's unread, said: what `tree`, `d2` and
 * `d2 preview` stop with, `d2 read-back` prints on its `style:` line and reports a diagram
 * not read for, and a preview of `changes` is not rendered for.
 */
export const unreadText = (unread: StyleUnread): string =>
  `${notDecided(unread) ? "the diagram style is not decided" : "the system's diagram style cannot be read"}: ${unreadWhy(unread)}`;

/** Why a diagram's preview was not rendered, said; `d2 preview` and `d2 read-back` say it so too. */
export function reasonText(why: NotRendered): string {
  switch (why.kind) {
    case "includes":
      return "it includes other files";
    case "style":
      return unreadText(why.unread);
    case "no-unit":
      return "the page is in no unit";
    case "no-engine":
      return "D2.js could not load";
    case "message":
      return why.message;
    default:
      return why satisfies never;
  }
}
