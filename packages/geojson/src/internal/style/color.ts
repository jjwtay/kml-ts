/** Colors of KML as CSS has them. */
import { ColorError, parseColor } from "@kml-ts/parser";

const hex = (value: number): string => value.toString(16).padStart(2, "0");

/**
 * A KML color as `#rrggbb`, and its opacity from 0 to 1. Both are `undefined`
 * without a color, and for text that is not one: a feature is better without
 * its color than not converted.
 */
export function cssColor(color: string | undefined): {
  readonly color: string | undefined;
  readonly opacity: number | undefined;
} {
  try {
    if (color !== undefined) {
      const { red, green, blue, alpha } = parseColor(color);
      return { color: `#${hex(red)}${hex(green)}${hex(blue)}`, opacity: alpha };
    }
  } catch (error) {
    if (!(error instanceof ColorError)) {
      throw error;
    }
  }
  return { color: undefined, opacity: undefined };
}
