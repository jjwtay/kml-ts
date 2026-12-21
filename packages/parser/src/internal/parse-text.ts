import type { XmlAdapter } from "@xmlez/adapter";

import { parseKml as parseKml22Gx } from "../generated/kml22-gx.xml.js";
import { parseKml as parseKml23 } from "../generated/kml23.xml.js";
import type { KmlDocument, KmlReadOptions } from "../types.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { defaultReadOptions } from "./read-options.js";
import { versionOf } from "./version.js";

/**
 * Parses the text of a KML document as the version it is, reading it with
 * `read`, or with the default read options. The XML is parsed once.
 */
export function parseKmlText(
  xml: string,
  adapter: XmlAdapter,
  read: KmlReadOptions = defaultReadOptions,
): KmlDocument {
  const document = adapter.parse(xml);
  const parsed = parsedAdapter(adapter, document);
  return versionOf(document) === "2.3"
    ? { version: "2.3", kml: parseKml23(xml, parsed, read) }
    : { version: "2.2", kml: parseKml22Gx(xml, parsed, read) };
}
