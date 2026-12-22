import type { Kml } from "@kml-ts/kml22-gx";

import { visit, type VisitedFeature } from "./visit.js";

/**
 * Visits every feature of a KML 2.2 document. It does what `featuresOf` of
 * `@kml-ts/parser` does, for the `<kml>` element of one version.
 *
 * @param kml - The parsed document.
 * @returns Each feature, in document order, with the documents and folders it is in.
 *
 * @example
 * ```ts
 * for (const { feature, parents } of featuresOf(kml)) {
 *   console.log(parents.length, feature.kind, feature.name);
 * }
 * ```
 */
export function featuresOf(
  kml: Kml,
): Generator<VisitedFeature<NonNullable<Kml["AbstractFeatureGroup"]>>, void, undefined> {
  return visit<NonNullable<Kml["AbstractFeatureGroup"]>>(
    kml.AbstractFeatureGroup,
    ({ AbstractFeatureGroup }) => AbstractFeatureGroup,
  );
}
