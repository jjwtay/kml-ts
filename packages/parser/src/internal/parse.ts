import type { XmlAdapter } from "@xmlez/adapter";

import { parseKml as parseKml22Gx } from "../generated/kml22-gx.xml.js";
import { parseKml as parseKml23 } from "../generated/kml23.xml.js";
import type { KmlDocument } from "../types.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { versionOf } from "./version.js";

/**
 * Parses a KML document as the version it is: KML 2.3 when its `<kml>`
 * element says `version="2.3"`, and otherwise KML 2.2 with the Google `gx`
 * extension. See {@link detectKmlVersion} for the rule. The XML is parsed once.
 *
 * When the version is known beforehand, `parseKml` of `@kml-ts/parser/kml22-gx`
 * or `@kml-ts/parser/kml23` reads that version only, without the code for
 * the other one.
 *
 * @param xml - The KML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @returns The document with its version; see {@link KmlDocument}.
 * @throws `XmlDataError` from `@xmlez/adapter` when the root element is not
 * `<kml>` in the KML namespace or the content does not fit the types, and
 * what the adapter throws when `xml` is not well-formed.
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
 */
export function parseKml(xml: string, adapter: XmlAdapter): KmlDocument {
  const document = adapter.parse(xml);
  const parsed = parsedAdapter(adapter, document);
  return versionOf(document) === "2.3"
    ? { version: "2.3", kml: parseKml23(xml, parsed) }
    : { version: "2.2", kml: parseKml22Gx(xml, parsed) };
}
