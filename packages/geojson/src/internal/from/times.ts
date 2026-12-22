/** The times of the positions of a geometry, in `coordinateProperties`. */
import type { Geometry } from "geojson";

import { timedShapeOf, type Shape, type TrackMaker } from "./geometry.js";
import { dateTime } from "./own-properties.js";
import { isRecord, type Properties, type Reader } from "./taker.js";

const NAME = "coordinateProperties";

const timeList: Reader<readonly string[]> = (value) => {
  const times = Array.isArray(value) ? value.map(dateTime) : [undefined];
  const valid = times.filter((time) => time !== undefined);
  return valid.length === times.length ? valid : undefined;
};

const timeLists: Reader<readonly (readonly string[])[]> = (value) => {
  const lists = Array.isArray(value) ? value.map(timeList) : [undefined];
  const valid = lists.filter((list) => list !== undefined);
  return valid.length === lists.length ? valid : undefined;
};

/** Uses the times in `properties` when they fit `geometry`, which is a track then. */
export function takeTrack<Track>(
  properties: Properties,
  geometry: Geometry | null,
  maker: TrackMaker<Track>,
): Shape<Track> | undefined {
  let others: Readonly<Record<string, unknown>> = {};
  const shape = properties.take(NAME, (value) => {
    if (!isRecord(value) || geometry === null) {
      return undefined;
    }
    const { times, ...more } = value;
    const read = timeList(times) ?? timeLists(times);
    others = more;
    return read === undefined ? undefined : timedShapeOf(geometry, read, maker);
  });
  if (shape !== undefined) {
    for (const [name, value] of Object.entries(others)) {
      properties.put(`${NAME}.${name}`, value);
    }
  }
  return shape;
}
