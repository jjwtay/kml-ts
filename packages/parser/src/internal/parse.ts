import type { XmlAdapter } from "@xmlez/adapter";

import type { ParsedKmz, ParseKmlOptions, ParseKmzOptions, StoredKmz } from "../kmz-types.js";
import type { KmlDocument } from "../types.js";
import { parseKmz } from "./kmz/parse.js";
import { parseKmlText } from "./parse-text.js";

/**
 * Parses a KML document as the version it is: KML 2.3 when its `<kml>`
 * element says `version="2.3"`, and otherwise KML 2.2 with the Google `gx`
 * extension. See {@link detectKmlVersion} for the rule. The XML is parsed once.
 *
 * A document that is not quite valid KML is read all the same, as far as
 * {@link defaultReadOptions} go: one in a namespace KML had before 2.2, with
 * `TRUE` for a boolean, or with an element that has no value. Pass other
 * {@link KmlReadOptions} as `read` in `options`, such as
 * {@link strictReadOptions} to read valid KML only.
 *
 * Anything else that KML does not allow is left out, and the rest is read. Pass
 * an `onReport` to be told what was left out, or `errors: "throw"` to have an
 * error instead: do one of the two when you write the document back, since what
 * was left out is then lost.
 *
 * When the version is known beforehand, `parseKml` of `@kml-ts/parser/kml22-gx`
 * or `@kml-ts/parser/kml23` reads that version only, without the code for
 * the other one.
 *
 * Given the bytes of a KMZ archive in place of text, `parseKml` opens the
 * archive with the zip adapter of `options` and parses its main KML file;
 * see {@link readKmz} for which file that is. It then returns a promise of a
 * {@link ParsedKmz}: the document, and the other files of the archive.
 *
 * With `dataUrls: true` in `options` the promise is of a {@link StoredKmz}
 * instead: the same, with the files as `data:` URLs, all of it plain data
 * that `JSON.stringify` keeps.
 *
 * @param xml - The KML document as text, or the bytes of a KMZ archive as a
 * `Uint8Array` or an `ArrayBuffer`.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - For KML text, optional: how a document that is not valid
 * KML is read. For a KMZ archive, also has the zip adapter that opens it.
 * See {@link ParseKmlOptions}.
 * @returns For text, the document with its version; see {@link KmlDocument}.
 * For a KMZ archive, a promise of a {@link ParsedKmz}, or of a
 * {@link StoredKmz} with `dataUrls: true`.
 * @throws `XmlDataError` from `@xmlez/adapter` when the root element is not
 * `<kml>`, and with `errors: "throw"` when the content does not fit the types in
 * a way the read options do not forgive; a `TypeError` when the options make no
 * sense, such as `errors: "report"` without `onReport`; and
 * what the adapter throws when `xml` is not well-formed. For a KMZ archive
 * these reject the promise, as do a {@link KmzError} when there is no zip
 * adapter, no `.kml` file in the archive, or more in it than `maxKmlBytes` or
 * `maxFilesBytes` allow, a `RangeError` when one of these is negative or `NaN`,
 * and what the zip adapter throws when the bytes are not a zip archive.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { parseKml } from "@kml-ts/parser";
 *
 * const document = parseKml(xml, fastXmlParserAdapter);
 * if (document.version === "2.3") {
 *   document.kml; // Kml of @kml-ts/kml23
 * } else {
 *   document.kml; // Kml of @kml-ts/kml22-gx
 * }
 * ```
 *
 * @example
 * Told what is not valid KML and was left out:
 * ```ts
 * parseKml(xml, fastXmlParserAdapter, {
 *   onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
 * });
 * ```
 *
 * @example
 * Valid KML only:
 * ```ts
 * import { parseKml, strictReadOptions } from "@kml-ts/parser";
 *
 * const document = parseKml(xml, fastXmlParserAdapter, { read: strictReadOptions });
 * ```
 *
 * @example
 * All that can be read of a document with errors:
 * ```ts
 * const document = parseKml(xml, fastXmlParserAdapter, {
 *   errors: "report",
 *   onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
 * });
 * ```
 *
 * @example
 * A KMZ archive:
 * ```ts
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 *
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * kmz.document; // the KmlDocument of doc.kml
 * kmz.files; // the other files: [{ path: "files/icon.png", bytes() }, ...]
 * kmz.file("files/icon.png"); // one of them, by the link written in the KML
 * ```
 */
export function parseKml(xml: string, adapter: XmlAdapter, options?: ParseKmlOptions): KmlDocument;
/**
 * Parses a KMZ archive: opens it with the zip adapter of `options`, and
 * parses its main KML file as the version it is. The main file is the first
 * `.kml` file of the archive; see {@link readKmz}. The other files of the
 * archive come with the result and are read when asked for.
 *
 * Text is parsed at once and an archive is not: this form returns a promise.
 *
 * @param kmz - The bytes of the archive, such as `await file.arrayBuffer()` of a `File`.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - Has the zip adapter that opens the archive, such as
 * `fflateAdapter` from `@kml-ts/zip-adapter-fflate`.
 * @returns The parsed main KML file, its path and the other files; see {@link ParsedKmz}.
 * @throws {@link KmzError} when there is no zip adapter or the archive has
 * no `.kml` file, what the zip adapter throws when `kmz` is not a zip
 * archive, and the errors of parsing KML text. All of them reject the promise.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 * import { parseKml } from "@kml-ts/parser";
 *
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * kmz.document; // the KmlDocument of doc.kml
 * const icon = kmz.file("files/icon.png"); // by the link as written in the KML
 * const png = await icon?.bytes();
 * ```
 */
export function parseKml(
  kmz: Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options: ParseKmzOptions & { readonly dataUrls?: false },
): Promise<ParsedKmz>;
/**
 * Parses a KMZ archive to plain data: as the form above, with the files of
 * the archive read and given as `data:` URLs. The result has no functions
 * and no bytes in it, so it can be kept with `JSON.stringify`, such as in
 * local storage; {@link fromStoredKmz} makes a {@link ParsedKmz} of it.
 *
 * @param kmz - The bytes of the archive.
 * @param adapter - Parses the XML.
 * @param options - Has the zip adapter that opens the archive, and `dataUrls: true`.
 * @returns The parsed main KML file, its path and the other files as `data:` URLs; see {@link StoredKmz}.
 *
 * @example
 * ```ts
 * const stored = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter, dataUrls: true });
 * localStorage.setItem("trip", JSON.stringify(stored));
 * ```
 */
export function parseKml(
  kmz: Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options: ParseKmzOptions & { readonly dataUrls: true },
): Promise<StoredKmz>;
/**
 * Parses a KMZ archive when it is not known beforehand whether `dataUrls`
 * is set: the result is one form or the other.
 */
export function parseKml(
  kmz: Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options: ParseKmzOptions,
): Promise<ParsedKmz | StoredKmz>;
export function parseKml(
  input: string | Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options?: ParseKmlOptions,
): KmlDocument | Promise<ParsedKmz | StoredKmz> {
  return typeof input === "string"
    ? parseKmlText(input, adapter, options)
    : parseKmz(input, adapter, options);
}
