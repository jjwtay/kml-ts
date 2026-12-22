import { styleResolver, type KmlDocument } from "@kml-ts/parser";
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
import { geometryOf, partsOf } from "./geometry.js";
import { areaOf } from "./ground-overlay.js";
import { ownProperties, timesOf } from "./properties.js";
import { simplestyle } from "./style/simplestyle.js";
import { togeojsonStyle } from "./style/togeojson.js";

type DrawnFeature = Extract<KmlFeature, { readonly kind: "Placemark" | "GroundOverlay" }>;

/** The placemarks and ground overlays in `feature`, in document order. */
function drawnFeatures(feature: KmlFeature | undefined): DrawnFeature[] {
  switch (feature?.kind) {
    case "Placemark":
    case "GroundOverlay":
      return [feature];
    case "Document":
    case "Folder":
      return (feature.AbstractFeatureGroup ?? []).flatMap(drawnFeatures);
    default:
      return [];
  }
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
 * document order. Its style, with the shared style it links to, goes into the
 * properties, in the way that `options.style` says. GeoJSON has less than KML:
 * folders, views, other overlays, network links and tours are left out.
 *
 * @param document - The document, as `parseKml` gives it. For a KMZ it is the `document` of the result.
 * @param options - How styles are written.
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
 * toGeoJson(document, { style: "simplestyle" });
 * toGeoJson(document, { style: (style) => ({ weight: style.LineStyle?.width }) });
 * ```
 */
export function toGeoJson(
  document: KmlDocument,
  options?: { readonly style?: "togeojson" },
): FeatureCollection<Geometry | null, KmlProperties & TogeojsonStyleProperties>;
export function toGeoJson(
  document: KmlDocument,
  options: { readonly style: "simplestyle" },
): FeatureCollection<Geometry | null, KmlProperties & SimplestyleProperties>;
export function toGeoJson<Properties extends object>(
  document: KmlDocument,
  options: { readonly style: StyleFunction<Properties> },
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

  const converted = (feature: DrawnFeature): Feature<Geometry | null, KmlProperties> => {
    const parts = feature.kind === "Placemark" ? partsOf(feature.AbstractGeometryGroup) : [];
    // What KML and the style say wins over data that has the same name.
    const properties: KmlProperties = Object.fromEntries([
      ...dataEntries(feature, schemas),
      ...Object.entries(styleProperties(styleOf(feature).style, feature) ?? {}),
      ...Object.entries({ ...ownProperties(feature), ...timesOf(parts) }),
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
    features: drawnFeatures(document.kml.AbstractFeatureGroup).map(converted),
  };
}
