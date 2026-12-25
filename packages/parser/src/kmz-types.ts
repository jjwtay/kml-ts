/** Public types of @kml-ts/parser for KMZ archives and the zip adapters that open them. */
import type { BuildKmlOptions, KmlDocument, ParseKmlTextOptions } from "./types.js";

/** Options for reading a file of a zip archive. */
export interface ReadBytesOptions {
  /**
   * The most bytes that the file can have, uncompressed.
   *
   * @defaultValue `Infinity`: no limit.
   */
  readonly maxBytes?: number;
}

/** A file in a zip archive. */
export interface ZipEntry {
  /**
   * The path of the file in the archive, with `/` between folders, such as
   * `files/icon.png`. It is what the archive says: do not use it as a path on
   * disk without checking it.
   */
  readonly path: string;
  /**
   * Reads the content of the file, uncompressed.
   *
   * @param options - Can limit how large the file is; see {@link ReadBytesOptions}.
   * @returns The content.
   * @throws A `RangeError` when the file has more than `maxBytes` bytes, which
   * rejects the promise.
   */
  bytes(options?: ReadBytesOptions): Promise<Uint8Array>;
  /**
   * Reads the content of the file in chunks, each uncompressed when it is asked
   * for, so that a large file is never in memory as a whole. Optional:
   * {@link parseKmlStream} uses it when it is there, and `bytes` otherwise. All
   * `@kml-ts/zip-adapter-*` packages have it.
   *
   * @param options - Can limit how large the file is; see {@link ReadBytesOptions}.
   * @returns The chunks, in order. Reading can be stopped, and begun again with
   * another call. It rejects with a `RangeError` when the file has more than
   * `maxBytes` bytes, and may have given some of them by then.
   */
  stream?(options?: ReadBytesOptions): AsyncIterable<Uint8Array>;
}

/**
 * Opens zip archives, so that the parser can read KMZ without a zip library
 * of its own. `@kml-ts/zip-adapter-jszip`, `@kml-ts/zip-adapter-unzipit`,
 * `@kml-ts/zip-adapter-zip-js` and `@kml-ts/zip-adapter-fflate` each provide
 * one; write another for any library that can list an archive and read a
 * file of it.
 *
 * @example
 * ```ts
 * import type { ZipAdapter } from "@kml-ts/parser";
 *
 * const myZipAdapter: ZipAdapter = {
 *   async read(data) {
 *     const archive = await openArchive(data); // the library of your choice
 *     return archive.files
 *       .filter((file) => !file.isFolder)
 *       .map((file) => ({
 *         path: file.name,
 *         bytes: async ({ maxBytes = Infinity } = {}) => {
 *           if (file.size > maxBytes) {
 *             throw new RangeError(`${file.name} has more than ${maxBytes} bytes`);
 *           }
 *           return file.read();
 *         },
 *       }));
 *   },
 * };
 * ```
 */
export interface ZipAdapter {
  /**
   * Lists the files of an archive.
   *
   * @param data - The bytes of the archive.
   * @returns Every file, in the order of the archive's table of contents (its
   * central directory), without the entries that are folders. The order
   * decides which `.kml` file is the main one, so the `.kml` files have to
   * be in it; a library that keeps files by name may move one whose name is
   * a whole number, such as `2024`. The content of a file is read when its
   * `bytes` is called, not before.
   *
   * With `maxBytes`, `bytes` should reject with a `RangeError` as soon as
   * there is more than that, before all of it is in memory. The size that an
   * archive states can be wrong. The parser also checks the size of what it
   * gets, so an adapter that ignores `maxBytes` works, but unpacks everything.
   * @throws When `data` is not a zip archive.
   */
  read(data: Uint8Array): Promise<readonly ZipEntry[]>;
  /**
   * Makes an archive of files. Optional: an adapter whose library only reads
   * archives has none, and then a KMZ cannot be written with it. See
   * {@link WritableZipAdapter}.
   *
   * @param files - The files, with paths that are all different.
   * @returns The bytes of a zip archive with exactly these files, in this
   * order, and no entries for folders. The first file is the main KML file
   * and has to stay before every other `.kml` file; a library that keeps
   * files by name may move one whose name is a whole number, such as `2024`.
   */
  write?(files: readonly ZipFile[]): Promise<Uint8Array>;
}

