import type { WritableZipAdapter, ZipFile } from "@kml-ts/parser";
import { unzipSync, zipSync, type Zippable } from "fflate";

import { chunksOf } from "./chunks.js";

/** The path of every entry of an archive, in archive order, without uncompressing any. */
function entryPaths(data: Uint8Array): string[] {
  const paths: string[] = [];
  unzipSync(data, {
    filter: (entry) => {
      paths.push(entry.name);
      return false;
    },
  });
  return paths;
}

/**
 * The content of one file of an archive. fflate never gives more bytes than the
 * archive states, or than a stored file has, so nothing larger is unpacked.
 */
function fileOf(data: Uint8Array, path: string, maxBytes: number): Uint8Array {
  const content = unzipSync(data, {
    filter: (entry) => {
      if (entry.name === path && entry.originalSize > maxBytes) {
        throw new RangeError(`${path} has more than ${maxBytes} bytes`);
      }
      return entry.name === path;
    },
  })[path];
  if (content === undefined) {
    throw new Error(`the archive has no file ${path}`);
  }
  return content;
}

/**
 * An archive of `files`. fflate takes them as an object. This one has no
 * prototype, so that a file can have any name, `__proto__` too. Its keys
 * keep the order of the files, but for names that are whole numbers.
 */
function archiveOf(files: readonly ZipFile[]): Uint8Array {
  const entries: Zippable = Object.create(null);
  for (const file of files) {
    entries[file.path] = file.bytes;
  }
  return zipSync(entries);
}

/**
 * A {@link WritableZipAdapter} backed by [fflate](https://github.com/101arrowz/fflate),
 * for reading and writing KMZ archives with `@kml-ts/parser`. Files are
 * compressed and uncompressed on the calling thread: one at a time when
 * reading, as the bytes of each are asked for.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { buildKmz, parseKml } from "@kml-ts/parser";
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 *
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: fflateAdapter });
 * ```
 */
export const fflateAdapter: WritableZipAdapter = {
  async read(data) {
    const paths = entryPaths(data);
    return paths
      .filter((path) => !path.endsWith("/"))
      .map((path) => ({
        path,
        bytes: async ({ maxBytes = Infinity } = {}) => fileOf(data, path, maxBytes),
        async *stream({ maxBytes = Infinity } = {}) {
          // Of several files with one name, `bytes` gives the last, and fflate streams the first.
          const isOnly = paths.indexOf(path) === paths.lastIndexOf(path);
          const isStreamed = isOnly && (yield* chunksOf(data, path, maxBytes));
          if (!isStreamed) {
            yield fileOf(data, path, maxBytes);
          }
        },
      }));
  },
  async write(files) {
    return archiveOf(files);
  },
};
