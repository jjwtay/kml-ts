/**
 * Entry point `@kml-ts/parser/kml23`: parses and builds KML 2.3 only, typed
 * by `@kml-ts/kml23`. Re-exports only.
 */
export { buildKml } from "./internal/build-kml23.js";
export {
  CoordinatesError,
  formatCoord,
  formatCoordinates,
  parseCoord,
  parseCoordinates,
} from "./internal/coordinates.js";
export type { Position } from "./internal/coordinates.js";
export { featuresOf } from "./internal/features/kml23.js";
export type { VisitedFeature } from "./internal/features/visit.js";
export { parseKml } from "./internal/parse-kml23.js";
export { parseKmlStream } from "./internal/parse-stream-kml23.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export { ColorError, formatColor, parseColor } from "./internal/style/color.js";
export type { RgbaColor } from "./internal/style/color.js";
export type { ResolvedStyle, StyleResolver, StyleState } from "./internal/style/resolve.js";
export { styleResolver } from "./internal/style/kml23.js";
export type { ParseKmlStreamOptions, ParseKmzStreamOptions } from "./stream-types.js";
export type {
  BuildKmlOptions,
  KmlReadOptions,
  KmlReadReport,
  ParseKmlTextOptions,
} from "./types.js";
