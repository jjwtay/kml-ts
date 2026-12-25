/** Reads tracks of KML 2.2 that are in the namespace of KML, and not in that of `gx`. */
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

const TRACKS = ["Track", "MultiTrack"];

/** What is in the namespace of `gx` in a track. */
const CONTENT = ["coord", "angles", "interpolate"];

/** A prefix that a document does not have for something else, as it can have `gx`. */
const PREFIX = "kml-ts-gx";

const gxName = (name: string) => `{${GX_NAMESPACE}}${name}`;

/** The element with the prefix for `gx`. */
function inGx(element: XmlElement): XmlElement {
  const name = getTagName(element);
  return createElement(
    `${PREFIX}:${name.slice(name.indexOf(":") + 1)}`,
    getAttributes(element),
    getChildren(element),
  );
}

/** Puts a track and what is directly in it in the namespace of `gx`: see {@link KmlReadOptions.tracks}. */
function trackInGx(aliases: KmlReadOptions["namespaceAliases"]): XmlReplacement {
  const trackNames = new Set(TRACKS.flatMap((name) => kmlNames(name, aliases)));
  const contentNames = new Set(CONTENT.flatMap((name) => kmlNames(name, aliases)));
  // Something else can have the name of a track, such as an element in <ExtendedData>.
  const signs = new Set([
    ...kmlNames("when", aliases),
    ...kmlNames("coord", aliases),
    ...["coord", ...TRACKS].map(gxName),
  ]);

  return (element, { nameOf }) => {
    const children = getChildren(element).map((node) => ({
      node,
      name: isXmlText(node) ? undefined : nameOf(node),
    }));
    const has = (names: ReadonlySet<string>) =>
      children.some(({ name }) => name !== undefined && names.has(name));
    const isMisplaced = trackNames.has(nameOf(element));
    if (!has(isMisplaced ? signs : contentNames)) {
      return undefined;
    }
    const track = isMisplaced ? inGx(element) : element;
    return createElement(
      getTagName(track),
      { ...getAttributes(track), [`xmlns:${PREFIX}`]: GX_NAMESPACE },
      children.map(({ node, name }) =>
        !isXmlText(node) && name !== undefined && contentNames.has(name) ? inGx(node) : node,
      ),
    );
  };
}

/** The replacement of tracks, or none when the read options only read those of `gx`. */
export function misplacedTrackReplacements({
  tracks,
  namespaceAliases,
}: KmlReadOptions): Replacements {
  if (tracks !== "anyNamespace") {
    return {};
  }
  const replacement = { replace: trackInGx(namespaceAliases) };
  const names = TRACKS.flatMap((name) => [gxName(name), ...kmlNames(name, namespaceAliases)]);
  return Object.fromEntries(names.map((name) => [name, replacement]));
}
