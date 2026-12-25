import { parseKml, parseKmlStream } from "@kml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { expect, it } from "vitest";

import { toGeoJson } from "../src/index.js";

const point = (name: string): string =>
  `<Placemark><name>${name}</name><styleUrl>#s</styleUrl><ExtendedData><SchemaData schemaUrl="#t">` +
  '<SimpleData name="n">1</SimpleData></SchemaData></ExtendedData><Point><coordinates>1,2</coordinates></Point></Placemark>';

it("gives the same features for the pieces of a file as for the whole file", async () => {
  const xml =
    '<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Map</name>' +
    '<Schema id="t" name="t"><SimpleField type="int" name="n"/></Schema>' +
    '<Style id="s"><LineStyle><color>ff0000ff</color></LineStyle></Style>' +
    `<Folder>${point("1")}<name>A</name>${point("2")}</Folder>${point("3")}</Document></kml>`;
  const whole = toGeoJson(parseKml(xml, adapter)).features;
  expect(whole[2]?.properties).toMatchObject({ stroke: "#ff0000", n: 1 });

  const pieces = [];
  for await (const piece of parseKmlStream(xml, adapter, { pieceLength: 1 })) {
    pieces.push(toGeoJson(piece).features);
  }
  expect(pieces.length).toBeGreaterThan(3);
  // The name of the folder comes after its first feature.
  expect(pieces.flat().slice(1)).toEqual(whole.slice(1));
});
