/** Public types of @kml-ts/geojson. */
import type { CoordinatesError, KmlDocument, KmlVersion } from "@kml-ts/parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";

/** A feature of a parsed document of either version, such as a `Placemark`. */
export type KmlFeature = NonNullable<KmlDocument["kml"]["AbstractFeatureGroup"]>;

/** A feature of a document of one version. */
export type FeatureOf<Version extends KmlVersion> = NonNullable<
  Extract<KmlDocument, { readonly version: Version }>["kml"]["AbstractFeatureGroup"]
>;

/** A `<Style>` of a document of a version, or of either. */
export type KmlStyle<Version extends KmlVersion = KmlVersion> = Extract<
  NonNullable<FeatureOf<Version>["AbstractStyleSelectorGroup"]>[number],
  { readonly kind: "Style" }
>;

/**
 * The properties a GeoJSON feature has from its KML, styles aside. Only those
 * the KML has are there. The `<ExtendedData>` of the feature is beside them,
 * under its own names: text, or a number or boolean where a `<Schema>` says so.
 */
export interface KmlProperties {
  readonly name?: string;
  /** Text or HTML, as in the KML. */
  readonly description?: string;
  readonly address?: string;
  readonly phoneNumber?: string;
  readonly visibility?: boolean;
  readonly open?: boolean;
  /** The time of a `<TimeStamp>`. */
  readonly timestamp?: string;
  /** The time of a `<TimeSpan>`. */
  readonly timespan?: { readonly begin?: string; readonly end?: string };
  /**
   * The time of each position of a track. For a geometry of several parts, a
   * list for each part, which is empty for a part that is not a track.
   */
  readonly coordinateProperties?: {
    readonly times: readonly string[] | readonly (readonly string[])[];
  };
  /**
   * `"groundoverlay"` for a `<GroundOverlay>`, whose geometry is the area of
   * its image, and `"networklink"` for a `<NetworkLink>`, which has none.
   */
  readonly "@geometry-type"?: "groundoverlay" | "networklink";
  /** The link to the image of a `<GroundOverlay>`, or to the file of a `<NetworkLink>`. */
  readonly href?: string;
  /**
   * The names of the folders the feature is in, from the outermost. One
   * without a name is `""`. Not there for a feature in no folder.
   */
  readonly folders?: readonly string[];
  readonly [data: string]: unknown;
}

/** Style properties with the names that `@tmcw/togeojson` uses. */
export interface TogeojsonStyleProperties {
  /** The `styleUrl` of the feature. The style it links to is in the other properties already. */
  readonly styleUrl?: string;
  /** The color of lines, as `#rrggbb`. */
  readonly stroke?: string;
  readonly "stroke-opacity"?: number;
  readonly "stroke-width"?: number;
  /** The color of polygons, as `#rrggbb`. */
  readonly fill?: string;
  readonly "fill-opacity"?: number;
  /** The link to the icon, as in the KML. In a KMZ it can be a file of the archive. */
  readonly icon?: string;
  /** The color the icon is multiplied with, as `#rrggbb`. */
  readonly "icon-color"?: string;
  readonly "icon-opacity"?: number;
  readonly "icon-scale"?: number;
  /** Degrees clockwise from north. */
  readonly "icon-heading"?: number;
  /** The point of the icon that is at the position, from its lower left corner. */
  readonly "icon-offset"?: readonly [x: number, y: number];
  readonly "icon-offset-units"?: readonly [x: string, y: string];
  readonly "label-color"?: string;
  readonly "label-opacity"?: number;
  readonly "label-scale"?: number;
}

/**
 * Style properties of the
 * [simplestyle specification](https://github.com/mapbox/simplestyle-spec). It
 * has no place for the image of an icon or for labels.
 */
export interface SimplestyleProperties {
  /** The name of the feature. */
  readonly title?: string;
  /** The color of lines, as `#rrggbb`. */
  readonly stroke?: string;
  readonly "stroke-opacity"?: number;
  readonly "stroke-width"?: number;
  /** The color of polygons, as `#rrggbb`. */
  readonly fill?: string;
  readonly "fill-opacity"?: number;
  readonly "marker-color"?: string;
  readonly "marker-size"?: "small" | "medium" | "large";
}

/** The names of the styles that {@link toGeoJson} can write and {@link fromGeoJson} can read. */
export type StyleName = "togeojson" | "simplestyle";

/**
 * Gives the style properties of a GeoJSON feature.
 *
 * @param style - The style of the KML feature, with the shared style it links to resolved.
 * @param feature - The KML feature.
 * @returns The properties to add, or `undefined` for none.
 */
export type StyleFunction<Properties extends object = object> = (
  style: KmlStyle,
  feature: KmlFeature,
) => Properties | undefined;

/** What {@link toGeoJson} left out, for the option `onReport`. */
export interface ToGeoJsonReport {
  /** The KML feature with the geometry that was left out. */
  readonly feature: KmlFeature;
  /** Why it was. Its message has what is not a position. */
  readonly error: CoordinatesError;
}

