import type { XmlAdapter } from "@xmlez/adapter";

import { buildKml as buildKml22Gx } from "../generated/kml22-gx.xml.js";
import { buildKml as buildKml23 } from "../generated/kml23.xml.js";
import type { KmlDocument } from "../types.js";

/**
 * Writes a KML document as XML, as the version it says it is.
 *
 * A 2.3 document whose `<kml>` element has no `version` is written with
 * `version="2.3"`, so that {@link parseKml} reads the XML as 2.3 again.
 *
 * @param document - The document and its version, as {@link parseKml} returns it.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @returns The XML, without an XML declaration.
 *
 * @example
 * ```ts
 * const xml = buildKml(
 *   { version: "2.3", kml: { kind: "kml", AbstractFeatureGroup: { kind: "Placemark", name: "Home" } } },
 *   fastXmlParserAdapter,
 * );
 * ```
 */
export function buildKml(document: KmlDocument, adapter: XmlAdapter): string {
  return document.version === "2.3"
    ? buildKml23({ version: "2.3", ...document.kml }, adapter)
    : buildKml22Gx(document.kml, adapter);
}
