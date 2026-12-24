import type { KmzFilesOptions, ParsedKmz, StoredKmz } from "../../kmz-types.js";
import { fileLookup } from "./file-lookup.js";
import { filesFromDataUrls, filesToDataUrls } from "./files-data-urls.js";

/**
 * Converts a parsed KMZ to plain data: the document, the path, and the files
 * as `data:` URLs. The result has no functions and no bytes in it, so
 * `JSON.stringify` keeps all of it; {@link fromStoredKmz} converts back.
 * It is what {@link parseKml} gives at once with the option `dataUrls`.
 *
 * @param kmz - A parsed KMZ, as {@link parseKml} gives it.
 * @param options - Can change how large the files can be; see {@link KmzFilesOptions}.
 * @returns The same KMZ as plain data; see {@link StoredKmz}.
 * @throws {@link KmzError} when the files have more than `maxFilesBytes` bytes
 * together, and a `RangeError` when that is negative or `NaN`. Both reject the
 * promise, as does what reading a file throws.
 *
 * @example
 * ```ts
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * localStorage.setItem("trip", JSON.stringify(await toStoredKmz(kmz)));
 * ```
 */
export async function toStoredKmz(kmz: ParsedKmz, options?: KmzFilesOptions): Promise<StoredKmz> {
  const files = await filesToDataUrls(kmz.files, options);
  return { document: kmz.document, path: kmz.path, files };
}

/**
 * Converts a KMZ kept as plain data back to a parsed KMZ, with its files as
 * entries and the lookup `file(href)`. The reverse of {@link toStoredKmz}.
 * The result can be given to {@link buildKmz}.
 *
 * @param stored - The KMZ as plain data, such as from `JSON.parse`. It is
 * not checked beyond its `data:` URLs.
 * @returns The parsed KMZ; see {@link ParsedKmz}.
 * @throws {@link KmzError} when a file is not a `data:` URL that can be decoded.
 *
 * @example
 * ```ts
 * const kmz = fromStoredKmz(JSON.parse(localStorage.getItem("trip") ?? ""));
 * const icon = await kmz.file("files/icon.png")?.bytes();
 * ```
 */
export function fromStoredKmz(stored: StoredKmz): ParsedKmz {
  const files = filesFromDataUrls(stored.files);
  return {
    document: stored.document,
    path: stored.path,
    files,
    file: fileLookup(stored.path, files),
  };
}
