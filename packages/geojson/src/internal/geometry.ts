/** The geometry of a placemark as GeoJSON. */
import { parseCoord, parseCoordinates, type Position as KmlPosition } from "@kml-ts/parser";
import type { Geometry, LineString, Point, Polygon, Position } from "geojson";

import type { KmlFeature } from "../types.js";
import { unlessBad, type OnCoordinatesError } from "./errors.js";
import { checkFinite } from "./finite.js";
import { closed, counterclockwise, MIN_RING } from "./ring.js";

type Placemark = Extract<KmlFeature, { readonly kind: "Placemark" }>;
type KmlGeometry = NonNullable<Placemark["AbstractGeometryGroup"]>;
type KmlPolygon = Extract<KmlGeometry, { readonly kind: "Polygon" }>;
type KmlModel = Extract<KmlGeometry, { readonly kind: "Model" }>;
type KmlTrack = Omit<Extract<KmlGeometry, { readonly kind: "Track" | "gx:Track" }>, "kind">;

/** A geometry without parts, and the times of its positions when it is a track. */
export interface Part {
  readonly geometry: Point | LineString | Polygon;
  readonly times?: readonly string[];
}

function pointOf(position: KmlPosition | undefined): Part[] {
  return position === undefined
    ? []
    : [{ geometry: { type: "Point", coordinates: [...position] } }];
}

function lineOf(coordinates: readonly string[] | undefined): Part[] {
  const positions = parseCoordinates(coordinates).map((position) => [...position]);
  return positions.length < 2 ? [] : [{ geometry: { type: "LineString", coordinates: positions } }];
}

/** The ring with these coordinates in the direction it needs. `undefined` when it has no area. */
function ringOf(
  coordinates: readonly string[] | undefined,
  isOuter: boolean,
): Position[] | undefined {
  const ring = closed(parseCoordinates(coordinates).map((position) => [...position]));
  if (ring.length < MIN_RING) {
    return undefined;
  }
  return counterclockwise(ring) === isOuter ? ring : ring.toReversed();
}

function polygonOf({ outerBoundaryIs, innerBoundaryIs }: KmlPolygon): Part[] {
  const outer = ringOf(outerBoundaryIs?.LinearRing?.coordinates, true);
  if (outer === undefined) {
    return [];
  }
  const holes = (innerBoundaryIs ?? [])
    .map(({ LinearRing }) => ringOf(LinearRing?.coordinates, false))
    .filter((ring) => ring !== undefined);
  return [{ geometry: { type: "Polygon", coordinates: [outer, ...holes] } }];
}

function modelOf({ Location }: KmlModel): Part[] {
  const { longitude, latitude, altitude } = Location ?? {};
  if (longitude === undefined || latitude === undefined) {
    return [];
  }
  checkFinite({ longitude, latitude, altitude });
  return pointOf(altitude === undefined ? [longitude, latitude] : [longitude, latitude, altitude]);
}

/** A track as a line, without the samples whose position is not known. */
function trackOf({ coord, when }: KmlTrack): Part[] {
  const samples = (coord ?? []).flatMap((text, index) => {
    const position = parseCoord(text);
    return position === undefined ? [] : [{ position: [...position], time: when?.[index] ?? "" }];
  });
  const [first, ...others] = samples.map(({ position }) => position);
  if (first === undefined) {
    return [];
  }
  const geometry: Point | LineString =
    others.length === 0
      ? { type: "Point", coordinates: first }
      : { type: "LineString", coordinates: [first, ...others] };
  return [when === undefined ? { geometry } : { geometry, times: samples.map(({ time }) => time) }];
}

/**
 * The parts of `geometry`, with those of the geometries in it. One with bad
 * coordinates is left out as a whole: without a position, or a hole, it would
 * be another shape.
 */
export function partsOf(geometry: KmlGeometry | undefined, onError: OnCoordinatesError): Part[] {
  const unlessBadPart = (convert: () => Part[]): Part[] => unlessBad(convert, [], onError);
  switch (geometry?.kind) {
    case "Point":
      return unlessBadPart(() => pointOf(parseCoordinates(geometry.coordinates)[0]));
    case "LineString":
    case "LinearRing":
      return unlessBadPart(() => lineOf(geometry.coordinates));
    case "Polygon":
      return unlessBadPart(() => polygonOf(geometry));
    case "Model":
      return unlessBadPart(() => modelOf(geometry));
    case "Track":
    case "gx:Track":
      return unlessBadPart(() => trackOf(geometry));
    case "MultiTrack":
    case "gx:MultiTrack":
      return (geometry.Track ?? []).flatMap((track) => unlessBadPart(() => trackOf(track)));
    case "MultiGeometry":
      return (geometry.AbstractGeometryGroup ?? []).flatMap((part) => partsOf(part, onError));
    case undefined:
      return [];
  }
}

/**
 * One geometry with all of `parts`. RFC 7946 asks for a multi geometry, and
 * not a collection, where all are of one type.
 */
export function geometryOf(parts: readonly Part[]): Geometry | null {
  const geometries = parts.map(({ geometry }) => geometry);
  const [first] = geometries;
  if (first === undefined) {
    return null;
  }
  if (geometries.length === 1) {
    return first;
  }
  const points = geometries.filter((geometry) => geometry.type === "Point");
  const lines = geometries.filter((geometry) => geometry.type === "LineString");
  const polygons = geometries.filter((geometry) => geometry.type === "Polygon");
  switch (geometries.length) {
    case points.length:
      return { type: "MultiPoint", coordinates: points.map(({ coordinates }) => coordinates) };
    case lines.length:
      return { type: "MultiLineString", coordinates: lines.map(({ coordinates }) => coordinates) };
    case polygons.length:
      return { type: "MultiPolygon", coordinates: polygons.map(({ coordinates }) => coordinates) };
    default:
      return { type: "GeometryCollection", geometries };
  }
}
