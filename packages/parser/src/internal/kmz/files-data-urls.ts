import type { KmzFilesOptions, ZipEntry } from "../../kmz-types.js";
import { fromDataUrl, toDataUrl } from "./data-url.js";
import { KmzError } from "./error.js";
import { limitOf, readWithin } from "./limits.js";
import { mediaTypeOf } from "./media-type.js";

/**
 * Converts the files of a KMZ to `data:` URLs: an object with the path of
 * each file as a key and its content as a URL, all of it strings. Unlike the
 * files themselves it can be put through `JSON.stringify`, to keep a parsed
 * KMZ in local storage, and a URL of it can be given to an `<img>` as it is.
 * {@link filesFromDataUrls} converts back.
 *
 * Every file is read. Each URL is in base64, about a third larger than the
 * file, with the media type of the file's extension: `image/png` for
 * `icon.png`, and `application/octet-stream` for one that is not known.
 *
 * @param files - The files, such as `files` of a {@link ParsedKmz}.
 * @param options - Can change how large the files can be; see {@link KmzFilesOptions}.
 * @returns The URL of each file by its path.
 * @throws {@link KmzError} when the files have more than `maxFilesBytes` bytes
 * together, and a `RangeError` when that is negative or `NaN`. Both reject the
 * promise, as does what reading a file throws.
 *
 * @example
 * ```ts
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * const urls = await filesToDataUrls(kmz.files);
 * urls["files/icon.png"]; // "data:image/png;base64,iVBORw0KGgo..."
 * ```
 */
export async function filesToDataUrls(
  files: readonly ZipEntry[],
  options?: KmzFilesOptions,
): Promise<Record<string, string>> {
  const limit = limitOf("maxFilesBytes", options);
  const urls: [string, string][] = [];
  let used = 0;
  // One after the other: what a file can have depends on those before it.
  for (const file of files) {
    const bytes = await readWithin(file, limit, used);
    used += bytes.length;
    urls.push([file.path, toDataUrl(bytes, mediaTypeOf(file.path))]);
  }
  // Object.fromEntries defines each key, so a file can be named __proto__.
  return Object.fromEntries(urls);
}

/**
 * Converts `data:` URLs back to the files of a KMZ: the reverse of
 * {@link filesToDataUrls}. The files can be given to {@link buildKmz}.
 *
 * @param urls - The `data:` URL of each file by its path. A URL that is not
 * in base64 is read too.
 * @returns The files, in the order of the keys of `urls`. An object lists
 * keys that are whole numbers first; the order of the others is kept.
 * @throws {@link KmzError} when a value is not a `data:` URL that can be decoded.
 *
 * @example
 * ```ts
 * const files = filesFromDataUrls({ "files/icon.png": "data:image/png;base64,iVBORw0KGgo..." });
 * const png = await files[0]?.bytes(); // Uint8Array
 * ```
 */
export function filesFromDataUrls(urls: Readonly<Record<string, string>>): ZipEntry[] {
  return Object.entries(urls).map(([path, url]) => {
    const bytes = fromDataUrl(url);
    if (bytes === undefined) {
      throw new KmzError(`the value of ${path} is not a data: URL that can be decoded`);
    }
    return { path, bytes: () => Promise.resolve(bytes) };
  });
}