/** A file to put in a zip archive. */
export interface ZipFile {
  /** The path of the file in the archive, with `/` between folders, such as `files/icon.png`. */
  readonly path: string;
  /** The content of the file, uncompressed. */
  readonly bytes: Uint8Array;
}

/**
 * A {@link ZipAdapter} that also makes archives, as {@link buildKmz} and
 * {@link writeKmz} need. `@kml-ts/zip-adapter-fflate`,
 * `@kml-ts/zip-adapter-jszip` and `@kml-ts/zip-adapter-zip-js` provide one;
 * `@kml-ts/zip-adapter-unzipit` does not, because unzipit only reads.
 *
 * @example
 * ```ts
 * import type { ZipAdapter, WritableZipAdapter } from "@kml-ts/parser";
 *
 * function canWrite(zip: ZipAdapter): zip is WritableZipAdapter {
 *   return zip.write !== undefined;
 * }
 * ```
 */
export interface WritableZipAdapter extends ZipAdapter {
  /**
   * Makes an archive of files.
   *
   * @param files - The files, with paths that are all different.
   * @returns The bytes of a zip archive with exactly these files, in this
   * order, and no entries for folders. The first file is the main KML file
   * and has to stay before every other `.kml` file; a library that keeps
   * files by name may move one whose name is a whole number, such as `2024`.
   */
  write(files: readonly ZipFile[]): Promise<Uint8Array>;
}

/** What a KMZ archive holds: its main KML file as text, and its other files. */
export interface KmzArchive {
  /** The path of the main KML file in the archive, usually `doc.kml`. Relative links in it start from its folder. */
  readonly path: string;
  /** The text of the main KML file. */
  readonly xml: string;
  /** Every other file of the archive, in archive order: images, models, sounds and further KML files. */
  readonly files: readonly ZipEntry[];
  /**
   * Finds the file a link in the KML means, by the link exactly as it is
   * written there: the text of an `<href>`, the `src` of an image in a
   * description, the part of a `<styleUrl>` before `#`.
   *
   * The link is resolved from the folder of the main KML file, as a URL is:
   * `.` and `..`, percent-escapes, and a query or fragment, which is left
   * out. `\` is taken as `/`. When no file has exactly that path, one that
   * differs only in the case of letters is taken.
   *
   * @param href - The link as written in the KML.
   * @returns The file, or `undefined` when the link leaves the archive (an
   * absolute URL such as `http://...`, or `..` above the top) or no file has
   * that path.
   *
   * @example
   * ```ts
   * const icon = kmz.file("files/my%20icon.png"); // the entry "files/my icon.png"
   * const bytes = await icon?.bytes();
   * kmz.file("http://example.com/icon.png"); // undefined: not in the archive
   * ```
   */
  file(href: string): ZipEntry | undefined;
}

/** A parsed KMZ archive: its main KML file as a document, and its other files. */
export interface ParsedKmz {
  /** The main KML file, parsed as the version it is. */
  readonly document: KmlDocument;
  /** The path of the main KML file in the archive, usually `doc.kml`. Relative links in it start from its folder. */
  readonly path: string;
  /** Every other file of the archive, in archive order: images, models, sounds and further KML files. */
  readonly files: readonly ZipEntry[];
  /**
   * Finds the file a link in the KML means, by the link exactly as it is
   * written there: the text of an `<href>`, the `src` of an image in a
   * description, the part of a `<styleUrl>` before `#`.
   *
   * The link is resolved from the folder of the main KML file, as a URL is:
   * `.` and `..`, percent-escapes, and a query or fragment, which is left
   * out. `\` is taken as `/`. When no file has exactly that path, one that
   * differs only in the case of letters is taken.
   *
   * @param href - The link as written in the KML.
   * @returns The file, or `undefined` when the link leaves the archive (an
   * absolute URL such as `http://...`, or `..` above the top) or no file has
   * that path.
   *
   * @example
   * ```ts
   * const icon = kmz.file("files/my%20icon.png"); // the entry "files/my icon.png"
   * const bytes = await icon?.bytes();
   * kmz.file("http://example.com/icon.png"); // undefined: not in the archive
   * ```
   */
  file(href: string): ZipEntry | undefined;
}

/**
 * A parsed KMZ as plain data: no functions and no bytes, so that
 * `JSON.stringify` and `JSON.parse` keep all of it. {@link parseKml} gives it
 * with the option `dataUrls`, {@link toStoredKmz} makes it of a
 * {@link ParsedKmz}, and {@link fromStoredKmz} makes it one again.
 */
