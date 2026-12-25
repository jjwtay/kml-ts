/** Times on large files. Run it with nothing else running. */
import { toGeoJson } from "@kml-ts/geojson";
import { buildKml, parseKml } from "@kml-ts/parser";
import { DOMParser } from "@xmldom/xmldom";
import { DOMParser as LinkeDomParser } from "linkedom";

import { acKit } from "./ac-kit.mjs";
import { adapters } from "./adapters.mjs";
import { isInstalled } from "./installed.mjs";

const { kml } = isInstalled("@tmcw/togeojson") ? await import("@tmcw/togeojson") : {};
const RUNS = 7;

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

function time(run) {
  const times = list(RUNS, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  }).toSorted((a, b) => a - b);
  return { median: Math.round(times[Math.floor(RUNS / 2)]), fastest: Math.round(times[0]) };
}

for (const [input, xml] of Object.entries(inputs)) {
  const theirs = acKit?.parseKml(xml).document;
  const tasks = {
    ...Object.fromEntries(
      Object.entries(adapters).flatMap(([name, adapter]) => {
        const document = parseKml(xml, adapter);
        return [
          [`${name}: read`, () => parseKml(xml, adapter)],
          [`${name}: write`, () => buildKml(document, adapter)],
          [`${name}: read to GeoJSON`, () => toGeoJson(parseKml(xml, adapter))],
        ];
      }),
    ),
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
  console.log(`${input}, ${(xml.length / 1e6).toFixed(1)} MB, in ms (${RUNS} runs)`);
  console.table(Object.fromEntries(Object.entries(tasks).map(([name, run]) => [name, time(run)])));
}
