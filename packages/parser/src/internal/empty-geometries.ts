/** Leaves out geometries without coordinates where there are more than KML allows. */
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

import type { KmlReadOptions, KmlVersion } from "../types.js";
import { GX_NAMESPACE, kmlNames } from "./namespace.js";
import { localNameOf, type Replacements } from "./replacing-adapter.js";

const GEOMETRIES = ["Point", "LineString", "LinearRing", "Polygon", "MultiGeometry", "Model"];
const TRACKS = ["Track", "MultiTrack"];
const LOCAL_NAMES: ReadonlySet<string> = new Set([...GEOMETRIES, ...TRACKS]);

/** Of no element of KML, so that the parser leaves out what is in it and reports it. */
const LEFT_OUT_NAMESPACE = "urn:kml-ts:empty-geometry";

/** An element that the parser leaves out in the place of `element`, and reports with its path. */
function leftOut(element: XmlElement): XmlElement {
  return createElement(localNameOf(element), { xmlns: LEFT_OUT_NAMESPACE });
}

/** Whether an element has several geometries directly in it, in any namespace. */
function hasSeveralGeometries(element: XmlElement): boolean {
  let count = 0;
  for (const child of getChildren(element)) {
    if (!isXmlText(child) && LOCAL_NAMES.has(localNameOf(child))) {
      count += 1;
    }
  }
  return count > 1;
}

/** Leaves out geometries of a `<Placemark>` that has several: see {@link KmlReadOptions.emptyGeometries}. */
function withoutEmptyGeometries(
  aliases: KmlReadOptions["namespaceAliases"],
  version: KmlVersion,
): XmlReplacement {
  const inKml = (names: readonly string[]) => names.flatMap((name) => kmlNames(name, aliases));
  const inTrackNamespace = (names: readonly string[]) =>
    version === "2.3" ? inKml(names) : names.map((name) => `{${GX_NAMESPACE}}${name}`);
  const geometryNames = new Set([...inKml(GEOMETRIES), ...inTrackNamespace(TRACKS)]);
  const coordinateNames = new Set([...inKml(["coordinates"]), ...inTrackNamespace(["coord"])]);
  const modelNames = new Set(inKml(["Model"]));

  return (placemark, { nameOf }) => {
    const children = getChildren(placemark);
    const geometries = children.filter(
      (child): child is XmlElement => !isXmlText(child) && geometryNames.has(nameOf(child)),
    );
    const [first] = geometries;
    if (first === undefined || geometries.length === 1) {
      return undefined;
    }
    const hasCoordinates = (node: XmlNode): boolean => {
      if (isXmlText(node)) {
        return false;
      }
      const name = nameOf(node);
      // The place of a model is not in coordinates.
      return (
        modelNames.has(name) ||
        (coordinateNames.has(name)
          ? getChildren(node).some((child) => isXmlText(child) && child["#text"].trim() !== "")
          : getChildren(node).some(hasCoordinates))
      );
    };
    const filled = geometries.filter(hasCoordinates);
    const kept = new Set<XmlNode>(filled.length === 0 ? [first] : filled);
    const empty = new Set<XmlNode>(geometries.filter((geometry) => !kept.has(geometry)));
    if (empty.size === 0) {
      return undefined;
    }
    return createElement(
      getTagName(placemark),
      getAttributes(placemark),
      children.map((child) => (!isXmlText(child) && empty.has(child) ? leftOut(child) : child)),
    );
  };
}

/** The replacement of `<Placemark>`, or none when the read options keep empty geometries. */
export function emptyGeometryReplacements(
  { emptyGeometries, namespaceAliases }: KmlReadOptions,
  version: KmlVersion,
): Replacements {
  if (emptyGeometries !== "leaveOut") {
    return {};
  }
  const replacement = {
    replace: withoutEmptyGeometries(namespaceAliases, version),
    mayReplace: hasSeveralGeometries,
  };
  return Object.fromEntries(
    kmlNames("Placemark", namespaceAliases).map((name) => [name, replacement]),
  );
}
