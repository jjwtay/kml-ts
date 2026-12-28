import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

import type { KmlDocument, ParseKmlTextOptions } from "../types.js";
import { readKml22Gx } from "./read-kml22-gx.js";
import { readKml23 } from "./read-kml23.js";
import { versionOf } from "./version.js";

/**
 * Parses the text of a KML document as the version it is. The XML is
 * parsed once.
 */
export function parseKmlText(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseKmlTextOptions,
): KmlDocument {
  return readKmlDocument(adapter.parse(xml), adapter, options);
}

/** Reads a KML document, whose XML is already parsed, as the version it is. */
export function readKmlDocument(
  document: XmlDocument,
  adapter: XmlAdapter,
  options?: ParseKmlTextOptions,
): KmlDocument {
  return versionOf(document) === "2.3"
    ? { version: "2.3", kml: readKml23(document, adapter, options) }
    : { version: "2.2", kml: readKml22Gx(document, adapter, options) };
}
