/** The numbers in `<coordinates>` and in the `<coord>` of a track. */
import { groupsOf } from "./coordinate-groups.js";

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
 * not a position, and by {@link formatCoordinates}
 * and {@link formatCoord} for numbers that are not finite.
 */
export class CoordinatesError extends Error {
  override readonly name: string = "CoordinatesError";
}

// `\d+\.?\d*` would match the same, but takes very long for many digits with a mistake after them.
const DIGITS = String.raw`[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?`;
const NUMBER = new RegExp(`^${DIGITS}$`, "i");

/** Two to four numbers with `separator` between them. */
function numbersWith(separator: string): RegExp {
  const number = `(${DIGITS})`;
  const optional = `(?:${separator}${number})?`;
  return new RegExp(`^${number}${separator}${number}${optional}${optional}$`, "i");
}

const WITH_COMMAS = numbersWith(",");
const WITH_SPACES = numbersWith(" ");

/** The number `text` is, or `NaN`. `Number` alone also takes an empty text and `0x10`. */
function numberOf(text: string): number {
  return NUMBER.test(text) ? Number(text) : Number.NaN;
}

function notAPosition(text: string): CoordinatesError {
  return new CoordinatesError(`expected a position of two or three numbers, got "${text}"`);
}

/**
 * The position with the numbers `parts`, which were written as `text`. Some
 * programs write a fourth number, which has no meaning in KML.
 */
function positionOf(parts: readonly string[], text: string, canHaveFourth: boolean): Position {
  const [longitude, latitude, altitude, fourth, ...more] = parts.map(numberOf);
  if (
    longitude !== undefined &&
    latitude !== undefined &&
    more.length === 0 &&
    (fourth === undefined || canHaveFourth) &&
    [longitude, latitude, altitude ?? 0, fourth ?? 0].every(Number.isFinite)
  ) {
    return altitude === undefined ? [longitude, latitude] : [longitude, latitude, altitude];
  }
  throw notAPosition(text);
}

/**
 * The position in `text` when it has the usual form, `form`. Files can have
 * hundreds of thousands of positions, and this is much faster than `positionOf`.
 */
function usualPositionOf(text: string, form: RegExp): Position | undefined {
  const match = form.exec(text);
  if (match === null) {
    return undefined;
  }
  const longitude = Number(match[1]);
  const latitude = Number(match[2]);
  const altitude = match[3] === undefined ? undefined : Number(match[3]);
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(altitude ?? 0) ||
    !Number.isFinite(Number(match[4] ?? 0))
  ) {
    return undefined;
  }
  return altitude === undefined ? [longitude, latitude] : [longitude, latitude, altitude];
}

/** The positions, or `undefined` when one of them does not have the usual form. */
function usualPositionsOf(coordinates: readonly string[]): Position[] | undefined {
  const positions: Position[] = [];
  for (const text of coordinates) {
    const position = usualPositionOf(text, WITH_COMMAS);
    if (position === undefined) {
      return undefined;
    }
    positions.push(position);
  }
  return positions;
}

/** Stands for a comma with a space beside it. XML does not allow this character. */
const SPACED_COMMA = "\u0001";

/** The positions in `text`, which has no spaces: `SPACED_COMMA` is where they were. */
function positionsIn(text: string): Position[] {
  const asText = text.replaceAll(SPACED_COMMA, ",");
  const parts = asText.split(",");
  if (parts.length <= 3 && parts.at(-1) !== "") {
    return [positionOf(parts, asText, false)]; // so few numbers can only be one position
  }
  // The two commas have the same length, so this removes either one.
  const pieces = (asText.endsWith(",") ? text.slice(0, -1) : text)
    .split(SPACED_COMMA)
    .map((piece) => piece.split(","));
  const groups = groupsOf(pieces.map((piece) => piece.length));
  if (groups === undefined) {
    throw notAPosition(asText);
  }
  return groups.map(({ start, end }) =>
    positionOf(pieces.slice(start, end).flat(), asText, end - start === 1),
  );
}

