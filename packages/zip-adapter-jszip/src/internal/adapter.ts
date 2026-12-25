import type { WritableZipAdapter } from "@kml-ts/parser";
import JSZip from "jszip";

import { chunksOf, readWithin } from "./read-within.js";

/**
 * A {@link WritableZipAdapter} backed by [JSZip](https://stuk.github.io/jszip/),
 * for reading and writing KMZ archives with `@kml-ts/parser`.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { buildKmz, parseKml } from "@kml-ts/parser";
 * import { jszipAdapter } from "@kml-ts/zip-adapter-jszip";
 *
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: jszipAdapter });
 * const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: jszipAdapter });
 * ```
 */
export const jszipAdapter: WritableZipAdapter = {
  async read(data) {
    const archive = await JSZip.loadAsync(data);
    return Object.values(archive.files)
      .filter((file) => !file.dir)
      .map((file) => ({
        path: file.name,
        bytes: ({ maxBytes = Infinity } = {}) =>
          maxBytes === Infinity ? file.async("uint8array") : readWithin(file, maxBytes),
        stream: ({ maxBytes = Infinity } = {}) => chunksOf(file, maxBytes),
      }));
  },
  write(files) {
    const archive = new JSZip();
    for (const file of files) {
      archive.file(file.path, file.bytes, { createFolders: false });
    }
    return archive.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  },
};
