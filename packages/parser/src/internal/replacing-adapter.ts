/** Changes known content that KML does not allow before a generated parser reads it. */
import { replaceElements, type XmlAdapter, type XmlReplacement } from "@xmlez/adapter";

/** What to replace elements by, by their `{namespace}name`. */
export type Replacements = Readonly<Record<string, XmlReplacement>>;

/** An adapter whose `parse` replaces elements, or `adapter` itself when there are none to replace. */
export function replacingAdapter(adapter: XmlAdapter, replacements: Replacements): XmlAdapter {
  if (Object.keys(replacements).length === 0) {
    return adapter;
  }
  return {
    parse: (xml) => replaceElements(adapter.parse(xml), replacements),
    serialize: (document) => adapter.serialize(document),
  };
}
