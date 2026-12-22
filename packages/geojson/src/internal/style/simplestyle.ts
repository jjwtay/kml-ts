import type { KmlFeature, KmlStyle, SimplestyleProperties } from "../../types.js";
import { finite } from "../finite.js";
import { defined } from "../properties.js";
import { cssColor } from "./color.js";
import { paintOf } from "./paint.js";

/** The color that leaves an icon of KML as it is. */
const NO_TINT = "#ffffff";

function markerSize(scale: number | undefined): SimplestyleProperties["marker-size"] {
  if (scale === undefined) {
    return undefined;
  }
  return scale < 0.75 ? "small" : scale > 1.5 ? "large" : "medium";
}

/**
 * Gives a style with the property names of simplestyle. {@link toGeoJson} uses
 * it with the option `style: "simplestyle"`; call it from a function of your
 * own to add to it.
 *
 * The scale of an icon becomes `"small"` under 0.75 and `"large"` over 1.5. A
 * white icon color gives no `marker-color`: in KML it leaves the image of the
 * icon as it is, and does not mean a white marker.
 *
 * @param style - The style of the feature.
 * @param feature - The KML feature.
 * @returns The properties that the style has a value for, and the name as `title`.
 *
 * @example
 * ```ts
 * toGeoJson(document, {
 *   style: (style, feature) => ({ ...simplestyle(style, feature), "marker-symbol": "bus" }),
 * });
 * ```
 */
export function simplestyle(style: KmlStyle, feature: KmlFeature): SimplestyleProperties {
  const { color } = cssColor(style.IconStyle?.color);
  return defined({
    title: feature.name,
    ...paintOf(style, feature),
    "marker-color": color === NO_TINT ? undefined : color,
    "marker-size": markerSize(finite(style.IconStyle?.scale)),
  });
}
