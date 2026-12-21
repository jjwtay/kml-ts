import type { KmzToWrite, WritableZipAdapter, ZipFile } from "../../kmz-types.js";
import { KmzError } from "./error.js";

// The build has neither the DOM nor the Node types. `TextEncoder` is in every
// browser and in Node; this is the part of it used here.
declare const TextEncoder: new () => { encode(text: string): Uint8Array };

const KML_FILE = /\.kml$/i;
const DEFAULT_PATH = "doc.kml";

/** Throws when `paths` cannot be the files of one KMZ with `main` as its KML file. */
function checkPaths(main: string, paths: readonly string[]): void {
  if (!KML_FILE.test(main)) {
    throw new KmzError(`the main KML file of a KMZ has to end in .kml: ${main}`);
  }
  const seen = new Set([main]);
  for (const path of paths) {
    if (seen.has(path)) {
      throw new KmzError(`a KMZ archive cannot have two files at ${path}`);
    }
    seen.add(path);
  }
}

/**
 * Makes a KMZ archive of KML text and the files that go with it, without
 * building the KML. {@link buildKmz} builds a document and does this; use
 * `writeKmz` with text you have, such as from `buildKml` of
 * `@kml-ts/parser/kml23`.
 *
 * The KML is the first file of the archive, so that it is read as the main
 * one, and is written in UTF-8. Give the text an XML declaration that says
 * so, or none.
 *
 * @param kmz - The KML text, and optionally its path and the other files;
 * see {@link KmzToWrite}. What {@link readKmz} gave can be passed as it is.
 * @param zip - Makes the archive, such as `fflateAdapter` from `@kml-ts/zip-adapter-fflate`.
 * @returns The bytes of the archive.
 * @throws {@link KmzError} when the adapter cannot write archives, the path
 * of the KML does not end in `.kml`, or two files have one path. It rejects
 * the promise, as does what reading a file or the zip adapter throws.
 *
 * @example
 * ```ts
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 * import { writeKmz } from "@kml-ts/parser";
 * import { buildKml } from "@kml-ts/parser/kml23";
 *
 * const bytes = await writeKmz(
 *   {
 *     xml: buildKml(kml, fastXmlParserAdapter),
 *     files: [{ path: "files/icon.png", bytes: async () => png }],
 *   },
 *   fflateAdapter,
 * );
 * ```
 */
export async function writeKmz(kmz: KmzToWrite, zip: WritableZipAdapter): Promise<Uint8Array> {
  const write: WritableZipAdapter["write"] | undefined = zip.write;
  if (write === undefined) {
    throw new KmzError(
      "this zip adapter cannot write archives: use one that has a write method, " +
        "such as fflateAdapter from @kml-ts/zip-adapter-fflate",
    );
  }
  const path = kmz.path ?? DEFAULT_PATH;
  const entries = kmz.files ?? [];
  checkPaths(
    path,
    entries.map((entry) => entry.path),
  );
  const files: ZipFile[] = await Promise.all(
    entries.map(async (entry) => ({ path: entry.path, bytes: await entry.bytes() })),
  );
  return write.call(zip, [{ path, bytes: new TextEncoder().encode(kmz.xml) }, ...files]);
}
