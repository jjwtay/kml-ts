import {
  buildKml,
  buildKmz,
  filesFromDataUrls,
  filesToDataUrls,
  parseKml,
  readKmz,
  type ParsedKmz,
  type WritableZipAdapter,
} from "@kml-ts/parser";
import { fastXmlParserAdapter as xml } from "@xmlez/adapter-fast-xml-parser";
import JSZip from "jszip";
import { beforeAll, describe, expect, it } from "vitest";

import { elementCounts, localLinks } from "./kml-text.js";
import { REAL_KMZ_FILES } from "./real-files.js";

/** Long enough to download a fixture. */
const TIMEOUT_MS = 90_000;

/** The files of an archive by path, folders left out, as JSZip reads them. */
async function filesByJszip(archive: Uint8Array): Promise<Map<string, Uint8Array>> {
  const files = Object.values((await JSZip.loadAsync(archive)).files).filter((file) => !file.dir);
  return new Map(
    await Promise.all(
      files.map(async (file) => [file.name, await file.async("uint8array")] as const),
    ),
  );
}

/** Whether two files are the same. Faster than `toEqual` for files of megabytes. */
function sameBytes(one: Uint8Array | undefined, other: Uint8Array | undefined): boolean {
  return one !== undefined && other !== undefined && Buffer.compare(one, other) === 0;
}

/** The paths among `paths` at which `one` and `other` do not have the same file. */
async function differences(
  paths: Iterable<string>,
  one: (path: string) => Promise<Uint8Array | undefined> | undefined,
  other: (path: string) => Promise<Uint8Array | undefined> | undefined,
): Promise<string[]> {
  const compared = await Promise.all(
    [...paths].map(async (path) => ({ path, same: sameBytes(await one(path), await other(path)) })),
  );
  return compared.filter(({ same }) => !same).map(({ path }) => path);
}

/**
 * Declares tests that read real KMZ files, as a Vitest suite: that every asset
 * is found by the links of the KML, and that the KML survives two round trips.
 * Some of the files are downloaded, once. They test the parser more than the
 * adapter, so the tests of one adapter are enough to call this.
 *
 * @param name - What the suite is called, usually the name of the adapter.
 * @param adapter - The adapter to read and write the files with.
 */
export function describeRealKmzFiles(name: string, adapter: WritableZipAdapter): void {
  const options = { zip: adapter };

  describe.each(REAL_KMZ_FILES)(`$name through ${name}`, (file) => {
    let archive: Uint8Array;
    let kmz: ParsedKmz;
    let source: string;

    beforeAll(async () => {
      archive = await file.bytes();
      kmz = await parseKml(archive, xml, { ...options, errors: "throw" });
      source = (await readKmz(archive, adapter)).xml;
    }, TIMEOUT_MS);

    it("unzips every file exactly as another library does", async () => {
      const expected = await filesByJszip(archive);
      expect(kmz.path).toBe(file.main);
      expect(kmz.files).toHaveLength(file.files);
      expect([kmz.path, ...kmz.files.map(({ path }) => path)].toSorted()).toEqual(
        [...expected.keys()].toSorted(),
      );
      const entries = new Map(kmz.files.map((entry) => [entry.path, entry]));
      const different = await differences(
        entries.keys(),
        (path) => entries.get(path)?.bytes(),
        (path) => Promise.resolve(expected.get(path)),
      );
      expect(different).toEqual([]);
    });

    it("finds the asset of every link in the KML", () => {
      const links = localLinks(source);
      expect(links.filter((link) => kmz.file(link) === undefined)).toEqual(file.deadLinks ?? []);
      for (const [link, path] of Object.entries(file.links)) {
        expect(kmz.file(link)?.path, link).toBe(path);
      }
    });

    it("maps every asset by its path to a data URL, and back", async () => {
      const urls = await filesToDataUrls(kmz.files);
      expect(Object.keys(urls).toSorted()).toEqual(kmz.files.map(({ path }) => path).toSorted());
      const back = new Map(filesFromDataUrls(urls).map((entry) => [entry.path, entry]));
      const different = await differences(
        Object.keys(urls),
        (path) => kmz.file(path)?.bytes(),
        (path) => back.get(path)?.bytes(),
      );
      expect(different).toEqual([]);
    });

    it("keeps every element of the KML", () => {
      const built = buildKml(kmz.document, xml);
      expect(elementCounts(built)).toEqual(elementCounts(source));
      for (const feature of file.names) {
        expect(built).toContain(`name>${feature}</`);
      }
    });

    it("gives the same document and the same KML after each of two round trips", () => {
      const firstXml = buildKml(kmz.document, xml);
      const first = parseKml(firstXml, xml);
      const secondXml = buildKml(first, xml);
      const second = parseKml(secondXml, xml);
      expect(first).toStrictEqual(kmz.document);
      expect(second).toStrictEqual(kmz.document);
      expect(secondXml).toBe(firstXml);
    });

    it("gives the same document and assets after a round trip of the whole KMZ", async () => {
      const again = await parseKml(await buildKmz(kmz, xml, options), xml, options);
      expect(again.document).toStrictEqual(kmz.document);
      const paths = kmz.files.map(({ path }) => path);
      expect(again.files.map(({ path }) => path)).toEqual(paths);
      const different = await differences(
        paths,
        (path) => kmz.file(path)?.bytes(),
        (path) => again.file(path)?.bytes(),
      );
      expect(different).toEqual([]);
    });
  });
}
