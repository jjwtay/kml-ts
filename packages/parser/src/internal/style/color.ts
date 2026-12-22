/** Colors as numbers. */

/** A color with red, green and blue from 0 to 255, and alpha from 0 (clear) to 1 (solid), as in CSS. */
export interface RgbaColor {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
  readonly alpha: number;
}

/** Thrown by {@link parseColor} and {@link formatColor} for what is not a color. */
export class ColorError extends Error {
  override readonly name: string = "ColorError";
}

const COLOR = /^[\da-f]{8}$/i;

/**
 * Reads a KML color, which is eight hexadecimal digits in the order alpha,
 * blue, green, red.
 *
 * @param color - A color of a style or overlay, such as `"7fff0000"`.
 * @returns The four values.
 * @throws {@link ColorError} When it is not eight hexadecimal digits.
 *
 * @example
 * ```ts
 * const { red, green, blue, alpha } = parseColor("7fff0000"); // half-transparent blue
 * const css = `rgb(${red} ${green} ${blue} / ${alpha})`;
 * ```
 */
export function parseColor(color: string): RgbaColor {
  const text = color.trim();
  if (!COLOR.test(text)) {
    throw new ColorError(`expected a color of eight hexadecimal digits, got "${color}"`);
  }
  const byte = (index: number): number => Number.parseInt(text.slice(index, index + 2), 16);
  return { red: byte(6), green: byte(4), blue: byte(2), alpha: byte(0) / 255 };
}

/**
 * Writes a KML color. It is the reverse of {@link parseColor}.
 *
 * @param color - The four values. They are rounded to those a KML color can have.
 * @returns Eight hexadecimal digits in the order alpha, blue, green, red.
 * @throws {@link ColorError} When a value is out of its range.
 *
 * @example
 * ```ts
 * formatColor({ red: 0, green: 0, blue: 255, alpha: 0.5 }); // "80ff0000"
 * ```
 */
export function formatColor({ red, green, blue, alpha }: RgbaColor): string {
  return [alpha * 255, blue, green, red]
    .map((value) => {
      if (!(value >= 0 && value <= 255)) {
        throw new ColorError(
          `expected red, green and blue from 0 to 255 and alpha from 0 to 1, got ${red}, ${green}, ${blue} and ${alpha}`,
        );
      }
      return Math.round(value).toString(16).padStart(2, "0");
    })
    .join("");
}
