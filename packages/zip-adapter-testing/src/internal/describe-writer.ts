import { buildKmz, parseKml, type WritableZipAdapter, type ZipFile } from "@kml-ts/parser";
import { fastXmlParserAdapter as xml } from "@xmlez/adapter-fast-xml-parser";
import { strToU8 } from "fflate";
import { describe, expect, it } from "vitest";

import { fixture } from "./fixtures.js";
import { OTHER_READERS, type ArchiveReader, type Listing } from "./other-readers.js";

/** Files that are hard on a writer: order, names, sizes. */
const FILES: readonly ZipFile[] = [
  { path: "doc.kml", bytes: strToU8('<kml xmlns="http://www.opengis.net/kml/2.2"/>') },
  { path: "z.txt", bytes: strToU8("last letter, second file") },
  { path: "files/données.txt", bytes: strToU8("été") },
  { path: "files/deep/er/icon.png", bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255]) },
  { path: "empty.txt", bytes: new Uint8Array(0) },
  { path: "__proto__", bytes: strToU8("a name objects have") },
  { path: "repeated.txt", bytes: strToU8("abcdefgh".repeat(5000)) },
];

/**
 * A file whose name is a whole number. A library that keeps files as the
 * keys of an object, as JSZip does, puts it before the others.
 */
const NUMBERED: ZipFile = { path: "2024", bytes: strToU8("a name that is a number") };

/** `[path, content]` of each of `files`, in order. */
function contents(files: readonly ZipFile[]): Listing {
  return files.map((file) => [file.path, [...file.bytes]]);
}

/** `listing` in an order that does not depend on the library that read it. */
function sorted(listing: Listing): Listing {
  return listing.toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Reads an archive with fflate, which gives the entries in archive order. */
function readInOrder(archive: Uint8Array): Promise<Listing> {
  const reader = OTHER_READERS[0]?.[1];
  if (reader === undefined) {
    throw new Error("no reader");
  }
  return reader(archive);
}

/**
 * Declares the tests every zip adapter that writes archives must pass, as a
 * Vitest suite. Call it beside {@link describeZipAdapter}.
 *
 * @param name - What the suite is called, usually the name of the adapter.
 * @param adapter - The adapter to test.
 */
export function describeZipWriter(name: string, adapter: WritableZipAdapter): void {
  describe(`${name} writing an archive`, () => {
    it("writes an archive it reads back: the same files, in the same order", async () => {
      const archive = await adapter.write(FILES);
      expect(archive).toBeInstanceOf(Uint8Array);
      const entries = await adapter.read(archive);
      const read = await Promise.all(
        entries.map(async (entry) => ({ path: entry.path, bytes: await entry.bytes() })),
      );
      expect(contents(read)).toEqual(contents(FILES));
    });

    it.each(OTHER_READERS)(
      "writes an archive that %s reads: the same files, and no folder entries",
      async (_, read: ArchiveReader) => {
        // A library that keeps files by name gives them in an order of its own.
        expect(sorted(await read(await adapter.write(FILES)))).toEqual(sorted(contents(FILES)));
        expect(sorted(await read(await adapter.write([...FILES, NUMBERED])))).toEqual(
          sorted(contents([...FILES, NUMBERED])),
        );
      },
    );

    it("keeps the order of the files, but for one whose name is a number", async () => {
      const read = await readInOrder(await adapter.write([...FILES, NUMBERED]));
      expect(read.filter(([path]) => path !== NUMBERED.path)).toEqual(contents(FILES));
    });

    it("writes a zip archive, compressed", async () => {
      const archive = await adapter.write(FILES);
      expect([...archive.subarray(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
      expect(archive.length).toBeLessThan(10_000);
    });

    it("writes an archive of no files", async () => {
      const archive = await adapter.write([]);
      expect(await adapter.read(archive)).toEqual([]);
      const listings = await Promise.all(OTHER_READERS.map(([, read]) => read(archive)));
      expect(listings).toEqual(OTHER_READERS.map(() => []));
    });

    it("does not change the bytes it is given", async () => {
      const bytes = strToU8("abcdefgh".repeat(100));
      await adapter.write([{ path: "a.txt", bytes }]);
      expect([...bytes]).toEqual([...strToU8("abcdefgh".repeat(100))]);
    });
  });

  describe(`buildKmz through ${name}`, () => {
    it.each(OTHER_READERS)("writes a KMZ that %s reads", async (_, read: ArchiveReader) => {
      const kmz = await parseKml(fixture("kmz/placemark-icon.kmz"), xml, { zip: adapter });
      const listing = await read(await buildKmz(kmz, xml, { zip: adapter }));
      expect(listing.map(([path]) => path)).toEqual(["doc.kml", "files/icon.png"]);
      expect(listing[1]?.[1]).toHaveLength(73);
    });

    it("writes a KMZ that parseKml reads back to the same document and files", async () => {
      const options = { zip: adapter };
      const first = await parseKml(fixture("kmz/placemark-icon.kmz"), xml, options);
      const built = await buildKmz(first, xml, options);
      const second = await parseKml(built, xml, options);
      expect(second.document).toEqual(first.document);
      expect(second.path).toBe("doc.kml");
      expect(second.files.map((file) => file.path)).toEqual(["files/icon.png"]);
      expect(await second.file("files/icon.png")?.bytes()).toEqual(
        await first.file("files/icon.png")?.bytes(),
      );
    });

    it("puts the document first, as doc.kml, with the files it is given", async () => {
      const { document } = await parseKml(fixture("kmz/placemark-icon.kmz"), xml, { zip: adapter });
      const icon = { path: "files/pin.png", bytes: () => Promise.resolve(new Uint8Array([1, 2])) };
      const built = await buildKmz({ document, files: [icon] }, xml, { zip: adapter });
      const read = await readInOrder(built);
      expect(read.map(([path]) => path)).toEqual(["doc.kml", "files/pin.png"]);
      expect(read[1]?.[1]).toEqual([1, 2]);
      expect(new TextDecoder().decode(new Uint8Array(read[0]?.[1] ?? []))).toMatch(
        /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<kml:kml /,
      );
    });
  });
}
