import type { ZipAdapter } from "@kml-ts/parser";
import { unzipRaw } from "unzipit";

import { chunksOf } from "./chunks.js";

/**
 * A {@link ZipAdapter} backed by [unzipit](https://github.com/greggman/unzipit),
 * for reading KMZ archives with `@kml-ts/parser`. unzipit does not write
 * archives, so this adapter has no `write`: use another one for `buildKmz`.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { parseKml } from "@kml-ts/parser";
 * import { unzipitAdapter } from "@kml-ts/zip-adapter-unzipit";
 *
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: unzipitAdapter });
 * ```
 */
export const unzipitAdapter: ZipAdapter = {
  async read(data) {
    const archive = await unzipRaw(data);
    return archive.entries
      .filter((entry) => !entry.isDirectory)
      .map((entry) => ({
        path: entry.name,
        bytes: async ({ maxBytes = Infinity } = {}) => {
          // unzipit does not unpack more than the archive states.
          if (entry.size > maxBytes) {
            throw new RangeError(`${entry.name} has more than ${maxBytes} bytes`);
          }
          return new Uint8Array(await entry.arrayBuffer());
        },
        stream: ({ maxBytes = Infinity } = {}) => chunksOf(entry, maxBytes),
      }));
  },
};
