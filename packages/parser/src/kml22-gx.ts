/**
 * Entry point `@kml-ts/parser/kml22-gx`: parses and builds KML 2.2 with the
 * Google `gx` extension only, typed by `@kml-ts/kml22-gx`. Re-exports only.
 */
export { buildKml } from "./internal/build-kml22-gx.js";
export {
  CoordinatesError,
  formatCoord,
  formatCoordinates,
  parseCoord,
  parseCoordinates,
} from "./internal/coordinates.js";
export type { Position } from "./internal/coordinates.js";
export { featuresOf } from "./internal/features/kml22-gx.js";
export type { VisitedFeature } from "./internal/features/visit.js";
export { parseKml } from "./internal/parse-kml22-gx.js";
export { parseKmlStream } from "./internal/parse-stream-kml22-gx.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export { ColorError, formatColor, parseColor } from "./internal/style/color.js";
export type { RgbaColor } from "./internal/style/color.js";
export type { ResolvedStyle, StyleResolver, StyleState } from "./internal/style/resolve.js";
export { styleResolver } from "./internal/style/kml22-gx.js";
export type { ParseKmlStreamOptions, ParseKmzStreamOptions } from "./stream-types.js";
export type {
  BuildKmlOptions,
  KmlReadOptions,
  KmlReadReport,
  ParseKmlTextOptions,
} from "./types.js";
