/** Compares the geometries of `toGeoJson` with those of `@tmcw/togeojson`. */
import { toGeoJson } from "@kml-ts/geojson";
import { parseKml } from "@kml-ts/parser";
import { kml } from "@tmcw/togeojson";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";

import { dom, kmlFiles } from "./files.mjs";

const position = (numbers) => numbers.map((number) => Number(number.toFixed(9))).join(",");

/** The simple geometries in one: how they are grouped, and where a ring starts, can differ. */
function parts(geometry) {
  if (!geometry) {
    return [];
  }
  const { type, coordinates, geometries } = geometry;
  if (type === "GeometryCollection") {
    return geometries.flatMap(parts);
  }
  if (type.startsWith("Multi")) {
    return coordinates.flatMap((inner) => parts({ type: type.slice(5), coordinates: inner }));
  }
  const text = {
    Point: () => position(coordinates),
    LineString: () => coordinates.map(position).join(" "),
    Polygon: () =>
      coordinates.map((ring) => ring.slice(0, -1).map(position).toSorted().join(" ")).join(" / "),
  }[type]();
  return [`${type} ${text}`];
}

function without(all, others) {
  const left = [...others];
  return all.filter((part) => {
    const index = left.indexOf(part);
    if (index !== -1) {
      left.splice(index, 1);
    }
    return index === -1;
  });
}

const options = { errors: "report", onReport: () => {} };
const count = { files: 0, "same geometries": 0, "kml-ts fails": 0, "togeojson fails": 0 };
const details = [];
for (const { name, xml } of kmlFiles()) {
  count.files += 1;
  let ours;
  let theirs;
  try {
    ours = toGeoJson(parseKml(xml, adapter, options), options).features;
  } catch (error) {
    count["kml-ts fails"] += 1;
    details.push(`kml-ts fails\t${name}\t${String(error.message).slice(0, 120)}`);
  }
  try {
    theirs = kml(dom(xml)).features.filter(Boolean);
  } catch (error) {
    count["togeojson fails"] += 1;
    details.push(`togeojson fails\t${name}\t${String(error.message).slice(0, 120)}`);
  }
  if (ours === undefined || theirs === undefined) {
    continue;
  }
  const [a, b] = [ours, theirs].map((features) => features.flatMap((f) => parts(f.geometry)));
  const [onlyOurs, onlyTheirs] = [without(a, b), without(b, a)];
  if (onlyOurs.length === 0 && onlyTheirs.length === 0) {
    count["same geometries"] += 1;
  } else {
    details.push(
      `${name}\tonly kml-ts ${onlyOurs.length}: ${onlyOurs[0]?.slice(0, 60) ?? ""}` +
        `\tonly togeojson ${onlyTheirs.length}: ${onlyTheirs[0]?.slice(0, 60) ?? ""}`,
    );
  }
}
console.table([count]);
console.log(details.join("\n"));
