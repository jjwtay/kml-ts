import type { AbstractFeatureType as Feature22, Style as Style22 } from "@kml-ts/kml22-gx";
import type { AbstractFeatureType as Feature23, Style as Style23 } from "@kml-ts/kml23";

import type { Kml22GxDocument, Kml23Document, KmlDocument } from "../../types.js";
import { resolverOf, type StyleResolver } from "./resolve.js";

/**
 * Makes a function that gives the style a feature is drawn with.
 *
 * In KML that is spread over the document. A feature can have a `<Style>` of
 * its own, a `styleUrl` to a shared style of a `<Document>`, or both, and
 * either can be a `<StyleMap>` with one style for the normal state and one for
 * the highlighted one. The resolver finds the shared style and merges the
 * feature's own style over it, value by value.
 *
 * @param document - The parsed document that the features are in.
 * @returns The resolver. Make one for each document, and use it for all its features.
 *
 * @example
 * ```ts
 * const styleOf = styleResolver(document);
 *
 * const { style, missing } = styleOf(placemark);
 * style.LineStyle?.width; // from its own style, or else from the shared one
 * missing; // links to a style that is not in this document
 *
 * styleOf(placemark, "highlight"); // when it is pointed at
 * ```
 */
export function styleResolver(document: Kml22GxDocument): StyleResolver<Feature22, Style22>;
export function styleResolver(document: Kml23Document): StyleResolver<Feature23, Style23>;
export function styleResolver(
  document: KmlDocument,
): StyleResolver<Feature22 | Feature23, Style22 | Style23>;
export function styleResolver(
  document: KmlDocument,
): StyleResolver<Feature22 | Feature23, Style22 | Style23> {
  return resolverOf<Style22 | Style23>(document.kml.AbstractFeatureGroup, { kind: "Style" });
}