/** The positions of a list in which some have spaces beside their commas, or a mistake. */
function unusualPositionsOf(coordinates: readonly string[]): Position[] {
  const text = coordinates
    .join(" ")
    .replaceAll(/ ?, ?/g, (comma) => (comma === "," ? comma : SPACED_COMMA))
    .trim();
  return text === "" ? [] : text.split(/\s+/).flatMap(positionsIn);
}

/**
 * Reads the `coordinates` of a point, line, ring or `gx:LatLonQuad` as numbers.
 *
 * Spaces beside a comma, as in `1, 2`, are not valid KML, but real files have
 * them. {@link parseKml} splits the text at every space, so that such a
 * position is in two items of `coordinates`; this function joins them again.
 *
 * A fourth number, as in `1,2,3,20`, is left out: KML has no meaning for it.
 * With spaces beside its commas it is an error, since `1,2, 3,4` can be two
 * positions.
 *
 * A comma after a position, as in `1,2,3, 4,5,6,`, is ignored where there is
 * only one way to read the numbers.
 *
 * @param coordinates - The `coordinates` of a parsed element, such as `["-122.08,37.42,0"]`.
 * @returns The positions, in the same order. Empty when there are no coordinates.
 * @throws {@link CoordinatesError} When one does not have two or three numbers, or four as
 * above, with commas between them.
 *
 * @example
 * ```ts
 * parseCoordinates(["-122.08,37.42,0", "-122.09,37.43"]); // [[-122.08, 37.42, 0], [-122.09, 37.43]]
 * parseCoordinates(["-122.08,", "37.42"]); // [[-122.08, 37.42]]
 * parseCoordinates(["-122.08,37.42,0,", "-122.09,37.43,0,"]); // [[-122.08, 37.42, 0], [-122.09, 37.43, 0]]
 * ```
 */
export function parseCoordinates(coordinates: readonly string[] | undefined): Position[] {
  const items = coordinates ?? [];
  return usualPositionsOf(items) ?? unusualPositionsOf(items);
}

/**
 * Reads one `coord` of a track as numbers. It has spaces between its numbers,
 * where `coordinates` has commas. A fourth number is left out.
 *
 * @param coord - An item of the `coord` of a parsed track, such as `"-122.08 37.42 0"`.
 * @returns The position, or `undefined` for an empty `coord`, which means that
 * the position at that time is not known.
 * @throws {@link CoordinatesError} When it does not have two to four numbers with spaces between them.
 *
 * @example
 * ```ts
 * parseCoord("-122.08 37.42 0"); // [-122.08, 37.42, 0]
 * parseCoord(""); // undefined
 * ```
 */
export function parseCoord(coord: string): Position | undefined {
  const text = coord.trim();
  return text === ""
    ? undefined
    : (usualPositionOf(text, WITH_SPACES) ?? positionOf(text.split(/\s+/), text, true));
}

function written(position: Position, separator: string): string {
  if (position.length < 2 || !position.every(Number.isFinite)) {
    throw new CoordinatesError(
      `expected a position of two or three finite numbers, got [${position.join(", ")}]`,
    );
  }
  return position.join(separator);
}

/**
 * Writes positions as the `coordinates` of a point, line or ring. It is the
 * reverse of {@link parseCoordinates}.
 *
 * @param positions - The positions, such as `[[-122.08, 37.42, 0]]`.
 * @returns One text for each position.
 * @throws {@link CoordinatesError} When a number is not finite.
 *
 * @example
 * ```ts
 * formatCoordinates([[-122.08, 37.42, 0], [-122.09, 37.43]]); // ["-122.08,37.42,0", "-122.09,37.43"]
 * ```
 */
export function formatCoordinates(positions: readonly Position[]): string[] {
  return positions.map((position) => written(position, ","));
}

/**
 * Writes a position as one `coord` of a track. It is the reverse of
 * {@link parseCoord}.
 *
 * @param position - The position, or `undefined` where it is not known.
 * @returns The numbers with spaces between them, or an empty text.
 * @throws {@link CoordinatesError} When a number is not finite.
 *
 * @example
 * ```ts
 * formatCoord([-122.08, 37.42, 0]); // "-122.08 37.42 0"
 * ```
 */
export function formatCoord(position: Position | undefined): string {
  return position === undefined ? "" : written(position, " ");
}