/** Options of {@link toGeoJson}. */
export interface ToGeoJsonOptions {
  /**
   * How styles are written into the properties of the features: with the names
   * of `@tmcw/togeojson` or of simplestyle, by a function of your own, or not
   * at all with `false`.
   *
   * @defaultValue `"togeojson"`
   */
  readonly style?: StyleName | StyleFunction | false;
  /**
   * Whether a feature in a `<Folder>` has the names of its folders in the
   * property `folders`, such as `["Trip", "Day 1"]`. A text is another name
   * for that property. It wins over data with the same name.
   *
   * @defaultValue `true`
   */
  readonly folders?: boolean | string;
  /**
   * Whether there is a feature for each `<NetworkLink>`: one with the geometry
   * `null`, `"@geometry-type": "networklink"` and the link in `href`. The file
   * it links to is loaded only with a `fetcher`; see {@link FetchingToGeoJsonOptions}.
   *
   * @defaultValue `false`
   */
  readonly networkLinks?: boolean;
  /**
   * What happens with a geometry whose coordinates are not finite numbers. `"throw"`
   * throws the `CoordinatesError` of `@kml-ts/parser`. `"ignore"` leaves out
   * that geometry without a sign, and `"report"` leaves it out and calls
   * `onReport`. With both the feature stays, with the geometry `null` or the
   * other parts of its `<MultiGeometry>`.
   *
   * @defaultValue `"report"` when there is an `onReport`, and else `"ignore"`
   */
  readonly errors?: "ignore" | "report" | "throw";
  /**
   * Is called for each geometry that is left out. `errors: "report"` needs it,
   * and with `errors: "ignore"` it is a `TypeError`, since it would not be called.
   * An error that it throws stops the conversion.
   */
  readonly onReport?: (report: ToGeoJsonReport) => void;
}

/**
 * Loads the file that a `<NetworkLink>` links to.
 *
 * It decides how, and what is allowed: a document can link to any address, so
 * a program on a server should check it first.
 *
 * @param url - The address, resolved from the file that the link is in.
 * @returns The document, as `parseKml` of `@kml-ts/parser` gives it, or
 * `undefined` to skip the link.
 */
export type NetworkLinkFetcher = (url: string) => Promise<KmlDocument | undefined>;

/**
 * Options of {@link toGeoJson} to have the features of linked files too. They
 * come after the feature of their link, in a folder with its name.
 */
export interface FetchingToGeoJsonOptions extends ToGeoJsonOptions {
  readonly networkLinks: true;
  /**
   * Loads a linked file. It is called once for each address, and at the same
   * time for all links of a file. A file that links back to itself, also by
   * way of others, is not loaded again there.
   */
  readonly fetcher: NetworkLinkFetcher;
  /**
   * The address that the document came from, such as
   * `"https://example.com/maps/main.kml"`, to resolve relative links. Without
   * it the fetcher gets a relative link of the document as it is.
   */
  readonly baseUrl?: string;
  /**
   * How far links in linked files are followed. With `1` only the links of the
   * document itself are.
   *
   * @defaultValue `3`
   */
  readonly maxLinkDepth?: number;
}

/** The GeoJSON that {@link fromGeoJson} takes. */
export type GeoJsonInput = FeatureCollection<Geometry | null> | Feature<Geometry | null> | Geometry;

/**
 * Reads the style of a KML feature from a GeoJSON feature.
 *
 * @param properties - The properties of the feature, empty when it has none.
 * @param feature - The GeoJSON feature.
 * @returns The style, and in `used` the names of the properties that were only
 * for the style: all others are kept as data. `undefined` to have the style
 * detected, as without a function.
 */
export type StyleReader<Version extends KmlVersion = "2.2"> = (
  properties: Readonly<Record<string, unknown>>,
  feature: Feature<Geometry | null>,
) =>
  | { readonly style?: KmlStyle<Version> | undefined; readonly used?: readonly string[] }
  | undefined;

/** Options of {@link fromGeoJson}. */
export interface FromGeoJsonOptions<Version extends KmlVersion = "2.2"> {
  /**
   * The version of KML to give: `"2.2"`, with `gx`, or `"2.3"`.
   *
   * @defaultValue `"2.2"`
   */
  readonly version?: Version;
  /**
   * Which properties are styles. `"detect"` looks at each property by itself
   * and knows the names of togeojson and of simplestyle; where a feature has
   * both for one thing, that of togeojson is used and the other kept as data.
   * It can also be one of the two, a function of your own, or `false` to keep
   * all properties as data.
   *
   * @defaultValue `"detect"`
   */
  readonly style?: StyleName | "detect" | StyleReader<Version> | false;
  /**
   * The link to the image for a `marker-color` of simplestyle on a feature
   * without an `icon`. KML multiplies the color with the image, so a white one
   * shows it as it is. The middle of its lower edge is put at the position. In
   * a KMZ it can be a file of the archive, such as `"files/pin.png"`.
   *
   * @defaultValue `"https://maps.google.com/mapfiles/kml/paddle/wht-blank.png"`
   */
  readonly markerIcon?: string;
  /**
   * Whether features are put in folders, by the names in their property
   * `folders`, as {@link toGeoJson} gives them. A text is another name for
   * that property. With `false` it is kept as data.
   *
   * @defaultValue `true`
   */
  readonly folders?: boolean | string;
}
