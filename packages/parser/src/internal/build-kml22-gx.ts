import type { Kml } from "@kml-ts/kml22-gx";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildKml as buildGenerated } from "../generated/kml22-gx.xml.js";
import type { BuildKmlOptions } from "../types.js";
import { writeOptions } from "./write-options.js";

/**
 * Writes a KML 2.2 with the Google `gx` extension document as XML, without the code for
 * the other version.
 *
 * @param kml - The `<kml>` root element, typed by `@kml-ts/kml22-gx`.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written; see {@link BuildKmlOptions}.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when the `prefix` cannot be used; see {@link BuildKmlOptions.prefix}.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { buildKml } from "@kml-ts/parser/kml22-gx";
 *
 * const xml = buildKml(kml, fastXmlParserAdapter);
 * ```
 */
export function buildKml(kml: Kml, adapter: XmlAdapter, options?: BuildKmlOptions): string {
  return buildGenerated(kml, adapter, writeOptions(options));
}
