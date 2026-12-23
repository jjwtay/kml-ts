import type { Kml } from "@kml-ts/kml23";
import type { XmlAdapter } from "@xmlez/adapter";

import { parseKml as parseGenerated } from "../generated/kml23.xml.js";
import type { ParseKmlTextOptions } from "../types.js";
import { kml23Adapter } from "./known-content.js";
import { xmlReadOptions } from "./read-options.js";

/**
 * Parses a KML document as KML 2.3, whatever
 * version it says it is, and without the code for the other version.
 *
 * @param xml - The KML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How a document that is not valid KML is read; see {@link ParseKmlTextOptions}.
 * @returns The `<kml>` root element, typed by `@kml-ts/kml23`.
 * @throws `XmlDataError` from `@xmlez/adapter` when the root element is not
 * `<kml>` or the content does not fit the types, a `TypeError` when the
 * options make no sense, and what the adapter throws when `xml` is not
 * well-formed.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { parseKml } from "@kml-ts/parser/kml23";
 *
 * const kml = parseKml(xml, fastXmlParserAdapter);
 * ```
 */
export function parseKml(xml: string, adapter: XmlAdapter, options?: ParseKmlTextOptions): Kml {
  return parseGenerated(xml, kml23Adapter(adapter, options?.read), xmlReadOptions(options));
}
