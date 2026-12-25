/** Reads several features in `<kml>`, where KML allows one. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  replaceElements,
  type XmlDocument,
  type XmlElement,
  type XmlNode,
  type XmlReplacement,
} from "@xmlez/adapter";

import type { KmlReadOptions, KmlVersion } from "../types.js";
import { featureNames } from "./feature-names.js";
import { kmlNames } from "./namespace.js";
import type { Replacements } from "./replacing-adapter.js";

/** Whether an element has several elements in it. */
function hasSeveralElements(element: XmlElement): boolean {
  return getChildren(element).filter((child) => !isXmlText(child)).length > 1;
}

/** Whether `<kml>`, the root of `document`, has several features in it. */
export function hasSeveralFeatures(
  document: XmlDocument,
  aliases: KmlReadOptions["namespaceAliases"],
  version: KmlVersion,
): boolean {
  let several = false;
  const [root] = document;
  if (hasSeveralElements(root)) {
    const names = featureNames(aliases, version);
    const count: XmlReplacement = (kml, { nameOf }) => {
      several ||=
        kml === root &&
        getChildren(kml).filter((child) => !isXmlText(child) && names.has(nameOf(child))).length >
          1;
      return undefined;
    };
    replaceElements(
      document,
      Object.fromEntries(kmlNames("kml", aliases).map((name) => [name, count])),
    );
  }
  return several;
}

/** Puts the features of `<kml>` in one `<Document>`: see {@link KmlReadOptions.severalFeatures}. */
function withOneFeature(
  aliases: KmlReadOptions["namespaceAliases"],
  version: KmlVersion,
): XmlReplacement {
  const names = featureNames(aliases, version);
  return (kml, { nameOf }) => {
    const children = getChildren(kml);
    const features = children.filter((child) => !isXmlText(child) && names.has(nameOf(child)));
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
  if (severalFeatures !== "document" || !hasSeveralElements(root)) {
    return {};
  }
  const replacement = { replace: withOneFeature(namespaceAliases, version) };
  return Object.fromEntries(kmlNames("kml", namespaceAliases).map((name) => [name, replacement]));
}
