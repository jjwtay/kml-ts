/** Changes known content that KML does not allow before a generated parser reads it. */
import {
  replaceElements,
  type XmlAdapter,
  type XmlElement,
  type XmlReplacement,
} from "@xmlez/adapter";

/** What to replace elements by, by their `{namespace}name`. */
export type Replacements = Readonly<Record<string, XmlReplacement>>;

/** An adapter whose `parse` replaces elements, by the replacements for the root element. */
export function replacingAdapter(
  adapter: XmlAdapter,
  replacementsFor: (root: XmlElement) => Replacements,
): XmlAdapter {
  return {
    parse: (xml) => {
      const document = adapter.parse(xml);
      const replacements = replacementsFor(document[0]);
      return Object.keys(replacements).length === 0
        ? document
        : replaceElements(document, replacements);
    },
    serialize: (document) => adapter.serialize(document),
  };
}
