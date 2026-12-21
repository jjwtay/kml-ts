import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  buildKmz,
  KmzError,
  parseKml,
  writeKmz,
  type KmzArchive,
  type ParsedKmz,
  type WritableZipAdapter,
  type ZipAdapter,
  type ZipFile,
} from "../src/index.js";
import { KML_22_GX, KML_23 } from "./fixtures/documents.js";
import { fakeZip, utf8, WRITTEN } from "./helpers/fake-zip.js";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>\n';
const text = (file: ZipFile | undefined): string => new TextDecoder().decode(file?.bytes);
const entry = (path: string, content: string): { path: string; bytes(): Promise<Uint8Array> } => ({
  path,
  bytes: () => Promise.resolve(utf8(content)),
});

describe("writeKmz", () => {
  it("writes the KML as doc.kml, in UTF-8, and gives the archive of the adapter", async () => {
    const zip = fakeZip();
    expect(await writeKmz({ xml: "<kml>Zürich</kml>" }, zip)).toBe(WRITTEN);
    expect(zip.written).toHaveLength(1);
    expect(zip.written[0]?.map((file) => file.path)).toEqual(["doc.kml"]);
    expect(zip.written[0]?.[0]?.bytes).toEqual(utf8("<kml>Zürich</kml>"));
  });

  it("writes the KML first and then the files, in their order, with their bytes", async () => {
    const zip = fakeZip();
    await writeKmz({ xml: "<kml/>", files: [entry("files/b.png", "B"), entry("a.kml", "A")] }, zip);
    expect(zip.written[0]?.map((file) => [file.path, text(file)])).toEqual([
      ["doc.kml", "<kml/>"],
      ["files/b.png", "B"],
      ["a.kml", "A"],
    ]);
  });

  it("writes the KML at the path it is given", async () => {
    const zip = fakeZip();
    await writeKmz({ xml: "<kml/>", path: "trip/Main.KML" }, zip);
    expect(zip.written[0]?.[0]?.path).toBe("trip/Main.KML");
  });

  it("rejects a path for the KML that does not end in .kml", async () => {
    await expect(writeKmz({ xml: "<kml/>", path: "doc.xml" }, fakeZip())).rejects.toThrow(KmzError);
    await expect(writeKmz({ xml: "<kml/>", path: "doc.xml" }, fakeZip())).rejects.toThrow(/\.kml/);
  });

  it("rejects two files with one path, and a file at the path of the KML", async () => {
    const twice = { xml: "<kml/>", files: [entry("a.png", "1"), entry("a.png", "2")] };
    await expect(writeKmz(twice, fakeZip())).rejects.toThrow(KmzError);
    await expect(writeKmz(twice, fakeZip())).rejects.toThrow(/a\.png/);
    const main = { xml: "<kml/>", files: [entry("doc.kml", "1")] };
    await expect(writeKmz(main, fakeZip())).rejects.toThrow(/doc\.kml/);
  });

  it("rejects with an adapter that cannot write archives", async () => {
    const { read }: ZipAdapter = fakeZip();
    // @ts-expect-error The types require an adapter that has `write`; JavaScript callers can pass one without.
    const result: Promise<Uint8Array> = writeKmz({ xml: "<kml/>" }, { read });
    await expect(result).rejects.toThrow(KmzError);
    await expect(result).rejects.toThrow(/cannot write/);
  });

  it("writes what readKmz gave, as it is", () => {
    expectTypeOf<KmzArchive>().toExtend<Parameters<typeof writeKmz>[0]>();
    expectTypeOf(writeKmz).returns.toEqualTypeOf<Promise<Uint8Array>>();
    expectTypeOf(writeKmz).parameter(1).toEqualTypeOf<WritableZipAdapter>();
  });
});

describe("buildKmz", () => {
  it("builds the document as doc.kml with an XML declaration, and adds the files", async () => {
    const zip = fakeZip();
    const document = parseKml(KML_22_GX, adapter);
    const kmz = await buildKmz({ document, files: [entry("files/icon.png", "PNG")] }, adapter, {
      zip,
    });
    expect(kmz).toBe(WRITTEN);
    expect(zip.written[0]?.map((file) => file.path)).toEqual(["doc.kml", "files/icon.png"]);
    expect(text(zip.written[0]?.[0])).toBe(DECLARATION + buildKml(document, adapter));
    expect(text(zip.written[0]?.[1])).toBe("PNG");
  });

  it("writes a KML 2.3 document so that it is read as 2.3 again", async () => {
    const zip = fakeZip();
    await buildKmz({ document: parseKml(KML_23, adapter) }, adapter, { zip });
    expect(parseKml(text(zip.written[0]?.[0]), adapter).version).toBe("2.3");
  });

  it("builds what parseKml gave for a KMZ, as it is: same path, same files", async () => {
    const source = fakeZip([
      ["a/readme.txt", "hello"],
      ["a/main.kml", KML_22_GX],
      ["a/files/icon.png", "PNG"],
    ]);
    const parsed = await parseKml(new Uint8Array([1]), adapter, { zip: source });
    const zip = fakeZip();
    await buildKmz(parsed, adapter, { zip });
    expect(zip.written[0]?.map((file) => file.path)).toEqual([
      "a/main.kml",
      "a/readme.txt",
      "a/files/icon.png",
    ]);
    expect(parseKml(text(zip.written[0]?.[0]), adapter)).toEqual(parsed.document);
    expect(text(zip.written[0]?.[2])).toBe("PNG");
    expectTypeOf<ParsedKmz>().toExtend<Parameters<typeof buildKmz>[0]>();
  });

  it("rejects, and does not throw, with an adapter that cannot write archives", async () => {
    const { read }: ZipAdapter = fakeZip();
    const document = parseKml(KML_23, adapter);
    // @ts-expect-error The types require an adapter that has `write`; JavaScript callers can pass one without.
    const result: Promise<Uint8Array> = buildKmz({ document }, adapter, { zip: { read } });
    await expect(result).rejects.toThrow(KmzError);
  });

  it("rejects, and does not throw, when the document cannot be built", async () => {
    const failing = {
      parse: adapter.parse,
      serialize: (): never => {
        throw new Error("cannot serialize");
      },
    };
    const document = parseKml(KML_23, adapter);
    const result = buildKmz({ document }, failing, { zip: fakeZip() });
    await expect(result).rejects.toThrow("cannot serialize");
  });
});
