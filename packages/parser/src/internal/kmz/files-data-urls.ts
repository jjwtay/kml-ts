import type { ZipEntry } from "../../kmz-types.js";
import { fromDataUrl, toDataUrl } from "./data-url.js";
import { KmzError } from "./error.js";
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
 * @returns The URL of each file by its path.
 *
 * @example
 * ```ts
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * const urls = await filesToDataUrls(kmz.files);
 * urls["files/icon.png"]; // "data:image/png;base64,iVBORw0KGgo..."
 * ```
 */
export async function filesToDataUrls(files: readonly ZipEntry[]): Promise<Record<string, string>> {
  const contents = await Promise.all(files.map((file) => file.bytes()));
  // Object.fromEntries defines each key, so a file can be named __proto__.
  return Object.fromEntries(
    files.map((file, index) => [
      file.path,
      toDataUrl(contents[index] ?? new Uint8Array(0), mediaTypeOf(file.path)),
    ]),
  );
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