export interface StoredKmz {
  /** The main KML file, parsed as the version it is. */
  readonly document: KmlDocument;
  /** The path of the main KML file in the archive, usually `doc.kml`. */
  readonly path: string;
  /** Every other file of the archive: its content as a `data:` URL, by its path in the archive. */
  readonly files: Readonly<Record<string, string>>;
}

/** The option of {@link readKmz}, and of {@link parseKml} for a KMZ. */
export interface ReadKmzOptions {
  /**
   * The most bytes that the main KML file can have, uncompressed. A larger one
   * is rejected with a {@link KmzError}. Zip can make a file about 1,000 times
   * smaller, and parsing takes many times the size of the file in memory, so a
   * small KMZ could otherwise use up all of it. Set it lower where strangers
   * send files, such as on a server, and to `Infinity` for no limit. Not used
   * for KML text.
   *
   * @defaultValue `50_000_000`
   */
  readonly maxKmlBytes?: number;
}

/**
 * The option for reading all of the other files of a KMZ: of
 * {@link filesToDataUrls}, {@link toStoredKmz}, and {@link parseKml} with
 * `dataUrls`.
 */
export interface KmzFilesOptions {
  /**
   * The most bytes that the files can have together, uncompressed, without the
   * main KML file. More is rejected with a {@link KmzError}. `Infinity` is no
   * limit. It does not count for a file that you read with its own `bytes`.
   *
   * @defaultValue `200_000_000`
   */
  readonly maxFilesBytes?: number;
}

/** Options of {@link parseKml}. */
export interface ParseKmlOptions extends ParseKmlTextOptions, ReadKmzOptions, KmzFilesOptions {
  /**
   * Opens the archive when a KMZ is parsed. Not used for KML text.
   *
   * @defaultValue None: parsing a KMZ without one is rejected with a {@link KmzError}.
   */
  readonly zip?: ZipAdapter;
  /**
   * Gives the files of a KMZ as `data:` URLs and not as entries: the result
   * is a {@link StoredKmz}, plain data that `JSON.stringify` keeps, such as
   * for local storage. Every file of the archive is then read while parsing.
   * {@link toStoredKmz} does the same later, and {@link fromStoredKmz} the
   * reverse. Not used for KML text.
   *
   * @defaultValue `false`
   */
  readonly dataUrls?: boolean;
}

/** The options {@link parseKml} needs for a KMZ archive: the zip adapter is not optional. */
export interface ParseKmzOptions extends ParseKmlOptions {
  /** Opens the archive. */
  readonly zip: ZipAdapter;
}

/**
 * What {@link writeKmz} puts in a KMZ archive: KML text, and the files that
 * go with it. A {@link KmzArchive}, as {@link readKmz} gives it, is one.
 */
export interface KmzToWrite {
  /** The text of the main KML file. It is written in UTF-8. */
  readonly xml: string;
  /**
   * The path of the main KML file in the archive. It has to end in `.kml`.
   *
   * @defaultValue `"doc.kml"`
   */
  readonly path?: string;
  /**
   * The other files of the archive, written after the main KML file in this
   * order: the images, models and sounds the KML links to. Each has the path
   * it gets in the archive; a link in the KML is that path, relative to the
   * folder of the main KML file.
   *
   * @defaultValue None.
   */
  readonly files?: readonly ZipEntry[];
}

/**
 * What {@link buildKmz} puts in a KMZ archive: a document, and the files
 * that go with it. A {@link ParsedKmz}, as {@link parseKml} gives it for a
 * KMZ, is one.
 */
export interface KmzToBuild {
  /** The document that becomes the main KML file. */
  readonly document: KmlDocument;
  /**
   * The path of the main KML file in the archive. It has to end in `.kml`.
   *
   * @defaultValue `"doc.kml"`
   */
  readonly path?: string;
  /**
   * The other files of the archive, written after the main KML file in this
   * order: the images, models and sounds the KML links to. Each has the path
   * it gets in the archive; a link in the KML is that path, relative to the
   * folder of the main KML file.
   *
   * @defaultValue None.
   */
  readonly files?: readonly ZipEntry[];
}

/** Options of {@link buildKmz}: those of {@link buildKml}, and the zip adapter. */
export interface BuildKmzOptions extends BuildKmlOptions {
  /** Makes the archive, such as `fflateAdapter` from `@kml-ts/zip-adapter-fflate`. */
  readonly zip: WritableZipAdapter;
}
