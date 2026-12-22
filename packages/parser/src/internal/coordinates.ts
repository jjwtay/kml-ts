/** The numbers in `<coordinates>` and in the `<coord>` of a track. */

/**
 * A place on the globe, in the order KML has: longitude and latitude in
 * degrees, and the altitude in metres where it is given. GeoJSON has the
 * same order.
 */
export type Position =
  | readonly [longitude: number, latitude: number]
  | readonly [longitude: number, latitude: number, altitude: number];

/**
 * Thrown by {@link parseCoordinates} and {@link parseCoord} for text that is
 * not a position of two or three numbers.
 */
export class CoordinatesError extends Error {
  override readonly name: string = "CoordinatesError";
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** The number `text` is, or `NaN`. `Number` alone also takes an empty text and `0x10`. */
function numberOf(text: string): number {
  return NUMBER.test(text) ? Number(text) : Number.NaN;
}

/** The position with the numbers `parts`, which were written as `text`. */
function positionOf(parts: readonly string[], text: string): Position {
  const [longitude, latitude, altitude, ...more] = parts.map(numberOf);
  if (
    longitude !== undefined &&
    latitude !== undefined &&
    more.length === 0 &&
    [longitude, latitude, altitude ?? 0].every(Number.isFinite)
  ) {
    return altitude === undefined ? [longitude, latitude] : [longitude, latitude, altitude];
  }
  throw new CoordinatesError(`expected a position of two or three numbers, got "${text}"`);
}

/**
 * Reads the `coordinates` of a point, line, ring or `gx:LatLonQuad` as numbers.
 *
 * Spaces beside a comma, as in `1, 2`, are not valid KML, but real files have
 * them. {@link parseKml} splits the text at every space, so that such a
 * position is in two items of `coordinates`; this function joins them again.
 *
 * @param coordinates - The `coordinates` of a parsed element, such as `["-122.08,37.42,0"]`.
 * @returns The positions, in the same order. Empty when there are no coordinates.
 * @throws {@link CoordinatesError} When one is not two or three numbers with commas between them.
 *
 * @example
 * ```ts
 * parseCoordinates(["-122.08,37.42,0", "-122.09,37.43"]); // [[-122.08, 37.42, 0], [-122.09, 37.43]]
 * parseCoordinates(["-122.08,", "37.42"]); // [[-122.08, 37.42]]
 * ```
 */
export function parseCoordinates(coordinates: readonly string[] | undefined): Position[] {
  const text = (coordinates ?? []).join(" ").replaceAll(/ ?, ?/g, ",").trim();
  return text === "" ? [] : text.split(/\s+/).map((tuple) => positionOf(tuple.split(","), tuple));
}

/**
 * Reads one `coord` of a track as numbers. It has spaces between its numbers,
 * where `coordinates` has commas.
 *
 * @param coord - An item of the `coord` of a parsed track, such as `"-122.08 37.42 0"`.
 * @returns The position, or `undefined` for an empty `coord`, which means that
 * the position at that time is not known.
 * @throws {@link CoordinatesError} When it is not two or three numbers with spaces between them.
 *
 * @example
 * ```ts
 * parseCoord("-122.08 37.42 0"); // [-122.08, 37.42, 0]
 * parseCoord(""); // undefined
 * ```
 */
export function parseCoord(coord: string): Position | undefined {
  const text = coord.trim();
  return text === "" ? undefined : positionOf(text.split(/\s+/), text);
}
