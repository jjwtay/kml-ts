import type { KmzArchive, ReadKmzOptions, ZipAdapter, ZipEntry } from "../../kmz-types.js";
import { decodeXml } from "./decode-xml.js";
import { KmzError } from "./error.js";
import { fileLookup } from "./file-lookup.js";
import { limitOf, readWithin } from "./limits.js";

const KML_FILE = /\.kml$/i;

/** An archive with its main KML file uncompressed. */
interface OpenKmz {
  readonly main: ZipEntry;
  /** The content of `main`. */
  readonly bytes: Uint8Array;
  /** The other files. */
  readonly files: readonly ZipEntry[];
}

/** Opens an archive and uncompresses its main KML file: see {@link readKmz}. */
export async function openKmz(
  kmz: Uint8Array | ArrayBuffer,
  zip: ZipAdapter,
  options?: ReadKmzOptions,
): Promise<OpenKmz> {
  const limit = limitOf("maxKmlBytes", options);
  const entries = await zip.read(kmz instanceof ArrayBuffer ? new Uint8Array(kmz) : kmz);
  const main = entries.find((entry) => KML_FILE.test(entry.path));
  if (main === undefined) {
    throw new KmzError("the KMZ archive has no .kml file");
  }
  return {
    main,
    bytes: await readWithin(main, limit),
    files: entries.filter((entry) => entry !== main),
  };
}

/**
 * Opens a KMZ archive: finds its main KML file and reads it as text, without
 * parsing it. {@link parseKml} does this and parses the text; use `readKmz`
 * to parse it yourself, such as with `parseKml` of `@kml-ts/parser/kml23`.
 *
 * A KMZ is a zip archive. Its main KML file is the first file of the
 * archive's table of contents whose name ends in `.kml`, in any folder; by
 * convention it is `doc.kml` at the top and the only one. Only that file is
 * uncompressed; the others are read when asked for.
 *
 * @param kmz - The bytes of the archive.
 * @param zip - Opens the archive, such as `fflateAdapter` from `@kml-ts/zip-adapter-fflate`.
 * @param options - Can change how large the main KML file can be; see {@link ReadKmzOptions}.
 * @returns The main KML file and the other files; see {@link KmzArchive}.
 * @throws {@link KmzError} when the archive has no `.kml` file or a main
 * one above `maxKmlBytes`, a `RangeError` when `maxKmlBytes` is negative or
 * `NaN`, and what the zip adapter throws when `kmz` is not a zip archive. All
 * reject the promise.
 *
 * @example
 * ```ts
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 * import { readKmz } from "@kml-ts/parser";
 * import { parseKml } from "@kml-ts/parser/kml23";
 *
 * const archive = await readKmz(bytes, fflateAdapter);
 * const kml = parseKml(archive.xml, fastXmlParserAdapter);
 * const icon = archive.file("files/icon.png");
 * ```
 */
export async function readKmz(
  kmz: Uint8Array | ArrayBuffer,
  zip: ZipAdapter,
  options?: ReadKmzOptions,
): Promise<KmzArchive> {
  const { main, files, bytes } = await openKmz(kmz, zip, options);
  return {
    path: main.path,
    xml: decodeXml(bytes),
    files,
    file: fileLookup(main.path, files),
  };
}
