import type { XmlAdapter } from "@xmlez/adapter";

import type { KmlVersion } from "../types.js";
import { versionOf } from "./version.js";

/**
 * Tells which KML version a document is, without reading the rest of it.
 *
 * KML 2.2 and 2.3 use the same XML namespace. They are told apart by the
 * `version` attribute of the `<kml>` root element, which KML 2.3 added: a
 * value of `2.3`, or a patch version such as `2.3.0`, is KML 2.3. Any other
 * value, and a document without the attribute, is KML 2.2.
 *
 * @param xml - The KML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @returns The version {@link parseKml} reads the document as.
 * @throws What the adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * detectKmlVersion('<kml xmlns="http://www.opengis.net/kml/2.2" version="2.3"/>', adapter); // "2.3"
 * detectKmlVersion('<kml xmlns="http://www.opengis.net/kml/2.2"/>', adapter); // "2.2"
 * ```
 */
export function detectKmlVersion(xml: string, adapter: XmlAdapter): KmlVersion {
  return versionOf(adapter.parse(xml));
}
