import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

import { parseKml as parseKml22Gx } from "../generated/kml22-gx.xml.js";
import { parseKml as parseKml23 } from "../generated/kml23.xml.js";
import type { KmlDocument, ParseKmlTextOptions } from "../types.js";
import { kml22GxAdapter, kml23Adapter } from "./known-content.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { xmlReadOptions } from "./read-options.js";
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
  const read = xmlReadOptions(options);
  const parsed = parsedAdapter(adapter, document);
  // The adapter has the document already, and does not look at the text.
  const xml = "";
  return versionOf(document) === "2.3"
    ? { version: "2.3", kml: parseKml23(xml, kml23Adapter(parsed, options?.read), read) }
    : {
        version: "2.2",
        kml: parseKml22Gx(xml, kml22GxAdapter(parsed, options?.read), read),
      };
}
