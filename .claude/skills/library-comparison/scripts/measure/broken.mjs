/** What each library makes of KML that is not valid in ways that real files have. */
import { toGeoJson } from "@kml-ts/geojson";
import { parseKml } from "@kml-ts/parser";
import { kml } from "@tmcw/togeojson";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";

import { acKit } from "./ac-kit.mjs";
import { dom } from "./files.mjs";

const NAMESPACES =
  'xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"';
const file = (content) => `<kml ${NAMESPACES}>${content}</kml>`;
const point = (coordinates) => `<Point><coordinates>${coordinates}</coordinates></Point>`;
const line = (coordinates) =>
  file(`<Placemark><LineString><coordinates>${coordinates}</coordinates></LineString></Placemark>`);
const track =
  "<Track><when>2020-01-01</when><when>2020-01-02</when><coord>1 2 3</coord><coord>4 5 6</coord></Track>";
const gxTrack = track.replaceAll(/(?<=<\/?)(?=Track|coord)/g, "gx:");

const cases = {
  "no namespace": `<kml><Placemark>${point("1,2")}</Placemark></kml>`,
  "a bad boolean": file(`<Placemark><visibility>yes</visibility>${point("1,2")}</Placemark>`),
  "two names": file(`<Placemark><name>a</name><name>b</name>${point("1,2")}</Placemark>`),
  "an empty point beside a track": file(`<Placemark>${point("")}${gxTrack}</Placemark>`),
  "a multi-track without gx": file(`<Placemark><MultiTrack>${track}</MultiTrack></Placemark>`),
  "several features in <kml>": file(
    `<Placemark>${point("1,2")}</Placemark><Placemark>${point("3,4")}</Placemark>`,
  ),
  "four numbers": file(`<Placemark>${point("1,2,3,20")}</Placemark>`),
  "spaces beside commas": line("1, 2, 3 4, 5, 6"),
  "a comma after each position": line("1,2,3, 4,5,6,"),
  "no spaces between positions": line("1,2,0,4,5,0,7,8,0"),
  "text for numbers": line("no,no 1,2"),
  "no end tag": `<kml ${NAMESPACES}><Placemark>${point("1,2")}</Placemark>`,
};

const geometries = (features) => JSON.stringify(features.map((feature) => feature?.geometry));
const report = { errors: "report", onReport: () => {} };
const libraries = {
  "kml-ts": (xml) => geometries(toGeoJson(parseKml(xml, adapter)).features),
  "kml-ts, report": (xml) => geometries(toGeoJson(parseKml(xml, adapter, report), report).features),
  togeojson: (xml) => geometries(kml(dom(xml)).features),
  "ac-kit, lenient": (xml) =>
    geometries([...acKit.kmlToGeometries(acKit.parseKml(xml, { mode: "lenient" }).document)]),
};

for (const [name, xml] of Object.entries(cases)) {
  console.log(`## ${name}`);
  for (const [library, read] of Object.entries(libraries)) {
    let result;
    try {
      result = read(xml);
    } catch (error) {
      result = `THROWS ${String(error.message).slice(0, 140)}`;
    }
    console.log(`  ${library.padEnd(16)} ${result}`);
  }
}
