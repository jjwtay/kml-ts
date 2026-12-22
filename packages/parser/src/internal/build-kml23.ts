import type { Kml } from "@kml-ts/kml23";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildKml as buildGenerated } from "../generated/kml23.xml.js";
import type { BuildKmlOptions } from "../types.js";
import { writeOptions } from "./write-options.js";

/**
 * Writes a KML 2.3 document as XML, without the code for
 * the other version.
 *
 * A `<kml>` element without a `version` is written without one, and is then
 * read as KML 2.2 by programs that look at it: set `version: "2.3"`.
 *
 * @param kml - The `<kml>` root element, typed by `@kml-ts/kml23`.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written; see {@link BuildKmlOptions}.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when the `prefix` cannot be used; see {@link BuildKmlOptions.prefix}.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { buildKml } from "@kml-ts/parser/kml23";
 *
 * const xml = buildKml(kml, fastXmlParserAdapter);
 * ```
 */
export function buildKml(kml: Kml, adapter: XmlAdapter, options?: BuildKmlOptions): string {
  return buildGenerated(kml, adapter, writeOptions(options));
}
