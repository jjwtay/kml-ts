import { KmzError, parseKml, readKmz, type ZipAdapter, type ZipEntry } from "@kml-ts/parser";
import { fastXmlParserAdapter as xml } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { describeLimits } from "./describe-limits.js";
import { fixture } from "./fixtures.js";
import { SAMPLE_FILES, sampleArchive } from "./sample.js";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const paths = (entries: readonly ZipEntry[]): string[] => entries.map((entry) => entry.path);

async function sizes(entries: readonly ZipEntry[]): Promise<[string, number][]> {
  const contents = await Promise.all(entries.map((entry) => entry.bytes()));
  return entries.map((entry, index) => [entry.path, contents[index]?.length ?? -1]);
}

/**
 * Declares the tests every zip adapter must pass, as a Vitest suite.
 *
 * @param name - What the suite is called, usually the name of the adapter.
 * @param adapter - The adapter to test.
 */
export function describeZipAdapter(name: string, adapter: ZipAdapter): void {
  describe(`${name} reading an archive`, () => {
    it("lists every file in archive order, without the folders", async () => {
      const entries = await adapter.read(sampleArchive());
      expect(paths(entries)).toEqual(SAMPLE_FILES.map(([path]) => path));
    });

    it("reads each file exactly: stored, compressed and empty", async () => {
      const entries = await adapter.read(sampleArchive());
      for (const [index, [path, content]] of SAMPLE_FILES.entries()) {
        const bytes = await entries[index]?.bytes();
        expect(bytes, path).toBeInstanceOf(Uint8Array);
        expect([...(bytes ?? [])], path).toEqual([...content]);
      }
    });

    it("reads files in any order, and one file more than once", async () => {
      const entries = await adapter.read(sampleArchive());
      const last = entries.at(-1);
      const first = entries[0];
      expect((await last?.bytes())?.length).toBe(SAMPLE_FILES.at(-1)?.[1].length);
      expect((await first?.bytes())?.length).toBe(SAMPLE_FILES[0]?.[1].length);
      expect(await last?.bytes()).toEqual(await last?.bytes());
    });

    it("reads an archive that sits in the middle of a larger buffer", async () => {
      const archive = sampleArchive();
      const larger = new Uint8Array(archive.length + 64).fill(0x41);
      larger.set(archive, 24);
      const entries = await adapter.read(larger.subarray(24, 24 + archive.length));
      expect(paths(entries)).toEqual(SAMPLE_FILES.map(([path]) => path));
      expect([...((await entries[1]?.bytes()) ?? [])]).toEqual([...(SAMPLE_FILES[1]?.[1] ?? [])]);
    });

    it("rejects data that is not a zip archive", async () => {
      const text = new TextEncoder().encode("<kml/> is not an archive, however long it may be");
      await expect(adapter.read(text)).rejects.toThrow();
      await expect(adapter.read(new Uint8Array(0))).rejects.toThrow();
    });
  });

  describeLimits(name, adapter);

  describe(`${name} reading KMZ files made by other tools`, () => {
    it("lists a KMZ with images", async () => {
      const entries = await adapter.read(fixture("libkml/screenoverlay-continents.kmz"));
      expect(await sizes(entries)).toEqual([
        ["doc.kml", 5303],
        ["pngs/africa.png", 1863],
        ["pngs/europe.png", 1849],
        ["pngs/north-america.png", 2167],
        ["pngs/south-america.png", 2250],
      ]);
    });

    it("lists a KMZ with folder entries, in archive order", async () => {
      expect(paths(await adapter.read(fixture("libkml/nokml.kmz")))).toEqual([
        "hi.txt",
        "foo/bar/bar.txt",
        "foo/foo.txt",
      ]);
      expect(paths(await adapter.read(fixture("libkml/multikml-doc.kmz")))).toEqual([
        "z/c.kml",
        "b.kml",
        "a/a.kml",
        "doc/doc.kml",
      ]);
    });
  });

  describe(`parseKml through ${name}`, () => {
    it("parses the main KML file and gives the files beside it", async () => {
      const kmz = await parseKml(fixture("kmz/placemark-icon.kmz"), xml, { zip: adapter });
      expect(kmz.path).toBe("doc.kml");
      expect(kmz.document.version).toBe("2.2");
      expect(kmz.document.kml.AbstractFeatureGroup).toMatchObject({
        kind: "Document",
        name: "Café",
        AbstractFeatureGroup: [{ kind: "Placemark", name: "Here" }],
      });
      expect(paths(kmz.files)).toEqual(["files/icon.png"]);
      expect(kmz.file("./files/icon.png")).toBe(kmz.files[0]);
      const png = await kmz.file("files/icon.png")?.bytes();
      expect(png?.length).toBe(73);
      expect([...(png ?? [])].slice(0, 8)).toEqual(PNG_SIGNATURE);
    });

    it("takes the first .kml file as the main one", async () => {
      const kmz = await parseKml(sampleArchive(), xml, { zip: adapter });
      expect(kmz.path).toBe("doc.kml");
      expect(paths(kmz.files)).toContain("other.kml");
    });

    it("reads the main KML file of a KMZ made by another tool", async () => {
      const archive = await readKmz(fixture("libkml/screenoverlay-continents.kmz"), adapter);
      expect(archive.path).toBe("doc.kml");
      expect(archive.xml).toHaveLength(5303);
      expect(archive.xml).toContain("<name>Continent screen labels</name>");
      expect((await readKmz(fixture("libkml/doc.kmz"), adapter)).path).toBe("a.kml");
    });

    it("rejects a KMZ with a main KML file above maxKmlBytes", async () => {
      const archive = fixture("kmz/placemark-icon.kmz");
      const options = { zip: adapter, maxKmlBytes: 100 };
      await expect(parseKml(archive, xml, options)).rejects.toThrow(KmzError);
      await expect(parseKml(archive, xml, options)).rejects.toThrow(/maxKmlBytes/);
    });

    it("rejects a KMZ without a KML file", async () => {
      await expect(parseKml(fixture("libkml/nokml.kmz"), xml, { zip: adapter })).rejects.toThrow(
        KmzError,
      );
    });
  });
}
