import type { WritableZipAdapter, ZipEntry } from "@kml-ts/parser";
import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";

import { chunksOf } from "./chunks.js";

/** Collects a file, and stops when it has more than `maxBytes` bytes. */
class LimitedWriter extends Uint8ArrayWriter {
  readonly #error: RangeError;
  #left: number;

  constructor(path: string, maxBytes: number) {
    super();
    this.#error = new RangeError(`${path} has more than ${maxBytes} bytes`);
    this.#left = maxBytes;
  }

  /** `size` is what the archive states. Memory for all of it is taken here. */
  override init(size = 0): Promise<void> | void {
    if (size > this.#left) {
      throw this.#error;
    }
    return super.init?.(size);
  }

  override writeUint8Array(array: Uint8Array): Promise<void> | void {
    this.#left -= array.length;
    if (this.#left < 0) {
      throw this.#error;
    }
    return super.writeUint8Array(array);
  }
}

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
        : [
            {
              path: entry.filename,
              bytes: ({ maxBytes = Infinity } = {}) =>
                entry.getData(new LimitedWriter(entry.filename, maxBytes)),
              stream: ({ maxBytes = Infinity } = {}) => chunksOf(entry, maxBytes),
            },
          ],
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
