/**
 * XML as a tree that says what the document means and not how it is written:
 * elements and attributes are named by namespace instead of prefix, namespace
 * declarations are left out, and whitespace is collapsed. Two KML documents
 * with equal trees are the same KML.
 */
import {
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlAdapter,
  type XmlElement,
} from "@xmlez/adapter";

/** An element of a {@link kmlTree}; its text is among its children. */
export interface KmlTreeElement {
  /** `{namespace}local`, or `local` for an element in no namespace. */
  readonly name: string;
  /** By `{namespace}local`, or `local` for an unprefixed attribute. Without namespace declarations. */
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly (KmlTreeElement | string)[];
}

/** Prefixes in scope, with `""` for the default namespace. */
type Scope = Readonly<Record<string, string>>;

const XML_SCOPE: Scope = { xml: "http://www.w3.org/XML/1998/namespace" };

function isDeclaration(attribute: string): boolean {
  return attribute === "xmlns" || attribute.startsWith("xmlns:");
}

function scopeOf(attributes: Readonly<Record<string, string>>, outer: Scope): Scope {
  const declared = Object.entries(attributes)
    .filter(([name]) => isDeclaration(name))
    .map(([name, namespace]) => [name === "xmlns" ? "" : name.slice("xmlns:".length), namespace]);
  return { ...outer, ...Object.fromEntries(declared) };
}

/** An unprefixed element is in the default namespace; an unprefixed attribute is in none. */
function qualified(name: string, scope: Scope, kind: "element" | "attribute"): string {
  const colon = name.indexOf(":");
  const prefix = colon === -1 ? "" : name.slice(0, colon);
  if (prefix === "" && kind === "attribute") {
    return name;
  }
  const namespace = scope[prefix];
  if (namespace === undefined && prefix !== "") {
    throw new Error(`The prefix "${prefix}" is not declared for ${kind} "${name}"`);
  }
  const local = name.slice(colon + 1);
  return namespace === undefined || namespace === "" ? local : `{${namespace}}${local}`;
}

function treeOf(element: XmlElement, outer: Scope): KmlTreeElement {
  const attributes = getAttributes(element);
  const scope = scopeOf(attributes, outer);
  const children = getChildren(element).flatMap((child): (KmlTreeElement | string)[] => {
    if (!isXmlText(child)) {
      return [treeOf(child, scope)];
    }
    const text = child["#text"].replace(/\s+/g, " ").trim();
    return text === "" ? [] : [text];
  });
  return {
    name: qualified(getTagName(element), scope, "element"),
    attributes: Object.fromEntries(
      Object.entries(attributes)
        .filter(([name]) => !isDeclaration(name))
        .map(([name, value]) => [qualified(name, scope, "attribute"), value]),
    ),
    children,
  };
}

/**
 * The tree of an XML document.
 *
 * @throws When an element or attribute uses a prefix that is not declared.
 */
export function kmlTree(xml: string, adapter: XmlAdapter): KmlTreeElement {
  return treeOf(adapter.parse(xml)[0], XML_SCOPE);
}
