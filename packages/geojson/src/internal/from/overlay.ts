/**
 * Ground overlays, which GeoJSON has as the polygon around their image, and
 * network links, which have no geometry.
 */
import type { Geometry, Position } from "geojson";

import { counterclockwise } from "../ring.js";
import { kmlCoordinates } from "./geometry.js";
import { text, type Properties } from "./taker.js";

/** Where an overlay is: a box with straight sides, or the corners of its image. */
export type Extent =
  | {
      readonly kind: "LatLonBox";
      readonly north: number;
      readonly south: number;
      readonly east: number;
      readonly west: number;
    }
  | { readonly kind: "LatLonQuad"; readonly coordinates: readonly string[] };

export interface NetworkLink {
  readonly href: string | undefined;
}

export interface Overlay {
  readonly extent: Extent;
  readonly href: string | undefined;
}

/**
 * The place of an image with its corners in `ring`. Counterclockwise they
 * begin at the lower left of the image, as in KML and from toGeoJson, and
 * clockwise at the upper left, as @tmcw/togeojson gives those of a box.
 */
function extentOf(ring: readonly Position[]): Extent | undefined {
  const [first, , , , last] = ring;
  if (ring.length !== 5 || first?.[0] !== last?.[0] || first?.[1] !== last?.[1]) {
    return undefined;
  }
  const corners = counterclockwise(ring) ? ring.slice(0, 4) : ring.slice(0, 4).toReversed();
  const [[west, south] = [], lowerRight = [], [east, north] = [], upperLeft = []] = corners;
  if (west === undefined || south === undefined || east === undefined || north === undefined) {
    return undefined;
  }
  const isBox =
    west < east &&
    south < north &&
    lowerRight[0] === east &&
    lowerRight[1] === south &&
    upperLeft[0] === west &&
    upperLeft[1] === north;
  return isBox
    ? { kind: "LatLonBox", north, south, east: east > 180 ? east - 360 : east, west }
    : {
        kind: "LatLonQuad",
        coordinates: kmlCoordinates(corners),
      };
}

/** Uses the properties of a network link when `properties` and `geometry` are one. */
export function takeNetworkLink(
  properties: Properties,
  geometry: Geometry | null,
): NetworkLink | undefined {
  const isLink = properties.take("@geometry-type", (value) =>
    value === "networklink" && geometry === null ? true : undefined,
  );
  return isLink === true ? { href: properties.take("href", text) } : undefined;
}

/** Uses the properties of an overlay when `properties` and `geometry` are one. */
export function takeOverlay(
  properties: Properties,
  geometry: Geometry | null,
): Overlay | undefined {
  const [ring, ...holes] = geometry?.type === "Polygon" ? geometry.coordinates : [];
  const extent = ring === undefined || holes.length > 0 ? undefined : extentOf(ring);
  const isOverlay = properties.take("@geometry-type", (value) =>
    value === "groundoverlay" && extent !== undefined ? true : undefined,
  );
  return isOverlay === true && extent !== undefined
    ? { extent, href: properties.take("href", text) }
    : undefined;
}
