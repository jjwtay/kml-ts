import type { Kml22GxDocument, Kml23Document, KmlDocument } from "@kml-ts/parser";

import type { FromGeoJsonOptions, GeoJsonInput } from "../types.js";
import { draftsOf } from "./from/draft.js";
import { document22, tracks22 } from "./from/kml22-gx.js";
import { document23, tracks23 } from "./from/kml23.js";

type Options22 = FromGeoJsonOptions<"2.2">;
type Options23 = FromGeoJsonOptions<"2.3"> & { readonly version: "2.3" };

/**
 * Converts GeoJSON to a KML document, which `buildKml` of `@kml-ts/parser`
 * writes.
 *
 * Each feature becomes a `<Placemark>` in one `<Document>`. Style properties
 * with the names of `@tmcw/togeojson` or of simplestyle become its style, and
 * `name`, `description` and the others that {@link toGeoJson} writes become
 * what they were. All other properties are kept in `<ExtendedData>`.
 *
 * @param geojson - A collection, a feature or a geometry.
 * @param options - The version of KML, and how styles are read.
 * @returns The document, with the types of its version.
 * @throws `CoordinatesError` of `@kml-ts/parser` when a position does not have two finite numbers.
 *
 * @example
 * ```ts
 * import { fromGeoJson } from "@kml-ts/geojson";
 * import { buildKml } from "@kml-ts/parser";
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 *
 * const document = fromGeoJson(geojson); // KML 2.2
 * const xml = buildKml(document, fastXmlParserAdapter);
 *
 * fromGeoJson(geojson, { version: "2.3" });
 * fromGeoJson(geojson, {
 *   style: ({ weight }) => ({
 *     style: { kind: "Style", LineStyle: { width: Number(weight) } },
 *     used: ["weight"],
 *   }),
 * });
 * ```
 */
export function fromGeoJson(geojson: GeoJsonInput, options: Options23): Kml23Document;
export function fromGeoJson(geojson: GeoJsonInput, options?: Options22): Kml22GxDocument;
export function fromGeoJson(geojson: GeoJsonInput, options: Options22 | Options23): KmlDocument;
export function fromGeoJson(
  geojson: GeoJsonInput,
  options: Options22 | Options23 = {},
): KmlDocument {
  return options.version === "2.3"
    ? document23(draftsOf(geojson, options.style, tracks23))
    : document22(draftsOf(geojson, options.style, tracks22));
}
