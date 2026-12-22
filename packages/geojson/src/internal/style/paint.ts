/** The properties for lines and polygons, which togeojson and simplestyle both have. */
import type { KmlFeature, KmlStyle } from "../../types.js";
import { finite } from "../finite.js";
import { partsOf } from "../geometry.js";
import { cssColor } from "./color.js";

/**
 * Whether all that is drawn of `feature` is polygons, whose lines are outlines.
 * Geometries with bad coordinates do not count: `toGeoJson` handles those.
 */
function isPolygons(feature: KmlFeature): boolean {
  const parts =
    feature.kind === "Placemark" ? partsOf(feature.AbstractGeometryGroup, () => {}) : [];
  return parts.length > 0 && parts.every(({ geometry }) => geometry.type === "Polygon");
}

/** The properties, `undefined` where the style does not say. */
export function paintOf({ LineStyle, PolyStyle }: KmlStyle, feature: KmlFeature) {
  const stroke = cssColor(LineStyle?.color);
  const fill = cssColor(PolyStyle?.color);
  const hidesOutline = PolyStyle?.outline === false && isPolygons(feature);
  return {
    stroke: stroke.color,
    "stroke-opacity": hidesOutline ? 0 : stroke.opacity,
    "stroke-width": finite(LineStyle?.width),
    fill: fill.color,
    "fill-opacity": PolyStyle?.fill === false ? 0 : fill.opacity,
  };
}
