import type { XmlAdapter, XmlInput } from "@xmlez/adapter";

import type { ParseKmlStreamOptions, ParseKmzStreamOptions } from "../stream-types.js";
import type { KmlDocument } from "../types.js";
import { readKmlDocument } from "./parse-text.js";
import { piecesOf, type StreamInput } from "./stream/pieces.js";

/**
 * Reads a KML document in pieces, for files that are too large for the memory
 * as a whole. {@link parseKml} needs the whole file as one string, and gives
 * the whole document.
 *
 * Each piece is a small {@link KmlDocument} with the next features of the
 * file, so all that takes a document takes a piece: {@link featuresOf},
 * {@link styleResolver}, {@link buildKml}, and `toGeoJson` of `@kml-ts/geojson`.
 * It also has, as far as they have been read:
 *
 * - the documents and folders that its features are in, with their names and all else;
 * - the shared styles and the schemas of all documents and folders.
 *
 * No feature comes twice, but documents and folders do, in each piece that has
 * something of them. A file that is not longer than `pieceLength` gives one
 * piece, which is the document of {@link parseKml}.
 *
 * **Styles after the features that use them,** as some programs write them, are
 * not in the piece of these features. The last piece has all shared
 * styles: read the file twice when you need them, as in the example below.
 *
 * **A single feature is never cut.** A file that is one long track takes as much
 * memory as with {@link parseKml}.
 *
 * Errors come when the piece that they are in is asked for, after the pieces
 * before it. The paths in errors and reports are those in the piece, and not
 * in the file.
 *
 * @param input - The KML: a stream such as the `body` of a `Response`, what
 * `createReadStream` of Node.js gives, or other chunks of text or bytes. Text
 * as one string works too.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the document is read, as for {@link parseKml}, and how
 * long the pieces are; see {@link ParseKmlStreamOptions}.
 * @returns The pieces, in the order of the file. Each is read when it is asked
 * for. Stopping early, such as with `break`, cancels the stream.
 * @throws The errors of {@link parseKml}, an `XmlParseError` from
 * `@xmlez/adapter` when the file is cut off, has an encoding that is not
 * known, or a piece is longer than `maxPieceLength`, and a `RangeError` when a
 * length in the options is not more than 0. All reject the promise of the
 * next piece.
 *
 * @example
 * In a web page:
 * ```ts
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 * import { featuresOf, parseKmlStream, styleResolver } from "@kml-ts/parser";
 *
 * const response = await fetch("https://example.com/large.kml");
 * for await (const piece of parseKmlStream(response.body ?? [], domParserAdapter)) {
 *   const styleOf = styleResolver(piece);
 *   for (const { feature, parents } of featuresOf(piece)) {
 *     if (feature.kind === "Placemark") {
 *       addToMap(feature, styleOf(feature).style, parents);
 *     }
 *   }
 * }
 * ```
 *
 * @example
 * A file with its styles at the end, read twice in Node.js:
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { createReadStream } from "node:fs";
 *
 * let last: KmlDocument | undefined;
 * for await (const piece of parseKmlStream(createReadStream(path), fastXmlParserAdapter)) {
 *   last = piece;
 * }
 * if (last !== undefined) {
 *   const styleOf = styleResolver(last); // knows all shared styles of the file
 *   for await (const piece of parseKmlStream(createReadStream(path), fastXmlParserAdapter)) {
 *     // styleOf(feature) for the features of each piece
 *   }
 * }
 * ```
 */
export function parseKmlStream(
  input: XmlInput,
  adapter: XmlAdapter,
  options?: ParseKmlStreamOptions,
): AsyncGenerator<KmlDocument, void, undefined>;
/**
 * Reads the main KML file of a KMZ archive in pieces. The archive is in memory,
 * and the file is unpacked while it is read, when the zip adapter has
 * {@link ZipEntry.stream}, as those of `@kml-ts` do. The other files are not
 * read: get them with the `read` of the zip adapter.
 *
 * `maxKmlBytes` is 50 MB unless you set it, as for {@link parseKml}, so a larger
 * file needs a higher one. The error can come after some pieces.
 *
 * @param kmz - The bytes of the archive. A stream of a KMZ is not taken: collect its bytes first.
 * @param adapter - Parses the XML.
 * @param options - Has the zip adapter that opens the archive.
 * @returns The pieces, in the order of the file.
 * @throws {@link KmzError} when there is no zip adapter, no `.kml` file in the
 * archive, or a main one above `maxKmlBytes`, what the zip adapter throws when
 * `kmz` is not a zip archive, and the errors of reading KML.
 *
 * @example
 * ```ts
 * import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
 *
 * const pieces = parseKmlStream(bytes, fastXmlParserAdapter, {
 *   zip: fflateAdapter,
 *   maxKmlBytes: 1_000_000_000,
 * });
 * for await (const piece of pieces) {
 *   // as for KML
 * }
 * ```
 */
export function parseKmlStream(
  kmz: Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options: ParseKmzStreamOptions,
): AsyncGenerator<KmlDocument, void, undefined>;
export function parseKmlStream(
  input: StreamInput,
  adapter: XmlAdapter,
  options?: ParseKmlStreamOptions,
): AsyncGenerator<KmlDocument, void, undefined> {
  return piecesOf(input, adapter, options, (xml, add): KmlDocument => {
    const document = readKmlDocument(xml, adapter, options);
    return document.version === "2.3"
      ? { version: "2.3", kml: add(document.kml) }
      : { version: "2.2", kml: add(document.kml) };
  });
}
