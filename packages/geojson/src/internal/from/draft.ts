/** What both versions of KML have of the features, before a version gives them their elements. */
import type { Feature, Geometry } from "geojson";

import type { FromGeoJsonOptions, GeoJsonInput } from "../../types.js";
import { folderProperty } from "../folders.js";
import { extendedDataOf, schemaFor, type ExtendedData, type Schema } from "./extended-data.js";
import { shapeOf, type Shape, type TrackMaker } from "./geometry.js";
import { folderNames } from "./folders.js";
import { takeNetworkLink, takeOverlay, type NetworkLink, type Overlay } from "./overlay.js";
import { takeOwnProperties, type OwnProperties } from "./own-properties.js";
import { takeStyle, type FoundStyle } from "./style.js";
import { Properties } from "./taker.js";
import { takeTrack } from "./times.js";

/** What a feature has in both versions under the same names. */
interface Common<Style> extends OwnProperties {
  readonly id?: string;
  readonly styleUrl?: string;
  readonly AbstractStyleSelectorGroup?: readonly (Style | FoundStyle)[];
}

export interface Draft<Style, Track> {
  readonly common: Common<Style>;
  readonly shape: Shape<Track> | undefined;
  readonly overlay: Overlay | undefined;
  readonly link: NetworkLink | undefined;
  /** The names of the folders it is in, from the outermost. */
  readonly folders: readonly string[];
  readonly data: ExtendedData | undefined;
}

export interface Drafts<Style, Track> {
  readonly schema: Schema | undefined;
  readonly drafts: readonly Draft<Style, Track>[];
}

/** A style option whose function gives a `Style`. */
type StyleOption<Style> =
  | Exclude<FromGeoJsonOptions["style"], (...args: never) => unknown>
  | ((
      properties: Readonly<Record<string, unknown>>,
      feature: Feature<Geometry | null>,
    ) => { readonly style?: Style | undefined; readonly used?: readonly string[] } | undefined);

/** The options that both versions have. */
interface DraftOptions<Style> {
  readonly style?: StyleOption<Style>;
  readonly markerIcon?: string;
  readonly folders?: boolean | string;
}

function featuresOf(geojson: GeoJsonInput): readonly Feature<Geometry | null>[] {
  switch (geojson.type) {
    case "FeatureCollection":
      return geojson.features;
    case "Feature":
      return [geojson];
    default:
      return [{ type: "Feature", geometry: geojson, properties: {} }];
  }
}

function styleOf<Style>(
  properties: Properties,
  feature: Feature<Geometry | null>,
  { style: option, markerIcon }: DraftOptions<Style>,
): { readonly style?: Style | FoundStyle | undefined; readonly styleUrl?: string | undefined } {
  if (option === false) {
    return {};
  }
  if (typeof option !== "function") {
    return takeStyle(properties, feature, option ?? "detect", markerIcon);
  }
  const own = option(feature.properties ?? {}, feature);
  if (own === undefined) {
    return takeStyle(properties, feature, "detect", markerIcon);
  }
  properties.drop(own.used ?? []);
  return { style: own.style };
}

/** The features of `geojson`, with the tracks of a version. */
export function draftsOf<Style, Track>(
  geojson: GeoJsonInput,
  options: DraftOptions<Style>,
  maker: TrackMaker<Track>,
): Drafts<Style, Track> {
  const folderKey = folderProperty(options.folders);
  const read = featuresOf(geojson).map((feature) => {
    const properties = new Properties(feature.properties);
    const folders = folderKey === undefined ? undefined : properties.take(folderKey, folderNames);
    const { style, styleUrl } = styleOf(properties, feature, options);
    const overlay = takeOverlay(properties, feature.geometry);
    const link = takeNetworkLink(properties, feature.geometry);
    const common: Common<Style> = {
      ...(feature.id === undefined ? {} : { id: String(feature.id) }),
      ...takeOwnProperties(properties),
      ...(styleUrl === undefined ? {} : { styleUrl }),
      ...(style === undefined ? {} : { AbstractStyleSelectorGroup: [style] }),
    };
    const shape =
      overlay === undefined
        ? (takeTrack(properties, feature.geometry, maker) ?? shapeOf(feature.geometry))
        : undefined;
    return { common, overlay, link, folders: folders ?? [], shape, left: properties.left() };
  });
  const schema = schemaFor(
    read.map(({ left }) => left),
    new Set(read.flatMap(({ common: { id } }) => (id === undefined ? [] : [id]))),
  );
  const fields = new Set(schema?.SimpleField.map(({ name }) => name));
  return {
    schema,
    drafts: read.map(({ left, ...draft }) => ({
      ...draft,
      data: extendedDataOf(left, fields, schema),
    })),
  };
}
