/** Cuts the XML of a KML document into small documents, and parses each. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  splitXml,
  type SplitXmlOptions,
  type XmlAdapter,
  type XmlDocument,
  type XmlElement,
  type XmlInput,
  type XmlSlice,
} from "@xmlez/adapter";

import type { ParseKmlStreamOptions } from "../../stream-types.js";
import type { KmlReadOptions, KmlVersion } from "../../types.js";
import { featureNames } from "../feature-names.js";
import { kmlNames } from "../namespace.js";
import { defaultReadOptions } from "../read-options.js";
import { readOptionsFor, readOptionsForRoot } from "../root-namespace.js";
import { hasSeveralFeatures } from "../several-features.js";
import { versionOf } from "../version.js";

/** A small document, cut from a large one. */
export interface Slice {
  readonly document: XmlDocument;
  /** How many documents and folders, from the outermost, go on from the slice before. */
  readonly depth: number;
  /** How many features directly in `<kml>` ended before the first one of this slice. */
  readonly featuresBefore: number;
  /** Whether several features are directly in the `<kml>` of this slice. */
  readonly hasSeveral: boolean;
}

/** A length that was given as an option. Throws a `RangeError` for one that is none. */
function lengthOf(
  option: "pieceLength" | "maxPieceLength",
  options: ParseKmlStreamOptions | undefined,
  defaultValue: number,
): number {
  const value = options?.[option] ?? defaultValue;
  if (!(value > 0)) {
    throw new RangeError(`${option} has to be more than 0: ${value}`);
  }
  return value;
}

/**
 * Documents and folders can go on in the next slice. All that is in them is
 * read once, and `carry.ts` adds it to the slices after: what `splitXml` repeats
 * would be read, and reported, again for each.
 */
function rolesFor(read: KmlReadOptions): SplitXmlOptions["roleOf"] {
  let containers: ReadonlySet<string> = new Set();
  return ({ name }, parents) => {
    if (parents.length > 0) {
      return containers.has(name) ? "enter" : "part";
    }
    const { namespaceAliases } = readOptionsForRoot(name, read);
    containers = new Set(
      ["Document", "Folder"].flatMap((container) => kmlNames(container, namespaceAliases)),
    );
    return kmlNames("kml", namespaceAliases).includes(name) ? "enter" : "part";
  };
}

function isNamespace(name: string): boolean {
  return name === "xmlns" || name.startsWith("xmlns:");
}

/**
 * `element` and the `depth` first elements in each other in it, without the
 * attributes that were read with an earlier slice, so that none is reported twice.
 */
function withoutReadAttributes(element: XmlElement, depth: number): XmlElement {
  const children = getChildren(element);
  const inner = depth === 0 ? undefined : children.find((child) => !isXmlText(child));
  return createElement(
    getTagName(element),
    Object.fromEntries(
      Object.entries(getAttributes(element)).filter(
        // The version decides how the slice is read.
        ([name]) => isNamespace(name) || name === "version",
      ),
    ),
    children.map((child) =>
      child === inner && !isXmlText(child) ? withoutReadAttributes(child, depth - 1) : child,
    ),
  );
}

/** How many features were directly in `<kml>` before those of `slice`. */
function countBefore({ continued }: XmlSlice, names: ReadonlySet<string>): number {
  let count = 0;
  for (const [name, before] of continued[0]?.before ?? []) {
    count += names.has(name) ? before : 0;
  }
  return count;
}

/**
 * The slices of a KML document, each when it is asked for. It is read as
 * `onlyVersion`, or as the version it says it is.
 */
export async function* slicesOf(
  input: XmlInput,
  adapter: XmlAdapter,
  options: ParseKmlStreamOptions | undefined,
  onlyVersion?: KmlVersion,
): AsyncGenerator<Slice, void, undefined> {
  const read = options?.read ?? defaultReadOptions;
  const slices = splitXml(input, {
    roleOf: rolesFor(read),
    batchSize: lengthOf("pieceLength", options, 65_536),
    maxDocumentSize: lengthOf("maxPieceLength", options, 50_000_000),
  });
  for await (const slice of slices) {
    const document = adapter.parse(slice.xml);
    const [root] = document;
    const { namespaceAliases } = readOptionsFor(document, read);
    const version = onlyVersion ?? versionOf(document);
    const depth = Math.max(slice.continued.length - 1, 0);
    yield {
      document: slice.continued.length === 0 ? document : [withoutReadAttributes(root, depth)],
      depth,
      featuresBefore: countBefore(slice, featureNames(namespaceAliases, version)),
      hasSeveral: hasSeveralFeatures(document, namespaceAliases, version),
    };
  }
}
