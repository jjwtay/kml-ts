/** Reads several features in `<kml>`, where KML allows one. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
  type XmlNode,
  type XmlReplacement,
} from "@xmlez/adapter";

import type { KmlReadOptions, KmlVersion } from "../types.js";
import { GX_NAMESPACE, kmlNames } from "./namespace.js";
import type { Replacements } from "./replacing-adapter.js";

const FEATURES = [
  "Document",
  "Folder",
  "Placemark",
  "NetworkLink",
  "GroundOverlay",
  "ScreenOverlay",
  "PhotoOverlay",
];

/** Puts the features of `<kml>` in one `<Document>`: see {@link KmlReadOptions.severalFeatures}. */
function withOneFeature(
  aliases: KmlReadOptions["namespaceAliases"],
  version: KmlVersion,
): XmlReplacement {
  const featureNames = new Set([
    ...FEATURES.flatMap((name) => kmlNames(name, aliases)),
    ...(version === "2.3" ? kmlNames("Tour", aliases) : [`{${GX_NAMESPACE}}Tour`]),
  ]);
  return (kml, { nameOf }) => {
    const children = getChildren(kml);
    const features = children.filter(
      (child) => !isXmlText(child) && featureNames.has(nameOf(child)),
    );
    const [first] = features;
    if (first === undefined || features.length === 1) {
      return undefined;
    }
    const name = getTagName(kml);
    const document = createElement(`${name.slice(0, name.indexOf(":") + 1)}Document`, {}, features);
    const inDocument = new Set<XmlNode>(features);
    return createElement(
      name,
      getAttributes(kml),
      children.flatMap((child) =>
        child === first ? [document] : inDocument.has(child) ? [] : [child],
      ),
    );
  };
}

/**
 * The replacement of `root`, a `<kml>`, or none when it cannot have several
 * features or the read options do not allow them.
 */
export function severalFeatureReplacements(
  { severalFeatures, namespaceAliases }: KmlReadOptions,
  version: KmlVersion,
  root: XmlElement,
): Replacements {
  // Most files have one: they are not to pay for the names of all their elements.
  const hasSeveral = getChildren(root).filter((child) => !isXmlText(child)).length > 1;
  if (severalFeatures !== "document" || !hasSeveral) {
    return {};
  }
  const replacement = withOneFeature(namespaceAliases, version);
  return Object.fromEntries(kmlNames("kml", namespaceAliases).map((name) => [name, replacement]));
}
