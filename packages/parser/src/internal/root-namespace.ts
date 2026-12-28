/** Reads a `<kml>` in a namespace that is not known as KML. */
import { getAttributes, getTagName, type XmlDocument } from "@xmlez/adapter";

import type { KmlReadOptions } from "../types.js";
import { GX_NAMESPACE, KML_NAMESPACE } from "./namespace.js";

/**
 * The read options for a document whose root element is `name`, written
 * `{namespace}name`, or `name` when it is in no namespace: `read`, with the
 * namespace of a `<kml>` as one more alias when it is not known. See
 * {@link KmlReadOptions.unknownRootNamespace}.
 */
export function readOptionsForRoot(name: string, read: KmlReadOptions): KmlReadOptions {
  const end = name.lastIndexOf("}");
  const namespace = name.slice(1, Math.max(end, 1));
  const aliases = read.namespaceAliases ?? {};
  return read.unknownRootNamespace !== "kml" ||
    name.slice(end + 1) !== "kml" ||
    namespace === KML_NAMESPACE ||
    // Read as KML, the elements of gx in the document would be lost.
    namespace === GX_NAMESPACE ||
    Object.hasOwn(aliases, namespace)
    ? read
    : { ...read, namespaceAliases: { ...aliases, [namespace]: KML_NAMESPACE } };
}

/** The read options for a parsed document: see {@link readOptionsForRoot}. */
export function readOptionsFor([root]: XmlDocument, read: KmlReadOptions): KmlReadOptions {
  const name = getTagName(root);
  const colon = name.indexOf(":");
  const declaration = colon === -1 ? "xmlns" : `xmlns:${name.slice(0, colon)}`;
  const namespace = getAttributes(root)[declaration] ?? "";
  // A prefix that is not declared is an error, and not the same as no namespace.
  return colon !== -1 && namespace === ""
    ? read
    : readOptionsForRoot(namespace === "" ? name : `{${namespace}}${name.slice(colon + 1)}`, read);
}
