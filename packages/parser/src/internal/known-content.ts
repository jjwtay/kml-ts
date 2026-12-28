/** The content that KML does not allow and that is changed before a document is read. */
import type { XmlAdapter } from "@xmlez/adapter";

import type { KmlReadOptions } from "../types.js";
import { cascadingStyleReplacements } from "./cascading-styles.js";
import { emptyGeometryReplacements } from "./empty-geometries.js";
import { misplacedTrackReplacements } from "./misplaced-tracks.js";
import { defaultReadOptions } from "./read-options.js";
import { replacingAdapter } from "./replacing-adapter.js";
import { severalFeatureReplacements } from "./several-features.js";
import { severalHoleReplacements } from "./several-holes.js";

/** The adapter to read KML 2.2 with the `gx` extension with. */
export function kml22GxAdapter(
  adapter: XmlAdapter,
  read: KmlReadOptions = defaultReadOptions,
): XmlAdapter {
  return replacingAdapter(adapter, (root) => ({
    ...cascadingStyleReplacements(read),
    ...misplacedTrackReplacements(read),
    ...emptyGeometryReplacements(read, "2.2"),
    ...severalHoleReplacements(read),
    ...severalFeatureReplacements(read, "2.2", root),
  }));
}

/** The adapter to read KML 2.3 with, which has no `gx`. */
export function kml23Adapter(
  adapter: XmlAdapter,
  read: KmlReadOptions = defaultReadOptions,
): XmlAdapter {
  return replacingAdapter(adapter, (root) => ({
    ...emptyGeometryReplacements(read, "2.3"),
    ...severalHoleReplacements(read),
    ...severalFeatureReplacements(read, "2.3", root),
  }));
}
