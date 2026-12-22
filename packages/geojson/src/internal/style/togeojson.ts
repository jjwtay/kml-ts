import type { KmlFeature, KmlStyle, TogeojsonStyleProperties } from "../../types.js";
import { finite } from "../finite.js";
import { defined } from "../properties.js";
import { cssColor } from "./color.js";
import { paintOf } from "./paint.js";

/**
 * Gives a style with the property names of `@tmcw/togeojson`. {@link toGeoJson}
 * uses it by default; call it from a function of your own to add to it.
 *
 * @param style - The style of the feature.
 * @param feature - The KML feature.
 * @returns The properties that the style has a value for.
 *
 * @example
 * ```ts
 * toGeoJson(document, {
 *   style: (style, feature) => ({
 *     ...togeojsonStyle(style, feature),
 *     balloon: style.BalloonStyle?.text,
 *   }),
 * });
 * ```
 */
export function togeojsonStyle(style: KmlStyle, feature: KmlFeature): TogeojsonStyleProperties {
  const { IconStyle, LabelStyle } = style;
  const icon = cssColor(IconStyle?.color);
  const label = cssColor(LabelStyle?.color);
  const { xunits = "fraction", yunits = "fraction" } = IconStyle?.hotSpot ?? {};
  const x = finite(IconStyle?.hotSpot?.x);
  const y = finite(IconStyle?.hotSpot?.y);
  const hasOffset = x !== undefined && y !== undefined;
  return defined({
    styleUrl: feature.styleUrl,
    ...paintOf(style, feature),
    icon: IconStyle?.Icon?.href,
    "icon-color": icon.color,
    "icon-opacity": icon.opacity,
    "icon-scale": finite(IconStyle?.scale),
    "icon-heading": finite(IconStyle?.heading),
    "icon-offset": hasOffset ? ([x, y] as const) : undefined,
    "icon-offset-units": hasOffset ? ([xunits, yunits] as const) : undefined,
    "label-color": label.color,
    "label-opacity": label.opacity,
    "label-scale": finite(LabelStyle?.scale),
  });
}
