import type { KmlDocument } from "@kml-ts/parser";
import type { FeatureCollection, Geometry } from "geojson";

import type {
  FetchingToGeoJsonOptions,
  KmlProperties,
  SimplestyleProperties,
  StyleFunction,
  TogeojsonStyleProperties,
  ToGeoJsonOptions,
} from "../types.js";
import { convertedFeatures } from "./converted.js";
import { linkedFeatures } from "./linked.js";

/** The options that do not change the type of the properties. */
type OtherOptions = Omit<ToGeoJsonOptions, "style">;
type FetchingOptions = Omit<FetchingToGeoJsonOptions, "style">;

async function withLinkedFiles(
  document: KmlDocument,
  options: FetchingToGeoJsonOptions,
): Promise<FeatureCollection<Geometry | null, KmlProperties>> {
  return { type: "FeatureCollection", features: await linkedFeatures(document, options) };
}

/**
 * Converts a parsed KML document of either version to GeoJSON.
 *
 * There is a feature for each `<Placemark>` and each `<GroundOverlay>`, in
 * document order, and with `options.networkLinks` for each `<NetworkLink>`.
 * Its style, with the shared style it links to, goes into the properties, in
 * the way that `options.style` says, and so do the names of the folders it is
 * in. GeoJSON has less than KML: views, other overlays and tours are left out.
 *
 * @param document - The document, as `parseKml` gives it. For a KMZ it is the `document` of the result.
 * @param options - How styles and folders are written, whether network links
 * are, with a `fetcher` how the files they link to are loaded, and what happens
 * with coordinates that are not numbers.
 * @returns The features, or with a `fetcher` a promise of them. One without a
 * place has the geometry `null`.
 * @throws `CoordinatesError` of `@kml-ts/parser` when coordinates are not finite numbers,
 * and `errors` is `"throw"`, and a `TypeError` for `"report"` without
 * `onReport` or `"ignore"` with it. With a `fetcher` these reject the promise, as do an error of the
 * fetcher, and a `TypeError` when `baseUrl` is not an address.
 *
 * @example
 * ```ts
 * import { toGeoJson } from "@kml-ts/geojson";
 * import { parseKml } from "@kml-ts/parser";
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 *
 * const document = parseKml(xml, fastXmlParserAdapter);
 *
 * toGeoJson(document).features[0].properties.stroke; // "#ff0000"
 * toGeoJson(document).features[0].properties.folders; // ["Trip", "Day 1"]
 * toGeoJson(document, { style: "simplestyle" });
 * toGeoJson(document, { style: (style) => ({ weight: style.LineStyle?.width }) });
 * ```
 *
 * @example
 * Told about the features whose coordinates cannot be read:
 * ```ts
 * toGeoJson(document, {
 *   onReport: ({ feature, error }) => console.warn(feature.name, error.message),
 * });
 * ```
 *
 * @example
 * With the features of the files that network links link to:
 * ```ts
 * const geojson = await toGeoJson(document, {
 *   networkLinks: true,
 *   baseUrl: "https://example.com/maps/main.kml",
 *   fetcher: async (url) => {
 *     const response = await fetch(url);
 *     return parseKml(await response.text(), fastXmlParserAdapter);
 *   },
 * });
 * ```
 */
export function toGeoJson(
  document: KmlDocument,
  options: FetchingOptions & { readonly style?: "togeojson" },
): Promise<FeatureCollection<Geometry | null, KmlProperties & TogeojsonStyleProperties>>;
export function toGeoJson(
  document: KmlDocument,
  options: FetchingOptions & { readonly style: "simplestyle" },
): Promise<FeatureCollection<Geometry | null, KmlProperties & SimplestyleProperties>>;
export function toGeoJson<Properties extends object>(
  document: KmlDocument,
  options: FetchingOptions & { readonly style: StyleFunction<Properties> },
): Promise<FeatureCollection<Geometry | null, KmlProperties & Partial<Properties>>>;
export function toGeoJson(
  document: KmlDocument,
  options: FetchingToGeoJsonOptions,
): Promise<FeatureCollection<Geometry | null, KmlProperties>>;
export function toGeoJson(
  document: KmlDocument,
  options?: OtherOptions & { readonly style?: "togeojson" },
): FeatureCollection<Geometry | null, KmlProperties & TogeojsonStyleProperties>;
export function toGeoJson(
  document: KmlDocument,
  options: OtherOptions & { readonly style: "simplestyle" },
): FeatureCollection<Geometry | null, KmlProperties & SimplestyleProperties>;
export function toGeoJson<Properties extends object>(
  document: KmlDocument,
  options: OtherOptions & { readonly style: StyleFunction<Properties> },
): FeatureCollection<Geometry | null, KmlProperties & Partial<Properties>>;
export function toGeoJson(
  document: KmlDocument,
  options?: ToGeoJsonOptions,
): FeatureCollection<Geometry | null, KmlProperties>;
export function toGeoJson(
  document: KmlDocument,
  options: ToGeoJsonOptions | FetchingToGeoJsonOptions = {},
):
  | FeatureCollection<Geometry | null, KmlProperties>
  | Promise<FeatureCollection<Geometry | null, KmlProperties>> {
  return "fetcher" in options && options.fetcher !== undefined
    ? withLinkedFiles(document, options)
    : {
        type: "FeatureCollection",
        features: convertedFeatures(document, options).map(({ feature }) => feature),
      };
}
