/** Reads all of the holes of a polygon that has several in one `<innerBoundaryIs>`. */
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

import type { KmlReadOptions } from "../types.js";
import { kmlNames } from "./namespace.js";
import { localNameOf, type Replacements } from "./replacing-adapter.js";

const childElements = (element: XmlElement): readonly XmlElement[] =>
  getChildren(element).filter((child): child is XmlElement => !isXmlText(child));

/** Whether a polygon has a boundary with several rings, in any namespace. */
function hasSeveralHoles(polygon: XmlElement): boolean {
  return childElements(polygon).some(
    (child) =>
      localNameOf(child) === "innerBoundaryIs" &&
      childElements(child).filter((ring) => localNameOf(ring) === "LinearRing").length > 1,
  );
}

/** Gives each ring an `<innerBoundaryIs>` of its own: see {@link KmlReadOptions.severalHoles}. */
function withSplitHoles(aliases: KmlReadOptions["namespaceAliases"]): XmlReplacement {
  const boundaryNames = new Set(kmlNames("innerBoundaryIs", aliases));
  const ringNames = new Set(kmlNames("LinearRing", aliases));

  return (polygon, { nameOf }) => {
    let isChanged = false;
    const split = (node: XmlNode): readonly XmlNode[] => {
      if (isXmlText(node) || !boundaryNames.has(nameOf(node))) {
        return [node];
      }
      const children = getChildren(node);
      const [, ...more] = children.filter(
        (child) => !isXmlText(child) && ringNames.has(nameOf(child)),
      );
      if (more.length === 0) {
        return [node];
      }
      isChanged = true;
      // The attributes can have the declarations of the namespaces that the rings need.
      const boundary = (content: readonly XmlNode[]): XmlElement =>
        createElement(getTagName(node), getAttributes(node), [...content]);
      const others = new Set(more);
      return [
        boundary(children.filter((child) => !others.has(child))),
        ...more.map((ring) => boundary([ring])),
      ];
    };
    const children = getChildren(polygon).flatMap(split);
    return isChanged
      ? createElement(getTagName(polygon), getAttributes(polygon), children)
      : undefined;
  };
}

/** The replacement of `<Polygon>`, or none when the read options only read valid holes. */
export function severalHoleReplacements({
  severalHoles,
  namespaceAliases,
}: KmlReadOptions): Replacements {
  if (severalHoles !== "split") {
    return {};
  }
  const replacement = { replace: withSplitHoles(namespaceAliases), mayReplace: hasSeveralHoles };
  return Object.fromEntries(
    kmlNames("Polygon", namespaceAliases).map((name) => [name, replacement]),
  );
}
