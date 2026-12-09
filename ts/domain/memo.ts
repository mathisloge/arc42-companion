import type { DocumentationUnit } from "../workspace/index.js";

/** A reader of a unit that does its work once per unit, however many rules ask. */
export function perUnit<View>(
  read: (unit: DocumentationUnit) => View,
): (unit: DocumentationUnit) => View {
  const views = new WeakMap<DocumentationUnit, View>();
  return (unit) => {
    if (!views.has(unit)) views.set(unit, read(unit));
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- set just above, when it was missing
    return views.get(unit) as View;
  };
}
