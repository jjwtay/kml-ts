/** Reads the shared styles that Google Earth on the web writes. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  replaceElements,
  type XmlAdapter,
  type XmlElement,
  type XmlReplacement,
} from "@xmlez/adapter";

import type { KmlReadOptions } from "../types.js";
import { GX_NAMESPACE, KML_NAMESPACE } from "./namespace.js";
import { defaultReadOptions } from "./read-options.js";

/** `name` in each namespace that is read as KML, as the keys of xmlez are written. */
function kmlNames(name: string, aliases: KmlReadOptions["namespaceAliases"] = {}): string[] {
  const old = Object.keys(aliases).filter((namespace) => aliases[namespace] === KML_NAMESPACE);
  return [KML_NAMESPACE, ...old].map((namespace) =>
    namespace === "" ? name : `{${namespace}}${name}`,
  );
}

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

/**
 * An adapter whose `parse` gives a `<Style>` for each `<gx:CascadingStyle>`,
 * or `adapter` itself when the read options leave that element out.
 */
export function cascadingStylesAdapter(
  adapter: XmlAdapter,
  { cascadingStyles, namespaceAliases }: KmlReadOptions = defaultReadOptions,
): XmlAdapter {
  if (cascadingStyles !== "style") {
    return adapter;
  }
  const replacements = {
    [`{${GX_NAMESPACE}}CascadingStyle`]: styleOfCascadingStyle(namespaceAliases),
  };
  return {
    parse: (xml) => replaceElements(adapter.parse(xml), replacements),
    serialize: (document) => adapter.serialize(document),
  };
}
