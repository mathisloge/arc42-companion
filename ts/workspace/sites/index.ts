/** The two Sites (`../site.ts`): the record's `site.kind` picks one, here and nowhere else. */
import type { SiteRun, SiteUnit, UnitSite } from "../site.js";
import { openAntoraSite } from "./antora.js";
import { openPlainSite } from "./plain.js";

/** Open the Site side of a unit: the adapter its Setup record names. */
export function openSite(unit: SiteUnit, run: SiteRun): Promise<UnitSite> {
  return unit.record.site.kind === "antora" ? openAntoraSite(unit, run) : openPlainSite(unit, run);
}
