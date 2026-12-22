/**
 * Public API entry point for @kml-ts/geojson. Re-exports only.
 */
export { simplestyle } from "./internal/style/simplestyle.js";
export { togeojsonStyle } from "./internal/style/togeojson.js";
export { toGeoJson } from "./internal/to-geojson.js";
export type {
  KmlFeature,
  KmlProperties,
  KmlStyle,
  SimplestyleProperties,
  StyleFunction,
  StyleName,
  TogeojsonStyleProperties,
  ToGeoJsonOptions,
} from "./types.js";
