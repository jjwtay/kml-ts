import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  filesToDataUrls,
  KmzError,
  parseKml,
  readKmz,
  toStoredKmz,
  type KmzFilesOptions,
  type ParseKmlOptions,
  type ReadBytesOptions,
  type ReadKmzOptions,
  type ZipAdapter,
  type ZipEntry,
} from "../src/index.js";

const KMZ = new Uint8Array([80, 75, 3, 4]);
const KML = '<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark/></kml>';
const NOT_LIMITS = [-1, Number.NaN, -Infinity];

/** An entry of `size` bytes that keeps the limits it was read with. */
function entryOf(path: string, content: Uint8Array): ZipEntry & { limits: unknown[] } {
  const limits: unknown[] = [];
  return {
    path,
    limits,
    bytes: (options) => {
      limits.push(options?.maxBytes);
      return Promise.resolve(content);
    },
  };
}

const kml = (): ReturnType<typeof entryOf> => entryOf("doc.kml", new TextEncoder().encode(KML));
const file = (path: string, size: number): ReturnType<typeof entryOf> =>
  entryOf(path, new Uint8Array(size));
const zipOf = (...entries: ZipEntry[]): ZipAdapter => ({ read: () => Promise.resolve(entries) });

/** A zip adapter whose `doc.kml` cannot be read. */
const failing = (error: Error): ZipAdapter =>
  zipOf({ path: "doc.kml", bytes: () => Promise.reject(error) });

/** What a promise is rejected with. */
async function errorOf(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => undefined,
    (error: unknown) => error,
  );
}

describe("maxKmlBytes", () => {
  it("reads a main KML file of exactly the limit", async () => {
    const zip = zipOf(kml());
    expect((await readKmz(KMZ, zip, { maxKmlBytes: KML.length })).xml).toBe(KML);
    const kmz = await parseKml(KMZ, adapter, { zip, maxKmlBytes: KML.length });
    expect(kmz.path).toBe("doc.kml");
  });

  it("rejects a larger one, also from an adapter that ignores the limit", async () => {
    const zip = zipOf(kml());
    const maxKmlBytes = KML.length - 1;
    for (const result of [
      readKmz(KMZ, zip, { maxKmlBytes }),
      parseKml(KMZ, adapter, { zip, maxKmlBytes }),
    ]) {
      const error = await errorOf(result);
      expect(error).toBeInstanceOf(KmzError);
      expect(String(error)).toContain("doc.kml");
      expect(String(error)).toContain(`maxKmlBytes (${maxKmlBytes})`);
    }
  });

  it("is 50 MB by default, and Infinity turns it off", async () => {
    const main = kml();
    await readKmz(KMZ, zipOf(main));
    await parseKml(KMZ, adapter, { zip: zipOf(main) });
    await readKmz(KMZ, zipOf(main), { maxKmlBytes: Infinity });
    expect(main.limits).toEqual([50_000_000, 50_000_000, Infinity]);
  });

  it("explains the RangeError of an adapter that stopped, and passes on other errors", async () => {
    const stopped = new RangeError("too large");
    const broken = new Error("broken");
    const error = await errorOf(readKmz(KMZ, failing(stopped)));
    expect(error).toBeInstanceOf(KmzError);
    expect(error).toMatchObject({ cause: stopped });
    expect(await errorOf(readKmz(KMZ, failing(broken)))).toBe(broken);
    expect(await errorOf(readKmz(KMZ, failing(stopped), { maxKmlBytes: Infinity }))).toBe(stopped);
  });

  it.each(NOT_LIMITS)("rejects %s with a RangeError, before it reads anything", async (value) => {
    const main = kml();
    const zip = zipOf(main);
    expect(await errorOf(readKmz(KMZ, zip, { maxKmlBytes: value }))).toBeInstanceOf(RangeError);
    expect(await errorOf(parseKml(KMZ, adapter, { zip, maxKmlBytes: value }))).toBeInstanceOf(
      RangeError,
    );
    expect(main.limits).toEqual([]);
  });

  it("does not limit KML text", () => {
    expect(parseKml(KML, adapter, { maxKmlBytes: 1 }).version).toBe("2.2");
  });
});

describe("maxFilesBytes", () => {
  it("counts all of the files together, and not the main KML file", async () => {
    const files = [file("a.png", 60), file("b.png", 40)];
    const options = { zip: zipOf(kml(), ...files), dataUrls: true, maxFilesBytes: 100 } as const;
    expect(Object.keys((await parseKml(KMZ, adapter, options)).files)).toEqual(["a.png", "b.png"]);
    const error = await errorOf(parseKml(KMZ, adapter, { ...options, maxFilesBytes: 99 }));
    expect(error).toBeInstanceOf(KmzError);
    expect(String(error)).toContain("b.png");
    expect(String(error)).toContain("maxFilesBytes (99)");
  });

  it("lets an adapter read only what is left, and reads nothing after that", async () => {
    const files = [file("a.png", 60), file("b.png", 40), file("c.png", 1)];
    await errorOf(filesToDataUrls(files, { maxFilesBytes: 99 }));
    expect(files.map(({ limits }) => limits)).toEqual([[99], [39], []]);
  });

  it("is 200 MB by default, and Infinity turns it off", async () => {
    const image = file("a.png", 5);
    const kmz = await parseKml(KMZ, adapter, { zip: zipOf(kml(), image) });
    await filesToDataUrls(kmz.files);
    await toStoredKmz(kmz);
    await parseKml(KMZ, adapter, { zip: zipOf(kml(), image), dataUrls: true });
    await toStoredKmz(kmz, { maxFilesBytes: Infinity });
    expect(image.limits).toEqual([200_000_000, 200_000_000, 200_000_000, Infinity]);
  });

  it("applies to toStoredKmz", async () => {
    const kmz = await parseKml(KMZ, adapter, { zip: zipOf(kml(), file("a.png", 5)) });
    await expect(toStoredKmz(kmz, { maxFilesBytes: 4 })).rejects.toThrow(KmzError);
    expect(Object.keys((await toStoredKmz(kmz, { maxFilesBytes: 5 })).files)).toEqual(["a.png"]);
  });

  it("does not limit a file that is read on its own", async () => {
    const image = file("a.png", 5);
    const options = { zip: zipOf(kml(), image), maxFilesBytes: 1 };
    const kmz = await parseKml(KMZ, adapter, options);
    expect((await kmz.file("a.png")?.bytes())?.length).toBe(5);
    expect(image.limits).toEqual([undefined]);
  });

  it.each(NOT_LIMITS)("rejects %s with a RangeError, before it reads anything", async (value) => {
    const main = kml();
    const options = { zip: zipOf(main), dataUrls: true, maxFilesBytes: value } as const;
    expect(await errorOf(parseKml(KMZ, adapter, options))).toBeInstanceOf(RangeError);
    expect(await errorOf(filesToDataUrls([], { maxFilesBytes: value }))).toBeInstanceOf(RangeError);
    expect(main.limits).toEqual([]);
  });
});

it("has the limits in the types of the options", () => {
  expectTypeOf<ParseKmlOptions>().toExtend<ReadKmzOptions & KmzFilesOptions>();
  expectTypeOf<ReadKmzOptions["maxKmlBytes"]>().toEqualTypeOf<number | undefined>();
  expectTypeOf<KmzFilesOptions["maxFilesBytes"]>().toEqualTypeOf<number | undefined>();
  expectTypeOf<ZipEntry["bytes"]>().toEqualTypeOf<
    (options?: ReadBytesOptions) => Promise<Uint8Array>
  >();
});
