import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import {
  featuresOf,
  KmzError,
  parseKmlStream,
  type KmlDocument,
  type ParseKmzStreamOptions,
} from "../src/index.js";
import { collect } from "./helpers/collect.js";
import { fakeZip, utf8 } from "./helpers/fake-zip.js";

const KMZ = new Uint8Array([80, 75, 3, 4]);
const KML =
  '<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>é</name><Placemark/><Placemark/></Document></kml>';

const declared = (encoding: string): string => `<?xml version="1.0" encoding="${encoding}"?>`;

async function read(
  options: ParseKmzStreamOptions,
  kmz: Uint8Array | ArrayBuffer = KMZ,
): Promise<KmlDocument[]> {
  return collect(parseKmlStream(kmz, adapter, options));
}

const namesOf = (pieces: readonly KmlDocument[]): unknown[] =>
  pieces.map((piece) => piece.kml.AbstractFeatureGroup?.name);

describe("parseKmlStream of a KMZ", () => {
  it("reads the main KML file in pieces, and no other file", async () => {
    const zip = fakeZip([
      ["icon.png", "no"],
      ["doc.kml", KML],
      ["other.kml", "no"],
    ]);
    const pieces = await read({ zip, pieceLength: 1 });
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.flatMap((piece) => [...featuresOf(piece)]).length).toBeGreaterThan(2);
    expect(new Set(namesOf(pieces))).toEqual(new Set(["é"]));
    expect(zip.opened).toEqual(["doc.kml"]);
  });

  it("takes an ArrayBuffer", async () => {
    expect(await read({ zip: fakeZip([["doc.kml", KML]]) }, KMZ.buffer)).toHaveLength(1);
  });

  it("reads the encodings that parseKml reads", async () => {
    const latin = Uint8Array.from(declared("windows-1252") + KML, (c) => c.charCodeAt(0));
    const utf16 = new Uint8Array([
      0xff,
      0xfe,
      ...Array.from(KML, (c) => [c.charCodeAt(0) & 0xff, c.charCodeAt(0) >> 8]).flat(),
    ]);
    for (const content of [latin, utf16, utf8(declared("x-unknown") + KML), utf8(`\uFEFF${KML}`)]) {
      expect(namesOf(await read({ zip: fakeZip([["doc.kml", content]]) }))).toEqual(["é"]);
    }
  });

  it("keeps a character that is on both sides of a cut of the bytes", async () => {
    const name = "é".repeat(200_001);
    const zip = fakeZip([["doc.kml", KML.replace("é", `x${name}`)]]);
    expect(namesOf(await read({ zip }))[0]).toBe(`x${name}`);
  });

  it("rejects without a zip adapter, without a KML file, and above maxKmlBytes", async () => {
    // @ts-expect-error A KMZ needs a zip adapter; this is what JavaScript gets without one.
    await expect(collect(parseKmlStream(KMZ, adapter))).rejects.toThrow(KmzError);
    await expect(read({ zip: fakeZip([["a.png", ""]]) })).rejects.toThrow(KmzError);
    const zip = fakeZip([["doc.kml", KML]]);
    await expect(read({ zip, maxKmlBytes: 10 })).rejects.toThrow(/maxKmlBytes \(10\)/);
    await expect(read({ zip, maxKmlBytes: -1 })).rejects.toThrow(RangeError);
  });
});
