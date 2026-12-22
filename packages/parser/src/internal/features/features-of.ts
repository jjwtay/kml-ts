import type { Kml as Kml22 } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";

import type { Kml22GxDocument, Kml23Document, KmlDocument } from "../../types.js";
import { visit, type VisitedFeature } from "./visit.js";

type Feature22 = NonNullable<Kml22["AbstractFeatureGroup"]>;
type Feature23 = NonNullable<Kml23["AbstractFeatureGroup"]>;

/**
 * Visits every feature of a document, at any depth, in document order.
 *
 * That is each `<Document>` and `<Folder>` itself, before what is in it, and
 * all placemarks, overlays, network links and tours. Look at `feature.kind` to
 * pick some. What a `<NetworkLink>` links to is not fetched.
 *
 * @param document - The parsed document. For a KMZ it is the `document` of the result.
 * @returns Each feature, with the documents and folders it is in. They are the
 * objects of the document and not copies.
 *
 * @example
 * ```ts
 * for (const { feature, parents } of featuresOf(document)) {
 *   if (feature.kind === "Placemark") {
 *     console.log([...parents, feature].map(({ name }) => name).join(" / "));
 *   }
 * }
 * // "My map / Trip / Day 1 / Hotel"
 * ```
 */
export function featuresOf(
  document: Kml22GxDocument,
): Generator<VisitedFeature<Feature22>, void, undefined>;
export function featuresOf(
  document: Kml23Document,
): Generator<VisitedFeature<Feature23>, void, undefined>;
export function featuresOf(
  document: KmlDocument,
): Generator<VisitedFeature<Feature22 | Feature23>, void, undefined>;
export function featuresOf(
  document: KmlDocument,
): Generator<VisitedFeature<Feature22 | Feature23>, void, undefined> {
  return visit<Feature22 | Feature23>(
    document.kml.AbstractFeatureGroup,
    ({ AbstractFeatureGroup }) => AbstractFeatureGroup,
  );
}
