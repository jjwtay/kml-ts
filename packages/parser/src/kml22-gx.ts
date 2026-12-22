/**
 * Entry point `@kml-ts/parser/kml22-gx`: parses and builds KML 2.2 with the
 * Google `gx` extension only, typed by `@kml-ts/kml22-gx`. Re-exports only.
 */
export { buildKml } from "./generated/kml22-gx.xml.js";
export { CoordinatesError, parseCoord, parseCoordinates } from "./internal/coordinates.js";
export type { Position } from "./internal/coordinates.js";
export { parseKml } from "./internal/parse-kml22-gx.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export type { KmlReadOptions, ParseKmlTextOptions } from "./types.js";
