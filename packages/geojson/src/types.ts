/** Public types of @kml-ts/geojson. */
import type { KmlDocument } from "@kml-ts/parser";

/** A feature of a parsed document of either version, such as a `Placemark`. */
export type KmlFeature = NonNullable<KmlDocument["kml"]["AbstractFeatureGroup"]>;

/** A `<Style>` of a parsed document of either version. */
export type KmlStyle = Extract<
  NonNullable<KmlFeature["AbstractStyleSelectorGroup"]>[number],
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
  /** `"groundoverlay"` for a `<GroundOverlay>`, whose geometry is the area of its image. */
  readonly "@geometry-type"?: "groundoverlay";
  /** The link to the image of a `<GroundOverlay>`. */
  readonly href?: string;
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

/** The names of the styles that {@link toGeoJson} can write. */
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
}
