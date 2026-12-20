/** Telling KML 2.3 from KML 2.2, which share one XML namespace. */
import { getAttributes, type XmlDocument } from "@xmlez/adapter";

import type { KmlVersion } from "../types.js";

/** `2.3`, or one of its patch versions such as `2.3.0`. */
const VERSION_23 = /^2\.3(?:\.|$)/;

/**
 * The version of a parsed document, from the `version` attribute of its root
 * element. KML 2.3 added that attribute with the default `2.2`, and requires
 * it to say `2.3` for a document to use what 2.3 added, so anything else,
 * including no attribute, is 2.2.
 */
export function versionOf(document: XmlDocument): KmlVersion {
  const version = getAttributes(document[0])["version"];
  return version !== undefined && VERSION_23.test(version.trim()) ? "2.3" : "2.2";
}
