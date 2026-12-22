import type { XmlAdapter } from "@xmlez/adapter";

import type { BuildKmlOptions, KmlDocument } from "../types.js";
import { buildKml as buildKml22Gx } from "./build-kml22-gx.js";
import { buildKml as buildKml23 } from "./build-kml23.js";

/**
 * Writes a KML document as XML, as the version it says it is.
 *
 * A 2.3 document whose `<kml>` element has no `version` is written with
 * `version="2.3"`, so that {@link parseKml} reads the XML as 2.3 again.
 *
 * @param document - The document and its version, as {@link parseKml} returns it.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written; see {@link BuildKmlOptions}.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when the `prefix` cannot be used; see {@link BuildKmlOptions.prefix}.
 *
 * @example
 * ```ts
 * const xml = buildKml(
 *   { version: "2.3", kml: { kind: "kml", AbstractFeatureGroup: { kind: "Placemark", name: "Home" } } },
 *   fastXmlParserAdapter,
 * );
 * ```
 */
export function buildKml(
  document: KmlDocument,
  adapter: XmlAdapter,
  options?: BuildKmlOptions,
): string {
  return document.version === "2.3"
    ? buildKml23({ version: "2.3", ...document.kml }, adapter, options)
    : buildKml22Gx(document.kml, adapter, options);
}
