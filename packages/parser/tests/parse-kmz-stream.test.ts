import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import {
  featuresOf,
  KmzError,
  parseKmlStream,
  type KmlDocument,
  type ParseKmzStreamOptions,
  type ZipAdapter,
  type ZipEntry,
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

/** A zip adapter whose `doc.kml` comes in chunks of `length` bytes, and what was read of it. */
function streamingZip(
  content: Uint8Array,
  length: number,
): { zip: ZipAdapter; limits: unknown[]; given: () => number; closed: () => boolean } {
  const limits: unknown[] = [];
  let given = 0;
  let closed = false;
  const entry: ZipEntry = {
    path: "doc.kml",
    bytes: () => Promise.reject(new Error("read as a whole")),
    async *stream(options) {
      limits.push(options?.maxBytes);
      try {
        for (let start = 0; start < content.length; start += length) {
          given += 1;
          yield content.subarray(start, start + length);
        }
      } finally {
        closed = true;
      }
    },
  };
  return {
    zip: { read: () => Promise.resolve([entry]) },
    limits,
    given: () => given,
    closed: () => closed,
  };
}

describe("parseKmlStream of a KMZ whose files come in chunks", () => {
  it("reads the chunks as they are asked for, and stops", async () => {
    const kml = KML.replace("</Document>", `${"<Placemark/>".repeat(1000)}</Document>`);
    const { zip, given, closed } = streamingZip(utf8(kml), 10);
    for await (const piece of parseKmlStream(KMZ, adapter, { zip, pieceLength: 1 })) {
      expect(namesOf([piece])).toEqual(["é"]);
      break;
    }
    expect(given()).toBeLessThan(50);
    expect(closed()).toBe(true);
  });

  it("finds the encoding in chunks of any length", async () => {
    const latin = Uint8Array.from(`${declared("windows-1252")}${KML}`, (c) => c.charCodeAt(0));
    for (const content of [latin, utf8(`\uFEFF${KML}`), utf8("<kml/>")]) {
      const whole = await read({ zip: fakeZip([["doc.kml", content]]) });
      for (const length of [1, 7, 150, 100_000]) {
        const { zip } = streamingZip(content, length);
        expect(await read({ zip })).toStrictEqual(whole);
      }
    }
  });

  it("rejects above maxKmlBytes, whether the adapter counts or not", async () => {
    const content = utf8(KML);
    const { zip, limits } = streamingZip(content, 10);
    expect(await read({ zip, maxKmlBytes: content.length })).toHaveLength(1);
    expect(limits).toEqual([content.length]);
    await expect(read({ zip, maxKmlBytes: content.length - 1 })).rejects.toThrow(KmzError);

    const counting: ZipAdapter = {
      read: () =>
        Promise.resolve([
          {
            path: "doc.kml",
            bytes: () => Promise.reject(new Error("read as a whole")),
            stream: () => ({
              [Symbol.asyncIterator]: () => ({
                next: () => Promise.reject(new RangeError("too large")),
              }),
            }),
          },
        ]),
    };
    await expect(read({ zip: counting, maxKmlBytes: 5 })).rejects.toThrow(/maxKmlBytes \(5\)/);
  });
});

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
