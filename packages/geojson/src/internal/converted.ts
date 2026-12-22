/** The features of one document as GeoJSON. */
import { featuresOf, styleResolver, type KmlDocument } from "@kml-ts/parser";
import type { Feature, Geometry } from "geojson";

import type { KmlFeature, KmlProperties, StyleFunction, ToGeoJsonOptions } from "../types.js";
import { errorHandler, unlessBad } from "./errors.js";
import { dataEntries, schemasOf } from "./extended-data.js";
import { folderProperty } from "./folders.js";
import { geometryOf, partsOf } from "./geometry.js";
import { areaOf } from "./ground-overlay.js";
import { linkOf, ownProperties, timesOf } from "./properties.js";
import { simplestyle } from "./style/simplestyle.js";
import { togeojsonStyle } from "./style/togeojson.js";

type ConvertedFeature = Extract<
  KmlFeature,
  { readonly kind: "Placemark" | "GroundOverlay" | "NetworkLink" }
>;

function isConverted(feature: KmlFeature, networkLinks: boolean): feature is ConvertedFeature {
  return (
    feature.kind === "Placemark" ||
    feature.kind === "GroundOverlay" ||
    (networkLinks && feature.kind === "NetworkLink")
  );
}

/** The names of the folders in `parents`. */
function folderNames(parents: readonly KmlFeature[]): string[] {
  return parents.filter(({ kind }) => kind === "Folder").map(({ name }) => name ?? "");
}

function styleFunction(style: ToGeoJsonOptions["style"]): StyleFunction {
  if (typeof style === "function") {
    return style;
  }
  if (style === false) {
    return () => undefined;
  }
  return style === "simplestyle" ? simplestyle : togeojsonStyle;
}

/** A feature, and what its link says when it is a `<NetworkLink>`. */
export interface Converted {
  readonly feature: Feature<Geometry | null, KmlProperties>;
  readonly link: { readonly href: string; readonly folders: readonly string[] } | undefined;
}

/**
 * Converts the features of `document`, in document order.
 *
 * @param outside - The names of the folders that the whole document is in.
 */
export function convertedFeatures(
  document: KmlDocument,
  options: ToGeoJsonOptions,
  outside: readonly string[] = [],
): Converted[] {
  const onErrorOf = errorHandler(options);
  const styleOf = styleResolver(document);
  const styleProperties = styleFunction(options.style);
  const schemas = schemasOf(document);
  const folderKey = folderProperty(options.folders);

  const converted = (feature: ConvertedFeature, folders: readonly string[]): Converted => {
    const onError = onErrorOf(feature);
    const parts =
      feature.kind === "Placemark" ? partsOf(feature.AbstractGeometryGroup, onError) : [];
    // What KML and the style say wins over data that has the same name.
    const properties: KmlProperties = Object.fromEntries([
      ...dataEntries(feature, schemas),
      ...Object.entries(styleProperties(styleOf(feature).style, feature) ?? {}),
      ...Object.entries({ ...ownProperties(feature), ...timesOf(parts) }),
      ...(folderKey === undefined || folders.length === 0 ? [] : [[folderKey, folders]]),
    ]);
    const href = feature.kind === "NetworkLink" ? linkOf(feature)?.trim() : undefined;
    return {
      feature: {
        type: "Feature",
        ...(feature.id === undefined ? {} : { id: feature.id }),
        geometry:
          feature.kind === "GroundOverlay"
            ? unlessBad(() => areaOf(feature), null, onError)
            : geometryOf(parts),
        properties,
      },
      link:
        href === undefined || href === ""
          ? undefined
          : { href, folders: [...folders, feature.name ?? ""] },
    };
  };

  return [...featuresOf(document)].flatMap(({ feature, parents }) =>
    isConverted(feature, options.networkLinks === true)
      ? [converted(feature, [...outside, ...folderNames(parents)])]
      : [],
  );
}
