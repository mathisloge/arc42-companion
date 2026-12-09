/** CR-QG-03 Ranks unique, every pair decided, no cycle (ADR 0004). */
import { qualityGoals, type PairRow, type RankedGoal } from "../../domain/index.js";
import { defineRule, repeats, type Finding, type RuleContext } from "../rule.js";

/** The id as the document writes it for a ranked goal, else in two-digit form. */
function idOf(ranked: readonly RankedGoal[], number: number): string {
  return (
    ranked.find((goal) => goal.number === number)?.id ?? `QG-${String(number).padStart(2, "0")}`
  );
}

/** A pair of goals has a row that decides it: a Winner and a Guarantee. */
function decided(row: PairRow): boolean {
  return row.winner !== null && row.guarantee.trim() !== "";
}

/** The path of a cycle among the goals a goal beats, closed on its first goal; null when there is none. */
function cycle(beats: ReadonlyMap<number, ReadonlySet<number>>): number[] | null {
  const done = new Set<number>();
  const visit = (start: number, path: readonly number[]): number[] | null => {
    const at = path.indexOf(start);
    if (at >= 0) return [...path.slice(at), start];
    if (done.has(start)) return null;
    for (const beaten of [...(beats.get(start) ?? [])].toSorted((a, b) => a - b)) {
      const found = visit(beaten, [...path, start]);
      if (found !== null) return found;
    }
    done.add(start);
    return null;
  };
  for (const number of [...beats.keys()].toSorted((a, b) => a - b)) {
    const found = visit(number, []);
    if (found !== null) return found;
  }
  return null;
}

export default defineRule({
  id: "CR-QG-03",
  severity: "error",
  title: "Ranks unique, every pair decided, no cycle",
  owner: "arc42-quality-goals",
  skipsOn: ["1.2"],
  check({ unit, finding }: RuleContext) {
    const { section, ranked, pairs, pairsLine } = qualityGoals(unit);
    if (section === null || unit.record.mode === "subsystem") return [];
    const { file } = section;
    const id = (number: number): string => idOf(ranked, number);

    // Goals that share a rank.
    const found: Finding[] = repeats(ranked, ({ rank }) => rank).map(({ item, first }) =>
      finding(`${item.id} has rank ${item.rank}, which ${first.id} already has`, {
        file,
        line: item.line,
      }),
    );

    // Pairs of ranked goals with no row that has a Winner and a Guarantee.
    const rows = new Map<string, PairRow[]>();
    for (const row of pairs) {
      const key = [...new Set(row.pair)].toSorted((a, b) => a - b).join(",");
      rows.set(key, [...(rows.get(key) ?? []), row]);
    }
    const numbers = [...new Set(ranked.map((goal) => goal.number))].toSorted((a, b) => a - b);
    for (const [index, first] of numbers.entries()) {
      for (const second of numbers.slice(index + 1)) {
        const written = rows.get(`${first},${second}`) ?? [];
        if (written.some(decided)) continue;
        const message = `no pairwise row with a Winner and a Guarantee for ${id(first)} / ${id(second)}`;
        found.push(finding(message, { file, line: written[0]?.line ?? pairsLine ?? section.line }));
      }
    }

    // Winners outside their pair or ranked below the loser, and cycles.
    const rank = new Map(
      ranked.flatMap(({ number, rank: ranking }) =>
        ranking === null ? [] : [[number, ranking] as const],
      ),
    );
    const beats = new Map<number, Set<number>>();
    for (const row of pairs) {
      const pair = [...new Set(row.pair)].toSorted((a, b) => a - b);
      const [low, high] = pair;
      if (row.winner === null || low === undefined || high === undefined || pair.length !== 2)
        continue;
      const label = `${id(low)} / ${id(high)}`;
      if (row.winner !== low && row.winner !== high) {
        const message = `pairwise row ${label}: winner ${id(row.winner)} is not one of the pair`;
        found.push(finding(message, { file, line: row.line }));
        continue;
      }
      const loser = row.winner === low ? high : low;
      beats.set(row.winner, (beats.get(row.winner) ?? new Set<number>()).add(loser));
      if ((rank.get(row.winner) ?? 0) > (rank.get(loser) ?? 0) && (rank.get(loser) ?? 0) > 0) {
        const better = (rank.get(low) ?? 0) <= (rank.get(high) ?? 0) ? low : high;
        const message = `pairwise row ${label}: winner ${id(row.winner)} ranks below ${id(better)}`;
        found.push(finding(message, { file, line: row.line }));
      }
    }
    const loop = cycle(beats);
    if (loop !== null) {
      const message = `pairwise winners form a cycle: ${loop.map(id).join(" > ")}`;
      found.push(finding(message, { file, line: pairsLine ?? section.line }));
    }
    return found;
  },
});
