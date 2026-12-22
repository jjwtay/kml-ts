import type { XmlAdapter } from "@xmlez/adapter";

import type { BuildKmzOptions, KmzToBuild } from "../../kmz-types.js";
import { buildKml } from "../build.js";
import { writeKmz } from "./write.js";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>\n';

/**
 * Builds a KMZ archive: the document as its main KML file, and the files
 * that go with it. It is the reverse of {@link parseKml} for a KMZ, and
 * takes what that gave as it is.
 *
 * The document is built as {@link buildKml} builds it, with an XML
 * declaration, and written as `doc.kml` unless a path is given. It is the
 * first file of the archive; the other files follow in their order, each at
 * its `path`. Nothing in the document is changed: a link in it has to be the
 * path of its file, relative to the folder of the main KML file.
 *
 * @param kmz - The document, and optionally its path and the other files;
 * see {@link KmzToBuild}.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - Has the zip adapter that makes the archive, which has to
 * be one that can write (see {@link WritableZipAdapter}), and the options of
 * {@link buildKml}.
 * @returns The bytes of the archive.
 * @throws {@link KmzError} when the adapter cannot write archives, the path
 * of the KML does not end in `.kml`, or two files have one path. It rejects
 * the promise, as do the errors of {@link buildKml} and what reading a file
 * or the zip adapter throws.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 * import { buildKmz, parseKml } from "@kml-ts/parser";
 *
 * const options = { zip: fflateAdapter };
 *
 * // A document of your own, with an icon it links to as files/icon.png.
 * const bytes = await buildKmz(
 *   { document, files: [{ path: "files/icon.png", bytes: async () => png }] },
 *   fastXmlParserAdapter,
 *   options,
 * );
 *
 * // A KMZ read, changed and written again, with all its files.
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, options);
 * const again = await buildKmz(kmz, fastXmlParserAdapter, options);
 * ```
 */
export async function buildKmz(
  kmz: KmzToBuild,
  adapter: XmlAdapter,
  options: BuildKmzOptions,
): Promise<Uint8Array> {
  const xml = DECLARATION + buildKml(kmz.document, adapter, options);
  return writeKmz(
    kmz.path === undefined
      ? { xml, files: kmz.files ?? [] }
      : { xml, path: kmz.path, files: kmz.files ?? [] },
    options.zip,
  );
}
