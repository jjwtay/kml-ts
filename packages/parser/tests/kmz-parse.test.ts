import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  KmzError,
  parseKml,
  strictReadOptions,
  type KmlDocument,
  type ParsedKmz,
  type ZipAdapter,
  type ZipEntry,
} from "../src/index.js";
import { KML_22_GX, KML_23 } from "./fixtures/documents.js";
import { fakeZip } from "./helpers/fake-zip.js";

const KMZ = new Uint8Array([80, 75, 3, 4]);

describe("parseKml with a KMZ archive", () => {
  it("parses the main KML file and gives the other files with it", async () => {
    const zip = fakeZip([
      ["doc.kml", KML_22_GX],
      ["files/icon.png", new Uint8Array([1, 2])],
    ]);
    const kmz = await parseKml(KMZ, adapter, { zip });
    expectTypeOf(kmz).toEqualTypeOf<ParsedKmz>();
    expect(kmz.document).toEqual(parseKml(KML_22_GX, adapter));
    expect(kmz.path).toBe("doc.kml");
    expect(kmz.files.map((file) => file.path)).toEqual(["files/icon.png"]);
    expect(await kmz.files[0]?.bytes()).toEqual(new Uint8Array([1, 2]));
  });

  it("reads the main file as the KML version it is", async () => {
    const kmz = await parseKml(KMZ, adapter, { zip: fakeZip([["doc.kml", KML_23]]) });
    expect(kmz.document.version).toBe("2.3");
  });

  it("reads the main file with the read options, or the defaults", async () => {
    const xml = '<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark/><Placemark/></kml>';
    const zip = fakeZip([["doc.kml", xml]]);
    expect((await parseKml(KMZ, adapter, { zip })).document).toEqual(parseKml(xml, adapter));
    await expect(parseKml(KMZ, adapter, { zip, read: strictReadOptions })).rejects.toThrow(
      /at most one of/,
    );
  });

  it("takes an ArrayBuffer, as a File gives one", async () => {
    const zip = fakeZip([["doc.kml", KML_22_GX]]);
    const kmz = await parseKml(KMZ.buffer, adapter, { zip });
    expect(kmz.document.version).toBe("2.2");
    expect(zip.received[0]).toEqual(KMZ);
  });

  it("rejects when the main file is not KML", async () => {
    const zip = fakeZip([["doc.kml", "<html/>"]]);
    await expect(parseKml(KMZ, adapter, { zip })).rejects.toThrow(/expected root/);
  });

  it("rejects an archive without a .kml file", async () => {
    const zip = fakeZip([["hi.txt", "hi"]]);
    await expect(parseKml(KMZ, adapter, { zip })).rejects.toThrow(KmzError);
  });

  it("rejects, and does not throw, when no zip adapter is given", async () => {
    // @ts-expect-error The types require `options.zip` with an archive; JavaScript callers can leave it out.
    const result: Promise<ParsedKmz> = parseKml(KMZ, adapter);
    await expect(result).rejects.toThrow(KmzError);
    await expect(result).rejects.toThrow(/zip adapter/);
  });

  it("still parses text without a zip adapter, and ignores one that is given", () => {
    const zip = fakeZip([]);
    expect(parseKml(KML_23, adapter, { zip })).toEqual(parseKml(KML_23, adapter));
    expect(parseKml(KML_23, adapter, {})).toEqual(parseKml(KML_23, adapter));
    expect(zip.received).toEqual([]);
  });

  it("is typed by what it is given", () => {
    const zip = fakeZip([]);
    expectTypeOf(parseKml(KML_23, adapter)).toEqualTypeOf<KmlDocument>();
    expectTypeOf(parseKml(KML_23, adapter, { zip })).toEqualTypeOf<KmlDocument>();
    expectTypeOf<ParsedKmz["document"]>().toEqualTypeOf<KmlDocument>();
    expectTypeOf<ParsedKmz["files"]>().toEqualTypeOf<readonly ZipEntry[]>();
    expectTypeOf<ZipAdapter["read"]>().toEqualTypeOf<
      (data: Uint8Array) => Promise<readonly ZipEntry[]>
    >();
  });
});
