/**
 * Times on large files, of our checkout, our published packages and the other
 * libraries. Every task runs once in each round, so that what else the computer
 * does slows all of them down and not only the one that runs at that time.
 */
import { DOMParser } from "@xmldom/xmldom";
import { DOMParser as LinkeDomParser } from "linkedom";

import * as published from "../published/kml-ts.mjs";
import { acKit } from "./ac-kit.mjs";
import { isInstalled } from "./installed.mjs";
import * as checkout from "./kml-ts.mjs";

const { kml } = isInstalled("@tmcw/togeojson") ? await import("@tmcw/togeojson") : {};
/** The first round is not counted: the code is not compiled yet. */
const ROUNDS = 8;

const file = (content) =>
  `<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Style id="s"><LineStyle><color>ff0000ff</color><width>3</width></LineStyle></Style>${content}</Document></kml>`;
const list = (length, item) => Array.from({ length }, (_, index) => item(index));
const positions = (start, length) =>
  list(
    length,
    (i) => `${(-122 + start * 1e-4 + i * 1e-5).toFixed(6)},${(37 + i * 1e-5).toFixed(6)},0`,
  ).join(" ");

const inputs = {
  "10,000 points": file(
    list(
      10_000,
      (i) =>
        `<Placemark id="p${i}"><name>Point ${i}</name><description>Some text &amp; more</description><styleUrl>#s</styleUrl><ExtendedData><Data name="n"><value>${i}</value></Data></ExtendedData><Point><coordinates>${positions(i, 1)}</coordinates></Point></Placemark>`,
    ).join(""),
  ),
  "1,000 lines of 200 positions": file(
    list(
      1000,
      (i) =>
        `<Placemark><name>Line ${i}</name><styleUrl>#s</styleUrl><LineString><coordinates>${positions(i, 200)}</coordinates></LineString></Placemark>`,
    ).join(""),
  ),
};

/** The times of each task, in ms, without those of the first round. */
function timeInTurns(tasks) {
  const names = Object.keys(tasks);
  const times = Object.fromEntries(names.map((name) => [name, []]));
  for (let round = 0; round < ROUNDS; round++) {
    // Back and forth, so that no task always runs after the same other one.
    for (const name of round % 2 === 0 ? names : names.toReversed()) {
      const start = performance.now();
      tasks[name]();
      times[name].push(performance.now() - start);
    }
  }
  return Object.fromEntries(names.map((name) => [name, summary(times[name].slice(1))]));
}

function summary(times) {
  const sorted = times.toSorted((a, b) => a - b);
  return {
    median: Math.round(sorted[Math.floor(sorted.length / 2)]),
    fastest: Math.round(sorted[0]),
  };
}

/** Reading, writing and reading to GeoJSON with one installation of our packages. */
function ourTasks({ adapters, buildKml, parseKml, toGeoJson }, xml, suffix) {
  return Object.fromEntries(
    Object.entries(adapters).flatMap(([name, adapter]) => {
      const document = parseKml(xml, adapter);
      return [
        [`${name}${suffix}: read`, () => parseKml(xml, adapter)],
        [`${name}${suffix}: write`, () => buildKml(document, adapter)],
        [`${name}${suffix}: read to GeoJSON`, () => toGeoJson(parseKml(xml, adapter))],
      ];
    }),
  );
}

for (const [input, xml] of Object.entries(inputs)) {
  const theirs = acKit?.parseKml(xml).document;
  const tasks = {
    ...ourTasks(checkout, xml, ""),
    ...ourTasks(published, xml, ", published"),
    ...(acKit && {
      "ac-kit: read": () => acKit.parseKml(xml),
      "ac-kit: write": () => acKit.printKml(theirs),
      "ac-kit: read to geometries": () => [...acKit.kmlToGeometries(acKit.parseKml(xml).document)],
    }),
    ...(kml && {
      "togeojson with xmldom": () => kml(new DOMParser().parseFromString(xml, "text/xml")),
      "togeojson with linkedom": () => kml(new LinkeDomParser().parseFromString(xml, "text/xml")),
    }),
  };
  console.log(`${input}, ${(xml.length / 1e6).toFixed(1)} MB, in ms (${ROUNDS - 1} rounds)`);
  console.table(timeInTurns(tasks));
}
