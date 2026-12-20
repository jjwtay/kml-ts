/**
 * Public API entry point for @kml-ts/parser. Re-exports only.
 */
export { buildKml } from "./internal/build.js";
export { detectKmlVersion } from "./internal/detect.js";
export { parseKml } from "./internal/parse.js";
export type { Kml22GxDocument, Kml23Document, KmlDocument, KmlVersion } from "./types.js";
