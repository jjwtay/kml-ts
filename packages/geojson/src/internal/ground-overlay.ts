/** The area that the image of a `<GroundOverlay>` covers. */
import { parseCoordinates } from "@kml-ts/parser";
import type { Polygon, Position } from "geojson";

import type { KmlFeature } from "../types.js";
import { checkFinite } from "./finite.js";
import { closed, counterclockwise, MIN_RING } from "./ring.js";

type GroundOverlay = Extract<KmlFeature, { readonly kind: "GroundOverlay" }>;

interface Box {
  readonly north?: number;
  readonly south?: number;
  readonly east?: number;
  readonly west?: number;
  /** Degrees counterclockwise around the middle. */
  readonly rotation?: number;
}

/** The box, or the coordinates of the four corners, of an overlay of either version. */
function extentOf(overlay: GroundOverlay): Box | readonly string[] | undefined {
  if ("AbstractExtentGroup" in overlay) {
    const extent = overlay.AbstractExtentGroup;
    return extent?.kind === "LatLonQuad" ? extent.coordinates : extent;
  }
  if ("LatLonQuad" in overlay || "LatLonBox" in overlay) {
    return overlay.LatLonQuad?.[0]?.coordinates ?? overlay.LatLonBox;
  }
  return undefined;
}

function isCorners(extent: Box | readonly string[]): extent is readonly string[] {
  return Array.isArray(extent);
}

/** The corners of `box`, from the south west one counterclockwise, as a quad has them. */
function cornersOf({ north, south, east, west, rotation = 0 }: Box): Position[] {
  if (north === undefined || south === undefined || east === undefined || west === undefined) {
    return [];
  }
  checkFinite({ north, south, east, west, rotation });
  // A box over the antimeridian has its east west of its west.
  const right = east < west ? east + 360 : east;
  const corners: [number, number][] = [
    [west, south],
    [right, south],
    [right, north],
    [west, north],
  ];
  if (rotation === 0) {
    return corners;
  }
  const middle = { x: (west + right) / 2, y: (north + south) / 2 };
  const angle = (rotation * Math.PI) / 180;
  // Turned in a plane where a degree of longitude is as long as it is there.
  const width = Math.max(Math.cos((middle.y * Math.PI) / 180), Number.EPSILON);
  return corners.map(([x, y]) => {
    const dx = (x - middle.x) * width;
    const dy = y - middle.y;
    return [
      middle.x + (dx * Math.cos(angle) - dy * Math.sin(angle)) / width,
      middle.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    ];
  });
}

/** The area of `overlay`, or `null` when it does not say where it is. */
export function areaOf(overlay: GroundOverlay): Polygon | null {
  const extent = extentOf(overlay);
  if (extent === undefined) {
    return null;
  }
  const ring = closed(
    isCorners(extent)
      ? parseCoordinates(extent).map((position) => [...position])
      : cornersOf(extent),
  );
  if (ring.length < MIN_RING) {
    return null;
  }
  return { type: "Polygon", coordinates: [counterclockwise(ring) ? ring : ring.toReversed()] };
}
