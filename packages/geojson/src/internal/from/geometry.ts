/** The geometry of a placemark from GeoJSON. */
import { formatCoord, formatCoordinates, type Position as KmlPosition } from "@kml-ts/parser";
import type { Geometry, Position } from "geojson";

/** The positions of a track and the time of each. */
export interface Samples {
  readonly when: readonly string[];
  readonly coord: readonly string[];
}

interface Ring {
  readonly LinearRing: { readonly coordinates: readonly string[] };
}

/** A geometry of KML, in which a version has its own type for `Track`. */
export type Shape<Track> =
  | { readonly kind: "Point"; readonly coordinates: readonly string[] }
  | { readonly kind: "LineString"; readonly coordinates: readonly string[] }
  | {
      readonly kind: "Polygon";
      readonly outerBoundaryIs: Ring;
      readonly innerBoundaryIs?: readonly Ring[];
    }
  | { readonly kind: "MultiGeometry"; readonly AbstractGeometryGroup: readonly Shape<Track>[] }
  | Track;

/** Makes the track elements of a version. */
export interface TrackMaker<Track> {
  readonly track: (samples: Samples) => Track;
  readonly multiTrack: (tracks: readonly Samples[]) => Track;
}

/** The first three numbers. RFC 7946 lets readers ignore more. */
function kmlPosition([
  longitude = Number.NaN,
  latitude = Number.NaN,
  altitude,
]: Position): KmlPosition {
  return altitude === undefined ? [longitude, latitude] : [longitude, latitude, altitude];
}

export function kmlCoordinates(positions: readonly Position[]): string[] {
  return formatCoordinates(positions.map(kmlPosition));
}

const ringOf = (positions: readonly Position[]): Ring => ({
  LinearRing: { coordinates: kmlCoordinates(positions) },
});

/** The geometries that `geometry` is made of, or itself when it is one. */
function partsOf(geometry: Geometry): Geometry[] {
  switch (geometry.type) {
    case "MultiPoint":
      return geometry.coordinates.map((coordinates) => ({ type: "Point", coordinates }));
    case "MultiLineString":
      return geometry.coordinates.map((coordinates) => ({ type: "LineString", coordinates }));
    case "MultiPolygon":
      return geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }));
    case "GeometryCollection":
      return geometry.geometries;
    default:
      return [geometry];
  }
}

function isMulti({ type }: Geometry): boolean {
  return type.startsWith("Multi") || type === "GeometryCollection";
}

/** The samples of a track with `times`, when `geometry` has a position for each. */
function samplesOf(geometry: Geometry, times: readonly string[]): Samples | undefined {
  const positions =
    geometry.type === "Point"
      ? [geometry.coordinates]
      : geometry.type === "LineString"
        ? geometry.coordinates
        : [];
  return times.length > 0 && positions.length === times.length
    ? { when: times, coord: positions.map((position) => formatCoord(kmlPosition(position))) }
    : undefined;
}

/** `geometry` without times, or `undefined` when it is empty. */
export function shapeOf(geometry: Geometry | null): Shape<never> | undefined {
  if (geometry === null) {
    return undefined;
  }
  if (isMulti(geometry)) {
    const shapes = partsOf(geometry)
      .map(shapeOf)
      .filter((shape) => shape !== undefined);
    return shapes.length === 0
      ? undefined
      : { kind: "MultiGeometry", AbstractGeometryGroup: shapes };
  }
  switch (geometry.type) {
    case "Point":
      return geometry.coordinates.length === 0
        ? undefined
        : { kind: "Point", coordinates: kmlCoordinates([geometry.coordinates]) };
    case "LineString":
      return geometry.coordinates.length === 0
        ? undefined
        : { kind: "LineString", coordinates: kmlCoordinates(geometry.coordinates) };
    case "Polygon": {
      const [outer, ...holes] = geometry.coordinates;
      return outer === undefined || outer.length === 0
        ? undefined
        : {
            kind: "Polygon",
            outerBoundaryIs: ringOf(outer),
            ...(holes.length === 0 ? {} : { innerBoundaryIs: holes.map(ringOf) }),
          };
    }
    default:
      return undefined;
  }
}

/**
 * `geometry` with a track where `times` has the times of its positions: a list
 * for a geometry of one part, or a list for each part, which is empty for a
 * part that is not a track. `undefined` when the times do not fit.
 */
export function timedShapeOf<Track>(
  geometry: Geometry,
  times: readonly string[] | readonly (readonly string[])[],
  { track, multiTrack }: TrackMaker<Track>,
): Shape<Track> | undefined {
  const lists = times.filter((time) => typeof time !== "string");
  if (lists.length < times.length) {
    const whole = times.filter((time) => typeof time === "string");
    const samples = lists.length === 0 ? samplesOf(geometry, whole) : undefined;
    return samples === undefined ? undefined : track(samples);
  }
  const parts = partsOf(geometry);
  if (!isMulti(geometry) || parts.length !== lists.length) {
    return undefined;
  }
  const timed = parts.map((part, index) => {
    const list = lists[index] ?? [];
    return { part, isTrack: list.length > 0, samples: samplesOf(part, list) };
  });
  const samples = timed.map((each) => each.samples).filter((each) => each !== undefined);
  if (samples.length !== timed.filter(({ isTrack }) => isTrack).length || samples.length === 0) {
    return undefined;
  }
  if (samples.length === parts.length) {
    return multiTrack(samples);
  }
  const shapes = timed
    .map((each) => (each.samples === undefined ? shapeOf(each.part) : track(each.samples)))
    .filter((shape) => shape !== undefined);
  return { kind: "MultiGeometry", AbstractGeometryGroup: shapes };
}
