/** Changes known content that KML does not allow before a generated parser reads it. */
import {
  getChildren,
  getTagName,
  isXmlText,
  replaceElements,
  type XmlAdapter,
  type XmlElement,
  type XmlReplacement,
} from "@xmlez/adapter";

/** What to replace an element by, and when that is worth a look. */
export interface Replacement {
  readonly replace: XmlReplacement;
  /**
   * Whether `replace` could replace an element with the same local name, in any
   * namespace. It may say so when that is not the case, but not the other way
   * around. Without it, each such element could be replaced.
   */
  readonly mayReplace?: (element: XmlElement) => boolean;
}

/** What to replace elements by, by their `{namespace}name`. */
export type Replacements = Readonly<Record<string, Replacement>>;

/** The name of an element without its prefix. */
export function localNameOf(element: XmlElement): string {
  const name = getTagName(element);
  return name.slice(name.indexOf(":") + 1);
}

/**
 * Whether something in `root` could have to be replaced. Most documents have
 * nothing like that. This only looks at local names, which takes much less time
 * than to find the namespace of each element.
 */
function mayReplaceIn(root: XmlElement, replacements: Replacements): boolean {
  const byLocalName = new Map<string, Replacement[]>();
  for (const [name, replacement] of Object.entries(replacements)) {
    const local = name.slice(name.lastIndexOf("}") + 1);
    byLocalName.set(local, [...(byLocalName.get(local) ?? []), replacement]);
  }
  const mayReplace = (element: XmlElement): boolean =>
    byLocalName
      .get(localNameOf(element))
      ?.some((replacement) => replacement.mayReplace?.(element) ?? true) === true ||
    getChildren(element).some((child) => !isXmlText(child) && mayReplace(child));
  return mayReplace(root);
}

/** An adapter whose `parse` replaces elements, by the replacements for the root element. */
export function replacingAdapter(
  adapter: XmlAdapter,
  replacementsFor: (root: XmlElement) => Replacements,
): XmlAdapter {
  return {
    parse: (xml) => {
      const document = adapter.parse(xml);
      const replacements = replacementsFor(document[0]);
      return mayReplaceIn(document[0], replacements)
        ? replaceElements(
            document,
            Object.fromEntries(
              Object.entries(replacements).map(([name, { replace }]) => [name, replace]),
            ),
          )
        : document;
    },
    serialize: (document) => adapter.serialize(document),
  };
}
