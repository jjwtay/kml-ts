import { featuresOf, styleResolver, type KmlDocument } from "@kml-ts/parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";

import type {
  KmlFeature,
  KmlProperties,
  SimplestyleProperties,
  StyleFunction,
  TogeojsonStyleProperties,
  ToGeoJsonOptions,
} from "../types.js";
import { dataEntries, schemasOf } from "./extended-data.js";
import { folderProperty } from "./folders.js";
import { geometryOf, partsOf } from "./geometry.js";
import { areaOf } from "./ground-overlay.js";
import { ownProperties, timesOf } from "./properties.js";
import { simplestyle } from "./style/simplestyle.js";
import { togeojsonStyle } from "./style/togeojson.js";

type ConvertedFeature = Extract<
  KmlFeature,
  { readonly kind: "Placemark" | "GroundOverlay" | "NetworkLink" }
>;

/** The options that do not change the type of the properties. */
type OtherOptions = Omit<ToGeoJsonOptions, "style">;

function isConverted(feature: KmlFeature, networkLinks: boolean): feature is ConvertedFeature {
  return (
    feature.kind === "Placemark" ||
    feature.kind === "GroundOverlay" ||
    (networkLinks && feature.kind === "NetworkLink")
  );
}

/** The names of the folders in `parents`. */
function folderNames(parents: readonly KmlFeature[]): string[] {
  return parents.filter(({ kind }) => kind === "Folder").map(({ name }) => name ?? "");
}

function styleFunction(style: ToGeoJsonOptions["style"]): StyleFunction {
  if (typeof style === "function") {
    return style;
  }
  if (style === false) {
    return () => undefined;
  }
  return style === "simplestyle" ? simplestyle : togeojsonStyle;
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
 * @param options - How styles and folders are written, and whether network links are.
 * @returns The features. One without a place has the geometry `null`.
 * @throws `CoordinatesError` of `@kml-ts/parser` when coordinates are not numbers.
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
 */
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
  options: ToGeoJsonOptions = {},
): FeatureCollection<Geometry | null, KmlProperties> {
  const styleOf = styleResolver(document);
  const styleProperties = styleFunction(options.style);
  const schemas = schemasOf(document);
  const folderKey = folderProperty(options.folders);

  const converted = (
    feature: ConvertedFeature,
    folders: readonly string[],
  ): Feature<Geometry | null, KmlProperties> => {
    const parts = feature.kind === "Placemark" ? partsOf(feature.AbstractGeometryGroup) : [];
    // What KML and the style say wins over data that has the same name.
    const properties: KmlProperties = Object.fromEntries([
      ...dataEntries(feature, schemas),
      ...Object.entries(styleProperties(styleOf(feature).style, feature) ?? {}),
      ...Object.entries({ ...ownProperties(feature), ...timesOf(parts) }),
      ...(folderKey === undefined || folders.length === 0 ? [] : [[folderKey, folders]]),
    ]);
    return {
      type: "Feature",
      ...(feature.id === undefined ? {} : { id: feature.id }),
      geometry: feature.kind === "GroundOverlay" ? areaOf(feature) : geometryOf(parts),
      properties,
    };
  };

  return {
    type: "FeatureCollection",
    features: [...featuresOf(document)].flatMap(({ feature, parents }) =>
      isConverted(feature, options.networkLinks === true)
        ? [converted(feature, folderNames(parents))]
        : [],
    ),
  };
}
