/** Reads the shared styles that Google Earth on the web writes. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
  type XmlReplacement,
} from "@xmlez/adapter";

import type { KmlReadOptions } from "../types.js";
import { GX_NAMESPACE, kmlNames } from "./namespace.js";
import type { Replacements } from "./replacing-adapter.js";

/**
 * Replaces `<gx:CascadingStyle kml:id="a">` by the `<Style>` in it, with its
 * id. What else is in it goes into the `<Style>`, where KML does not have it,
 * so that the parser leaves it out and reports it.
 */
function styleOfCascadingStyle(aliases: KmlReadOptions["namespaceAliases"]): XmlReplacement {
  const styleNames = kmlNames("Style", aliases);
  const idNames = ["id", ...kmlNames("id", aliases)];
  return (element, { nameOf, attributesOf }) => {
    const children = getChildren(element);
    const style = children.find(
      (child): child is XmlElement => !isXmlText(child) && styleNames.includes(nameOf(child)),
    );
    if (style === undefined) {
      return undefined;
    }
    const attributes = attributesOf(element);
    const id = idNames.map((name) => attributes[name]).find((value) => value !== undefined);
    return createElement(
      getTagName(style),
      { ...getAttributes(style), ...(id === undefined ? {} : { id }) },
      [...getChildren(style), ...children.filter((child) => child !== style)],
    );
  };
}

/** The replacement of `<gx:CascadingStyle>`, or none when the read options leave it out. */
export function cascadingStyleReplacements({
  cascadingStyles,
  namespaceAliases,
}: KmlReadOptions): Replacements {
  return cascadingStyles === "style"
    ? { [`{${GX_NAMESPACE}}CascadingStyle`]: { replace: styleOfCascadingStyle(namespaceAliases) } }
    : {};
}
