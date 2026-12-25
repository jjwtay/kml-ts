/** The names of the elements that are features, in the namespaces that are read as KML. */
import type { KmlReadOptions, KmlVersion } from "../types.js";
import { GX_NAMESPACE, kmlNames } from "./namespace.js";

const FEATURES = [
  "Document",
  "Folder",
  "Placemark",
  "NetworkLink",
  "GroundOverlay",
  "ScreenOverlay",
  "PhotoOverlay",
];

/** The features of a version, each as `{namespace}name`. */
export function featureNames(
  aliases: KmlReadOptions["namespaceAliases"],
  version: KmlVersion,
): ReadonlySet<string> {
  return new Set([
    ...FEATURES.flatMap((name) => kmlNames(name, aliases)),
    ...(version === "2.3" ? kmlNames("Tour", aliases) : [`{${GX_NAMESPACE}}Tour`]),
  ]);
}
