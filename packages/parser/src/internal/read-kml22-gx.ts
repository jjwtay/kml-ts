import type { Kml } from "@kml-ts/kml22-gx";
import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

import { parseKml as parseGenerated } from "../generated/kml22-gx.xml.js";
import type { ParseKmlTextOptions } from "../types.js";
import { kml22GxAdapter } from "./known-content.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { defaultReadOptions, xmlReadOptions } from "./read-options.js";
import { readOptionsFor } from "./root-namespace.js";

/** Reads a document, whose XML is already parsed, as KML 2.2 with the `gx` extension. */
export function readKml22Gx(
  document: XmlDocument,
  adapter: XmlAdapter,
  options?: ParseKmlTextOptions,
): Kml {
  const read = readOptionsFor(document, options?.read ?? defaultReadOptions);
  // The adapter has the document already, and does not look at the text.
  return parseGenerated(
    "",
    kml22GxAdapter(parsedAdapter(adapter, document), read),
    xmlReadOptions({ ...options, read }),
  );
}
