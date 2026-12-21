import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKmz,
  fromStoredKmz,
  parseKml,
  toStoredKmz,
  type ParsedKmz,
  type StoredKmz,
} from "../src/index.js";
import { kmlFile, KML_FILES } from "./fixtures/kml-files.js";
import { KML_22_GX, KML_23 } from "./fixtures/documents.js";
import { fakeZip } from "./helpers/fake-zip.js";

const KMZ = new Uint8Array([80, 75, 3, 4]);
const ICON = "data:image/png;base64,AQI=";

const zipOf = (kml: string): ReturnType<typeof fakeZip> =>
  fakeZip([
    ["trip/doc.kml", kml],
    ["trip/files/icon.png", new Uint8Array([1, 2])],
  ]);

describe("parseKml with dataUrls", () => {
  it("gives the files as data URLs by path, and nothing that is not plain data", async () => {
    const stored = await parseKml(KMZ, adapter, { zip: zipOf(KML_22_GX), dataUrls: true });
    expectTypeOf(stored).toEqualTypeOf<StoredKmz>();
    expect(stored).toEqual({
      document: parseKml(KML_22_GX, adapter),
      path: "trip/doc.kml",
      files: { "trip/files/icon.png": ICON },
    });
    expect(Object.keys(stored).toSorted()).toEqual(["document", "files", "path"]);
  });

  it("gives entries as before without the option, or with it off", async () => {
    const zip = zipOf(KML_23);
    const off = await parseKml(KMZ, adapter, { zip, dataUrls: false });
    expectTypeOf(off).toEqualTypeOf<ParsedKmz>();
    expect(off.files.map((file) => file.path)).toEqual(["trip/files/icon.png"]);
    expectTypeOf(await parseKml(KMZ, adapter, { zip })).toEqualTypeOf<ParsedKmz>();
  });

  it("is typed as either when the option is not known beforehand", () => {
    const options: { zip: ReturnType<typeof fakeZip>; dataUrls: boolean } = {
      zip: zipOf(KML_23),
      dataUrls: true,
    };
    expectTypeOf(parseKml(KMZ, adapter, options)).toEqualTypeOf<Promise<ParsedKmz | StoredKmz>>();
  });
});

describe("toStoredKmz and fromStoredKmz", () => {
  it("converts later what parseKml gave, to the same as parsing with dataUrls", async () => {
    const parsed = await parseKml(KMZ, adapter, { zip: zipOf(KML_22_GX) });
    const direct = await parseKml(KMZ, adapter, { zip: zipOf(KML_22_GX), dataUrls: true });
    expect(await toStoredKmz(parsed)).toEqual(direct);
  });

  it("survives JSON, as in local storage, and comes back as a parsed KMZ", async () => {
    const parsed = await parseKml(KMZ, adapter, { zip: zipOf(KML_23) });
    const text = JSON.stringify(await toStoredKmz(parsed));
    expectTypeOf(text).toBeString();
    const read: StoredKmz = JSON.parse(text);
    const back = fromStoredKmz(read);
    expectTypeOf(back).toEqualTypeOf<ParsedKmz>();
    expect(back.document).toEqual(parsed.document);
    expect(back.path).toBe("trip/doc.kml");
    expect(back.files.map((file) => file.path)).toEqual(["trip/files/icon.png"]);
    expect(await back.files[0]?.bytes()).toEqual(new Uint8Array([1, 2]));
  });

  it("gives back the lookup by the link written in the KML", async () => {
    const stored = await parseKml(KMZ, adapter, { zip: zipOf(KML_23), dataUrls: true });
    const back = fromStoredKmz(stored);
    expect(back.file("./files/icon.png")).toBe(back.files[0]);
    expect(back.file("http://example.com/icon.png")).toBeUndefined();
  });

  it("can be built as a KMZ again", async () => {
    const stored = await parseKml(KMZ, adapter, { zip: zipOf(KML_23), dataUrls: true });
    const zip = fakeZip();
    await buildKmz(fromStoredKmz(stored), adapter, { zip });
    expect(zip.written[0]?.map((file) => [file.path, file.bytes.length])).toEqual([
      ["trip/doc.kml", expect.any(Number)],
      ["trip/files/icon.png", 2],
    ]);
  });

  it.each(KML_FILES)("keeps every part of $name.kml through JSON", async (file) => {
    const version = file.versions[0] ?? "2.2";
    const zip = fakeZip([["doc.kml", kmlFile(file, version)]]);
    const stored = await parseKml(KMZ, adapter, { zip, dataUrls: true });
    const back: unknown = JSON.parse(JSON.stringify(stored));
    expect(back).toStrictEqual(stored);
  });
});
