import type { Kml } from "@kml-ts/kml22-gx";
import type { XmlAdapter, XmlInput } from "@xmlez/adapter";

import { parseKml as parseGenerated } from "../generated/kml22-gx.xml.js";
import type { ParseKmlStreamOptions, ParseKmzStreamOptions } from "../stream-types.js";
import { kml22GxAdapter } from "./known-content.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { xmlReadOptions } from "./read-options.js";
import { piecesOf, type StreamInput } from "./stream/pieces.js";

/**
 * Reads a KML 2.2 document with the Google `gx` extension in pieces, for files that are too
 * large for the memory as a whole. It does what `parseKmlStream` of
 * `@kml-ts/parser` does, for the `<kml>` element of one version, whatever
 * version the document says it is, and without the code for the other version.
 *
 * Each piece has the next features, the documents and folders that they are in,
 * and the shared styles and schemas read so far.
 *
 * @param input - The KML: a stream, or chunks of text or bytes.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - How the document is read, and how long the pieces are; see {@link ParseKmlStreamOptions}.
 * @returns The `<kml>` element of each piece, in the order of the file.
 * @throws The errors of {@link parseKml}, an `XmlParseError` from
 * `@xmlez/adapter` when the file is cut off or a piece is longer than
 * `maxPieceLength`, and a `RangeError` when a length in the options is not more
 * than 0. All reject the promise of the next piece.
 *
 * @example
 * ```ts
 * import { featuresOf, parseKmlStream } from "@kml-ts/parser/kml22-gx";
 *
 * for await (const kml of parseKmlStream(response.body ?? [], domParserAdapter)) {
 *   for (const { feature } of featuresOf(kml)) {
 *     // ...
 *   }
 * }
 * ```
 */
export function parseKmlStream(
  input: XmlInput,
  adapter: XmlAdapter,
  options?: ParseKmlStreamOptions,
): AsyncGenerator<Kml, void, undefined>;
/**
 * Reads the main KML file of a KMZ archive in pieces.
 *
 * @param kmz - The bytes of the archive.
 * @param adapter - Parses the XML.
 * @param options - Has the zip adapter that opens the archive.
 * @returns The `<kml>` element of each piece.
 * @throws `KmzError` of `@kml-ts/parser` when there is no zip adapter, no `.kml`
 * file in the archive, or a main one above `maxKmlBytes`, and the errors of reading KML.
 */
export function parseKmlStream(
  kmz: Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options: ParseKmzStreamOptions,
): AsyncGenerator<Kml, void, undefined>;
export function parseKmlStream(
  input: StreamInput,
  adapter: XmlAdapter,
  options?: ParseKmlStreamOptions,
): AsyncGenerator<Kml, void, undefined> {
  const read = xmlReadOptions(options);
  return piecesOf(
    input,
    adapter,
    options,
    (document, add) =>
      // The adapter has the document already, and does not look at the text.
      add(
        parseGenerated("", kml22GxAdapter(parsedAdapter(adapter, document), options?.read), read),
      ),
    "2.2",
  );
}
