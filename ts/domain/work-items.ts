/**
 * Work items: the tracker links of an ADR or a risk item (documentation-structure.md
 * section 12, chapter 9 ADR). Each comma-separated entry is a link to an absolute `http` or
 * `https` URL, or a short reference: a prefix of the unit's effective `trackers` map
 * followed by a non-empty id, the longest matching prefix winning. Nothing here calls a
 * tracker.
 *
 * Effective trackers (section 2): a Subsystem documentation inherits its System
 * documentation's map, read through the system pointer like `labels:`, and its own entries
 * override per prefix. While the System documentation is out of reach, a prefix the
 * subsystem does not name itself is not decided.
 */
import { replaceLinks } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { perUnit } from "./memo.js";
import type { Field } from "./readers.js";
import { stripMarkup } from "./text.js";
import { reachedSystemOf } from "./system.js";

const ABSOLUTE_URL = /^https?:\/\/[^\s/]+/iu;
/** Stands in for the link with this index while a value is split at its commas. */
const LINK_MARK = /\uE000(\d+)\uE000/gu;

/** The unit's effective trackers map. */
interface Trackers {
  /** Prefix → URL pattern, own entries over inherited ones. */
  readonly prefixes: ReadonlyMap<string, string>;
  /** Whether every prefix is known: false while a subsystem's System documentation is out of reach. */
  readonly complete: boolean;
}

function read(unit: DocumentationUnit): Trackers {
  const own = Object.entries(unit.record.trackers ?? {});
  if (unit.record.mode !== "subsystem") return { prefixes: new Map(own), complete: true };
  const system = reachedSystemOf(unit);
  const inherited = Object.entries(system?.unit.record.trackers ?? {});
  return { prefixes: new Map([...inherited, ...own]), complete: system !== null };
}

const trackers = perUnit(read);

/**
 * How a Work items entry reads: `known` for a link to an absolute URL or a short reference
 * with a known prefix, `unknown` for anything else, `undecided` for a prefix not decided
 * while the System documentation is out of reach.
 */
type Verdict = "known" | "unknown" | "undecided";

/** One comma-separated entry of a Work items field. */
export interface WorkItem {
  /** The entry as read: a link as its target. */
  readonly text: string;
  readonly verdict: Verdict;
}

/** The verdict on an entry without a link, by the longest prefix it starts with. */
function textVerdict(text: string, known: Trackers): Verdict {
  if (ABSOLUTE_URL.test(text)) return "known";
  let prefix: string | null = null;
  for (const candidate of known.prefixes.keys()) {
    if (text.startsWith(candidate) && candidate.length > (prefix?.length ?? -1)) prefix = candidate;
  }
  if (prefix !== null) {
    return /^\S+$/u.test(text.slice(prefix.length)) ? "known" : "unknown";
  }
  return known.complete ? "unknown" : "undecided";
}

/** The entries of a Work items field of a page in `unit`, each with its verdict. */
export function workItems(unit: DocumentationUnit, field: Field): WorkItem[] {
  const known = trackers(unit);
  const targets: string[] = [];
  const marked = replaceLinks(field.value, ({ target }) => {
    targets.push(target);
    return `\uE000${targets.length - 1}\uE000`;
  });
  return marked.split(",").flatMap((entry): WorkItem[] => {
    const raw = stripMarkup(entry.trim()).replace(/^<(?<url>.*)>$/u, "$<url>");
    if (raw === "") return [];
    const linked = [...raw.matchAll(LINK_MARK)].map(([, index]) => targets[Number(index)] ?? "");
    const text = raw.replace(LINK_MARK, (_mark, index: string) => targets[Number(index)] ?? "");
    if (linked.length === 0) return [{ text, verdict: textVerdict(text, known) }];
    const onlyLinks = raw.replace(LINK_MARK, "").trim() === "" && linked.length === 1;
    return [{ text, verdict: onlyLinks && ABSOLUTE_URL.test(text) ? "known" : "unknown" }];
  });
}
