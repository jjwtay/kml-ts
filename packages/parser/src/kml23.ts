/**
 * Entry point `@kml-ts/parser/kml23`: parses and builds KML 2.3 only, typed
 * by `@kml-ts/kml23`. Re-exports only.
 */
export { buildKml } from "./generated/kml23.xml.js";
export { CoordinatesError, parseCoord, parseCoordinates } from "./internal/coordinates.js";
export type { Position } from "./internal/coordinates.js";
export { parseKml } from "./internal/parse-kml23.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export type { KmlReadOptions, ParseKmlTextOptions } from "./types.js";
