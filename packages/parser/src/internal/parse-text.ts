import type { XmlAdapter } from "@xmlez/adapter";

import { parseKml as parseKml22Gx } from "../generated/kml22-gx.xml.js";
import { parseKml as parseKml23 } from "../generated/kml23.xml.js";
import type { KmlDocument } from "../types.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { versionOf } from "./version.js";

/** Parses the text of a KML document as the version it is. The XML is parsed once. */
export function parseKmlText(xml: string, adapter: XmlAdapter): KmlDocument {
  const document = adapter.parse(xml);
  const parsed = parsedAdapter(adapter, document);
  return versionOf(document) === "2.3"
    ? { version: "2.3", kml: parseKml23(xml, parsed) }
    : { version: "2.2", kml: parseKml22Gx(xml, parsed) };
}
