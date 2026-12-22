import type { AbstractFeatureType, Kml, Style } from "@kml-ts/kml22-gx";

import { resolverOf, type StyleResolver } from "./resolve.js";

/**
 * Makes a function that gives the style a feature of a KML 2.2 document is
 * drawn with. It does what `styleResolver` of `@kml-ts/parser` does, for the
 * `<kml>` element of one version.
 *
 * @param kml - The parsed document that the features are in.
 * @returns The resolver. Make one for each document, and use it for all its features.
 *
 * @example
 * ```ts
 * const styleOf = styleResolver(kml);
 * styleOf(placemark).style.LineStyle?.width;
 * ```
 */
export function styleResolver(kml: Kml): StyleResolver<AbstractFeatureType, Style> {
  return resolverOf<Style>(kml.AbstractFeatureGroup, { kind: "Style" });
}
