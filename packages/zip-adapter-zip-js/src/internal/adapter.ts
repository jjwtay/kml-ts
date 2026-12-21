import type { WritableZipAdapter, ZipEntry } from "@kml-ts/parser";
import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";

/**
 * A {@link WritableZipAdapter} backed by [zip.js](https://gildas-lormeau.github.io/zip.js/),
 * for reading and writing KMZ archives with `@kml-ts/parser`. zip.js is used as it is
 * configured: call its `configure` to change how it uses web workers.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { buildKmz, parseKml } from "@kml-ts/parser";
 * import { zipJsAdapter } from "@kml-ts/zip-adapter-zip-js";
 *
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: zipJsAdapter });
 * const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: zipJsAdapter });
 * ```
 */
export const zipJsAdapter: WritableZipAdapter = {
  async read(data) {
    const entries = await new ZipReader(new Uint8ArrayReader(data)).getEntries();
    return entries.flatMap((entry): ZipEntry[] =>
      entry.directory
        ? []
        : [{ path: entry.filename, bytes: () => entry.getData(new Uint8ArrayWriter()) }],
    );
  },
  async write(files) {
    const writer = new ZipWriter<Uint8Array>(new Uint8ArrayWriter());
    // One after the other: the archive has the files in the order they are added.
    for (const file of files) {
      await writer.add(file.path, new Uint8ArrayReader(file.bytes));
    }
    return writer.close();
  },
};
