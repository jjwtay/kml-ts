/** Reads a document in pieces, for the entry points of both versions and of one. */
import { XmlDataError, type XmlAdapter, type XmlDocument, type XmlInput } from "@xmlez/adapter";

import type { ParseKmlStreamOptions } from "../../stream-types.js";
import type { KmlVersion } from "../../types.js";
import { decodeXmlInChunks } from "../kmz/decode-xml.js";
import { limitOf, streamWithin } from "../kmz/limits.js";
import { openKmz } from "../kmz/read.js";
import { zipOf } from "../kmz/zip-of.js";
import { defaultReadOptions, errorsOf } from "../read-options.js";
import { Carry } from "./carry.js";
import { slicesOf, type Slice } from "./slices.js";

/** What a document is read from: KML, or the bytes of a KMZ. */
export type StreamInput = XmlInput | Uint8Array | ArrayBuffer;

/** Adds to the `<kml>` of a piece what it needs of the pieces before. */
export type AddCarried = <K extends Parameters<Carry["add"]>[0]>(kml: K) => K;

/** The text of the main KML file of an archive, in chunks. */
async function* textOfKmz(
  kmz: Uint8Array | ArrayBuffer,
  options: ParseKmlStreamOptions | undefined,
): AsyncGenerator<string, void, undefined> {
  const zip = zipOf(options);
  const limit = limitOf("maxKmlBytes", options);
  const { main } = await openKmz(kmz, zip);
  yield* decodeXmlInChunks(streamWithin(main, limit));
}

/** Throws or reports a feature after the first in `<kml>`, for `severalFeatures: "error"`. */
function rejectFeature(
  { depth, hasSeveral }: Slice,
  options: ParseKmlStreamOptions | undefined,
): void {
  const error = new XmlDataError("/kml", "expected at most one feature, found more");
  if (errorsOf(options) === "throw") {
    throw error;
  }
  // One that goes on was reported when it began.
  if (depth === 0 || hasSeveral) {
    options?.onReport?.({ reason: "tooMany", path: "/kml", message: error.message, error });
  }
}

/**
 * The pieces of a document.
 *
 * @param read - Reads one, and calls `add` with its `<kml>`.
 * @param onlyVersion - The version to read it as, whatever it says it is.
 */
export async function* piecesOf<Piece>(
  input: StreamInput,
  adapter: XmlAdapter,
  options: ParseKmlStreamOptions | undefined,
  read: (document: XmlDocument, add: AddCarried) => Piece,
  onlyVersion?: KmlVersion,
): AsyncGenerator<Piece, void, undefined> {
  const xml =
    input instanceof Uint8Array || input instanceof ArrayBuffer ? textOfKmz(input, options) : input;
  const takesOne = (options?.read ?? defaultReadOptions).severalFeatures !== "document";
  const carry = new Carry();
  for await (const slice of slicesOf(xml, adapter, options, onlyVersion)) {
    if (takesOne && slice.featuresBefore > 0) {
      rejectFeature(slice, options);
    } else {
      yield read(slice.document, (kml) => carry.add(kml, slice));
    }
  }
}
