import type { Kml } from "@kml-ts/kml23";
import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

import { parseKml as parseGenerated } from "../generated/kml23.xml.js";
import type { ParseKmlTextOptions } from "../types.js";
import { kml23Adapter } from "./known-content.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { defaultReadOptions, xmlReadOptions } from "./read-options.js";
import { readOptionsFor } from "./root-namespace.js";

/** Reads a document, whose XML is already parsed, as KML 2.3. */
export function readKml23(
  document: XmlDocument,
  adapter: XmlAdapter,
  options?: ParseKmlTextOptions,
): Kml {
  const read = readOptionsFor(document, options?.read ?? defaultReadOptions);
  // The adapter has the document already, and does not look at the text.
  return parseGenerated(
    "",
    kml23Adapter(parsedAdapter(adapter, document), read),
    xmlReadOptions({ ...options, read }),
  );
}
