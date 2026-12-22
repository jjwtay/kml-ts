/** The style of a KML feature from the properties of a GeoJSON feature. */
import { formatColor } from "@kml-ts/parser";
import type { Feature, Geometry } from "geojson";

import type { StyleName } from "../../types.js";
import { defined } from "../properties.js";
import { number, type Properties, type Reader } from "./taker.js";

type Unit = "fraction" | "pixels" | "insetPixels";

/** A `<Style>` with what both versions of KML have. */
export interface FoundStyle {
  readonly kind: "Style";
  readonly IconStyle?: {
    readonly color?: string;
    readonly scale?: number;
    readonly heading?: number;
    readonly Icon?: { readonly href: string };
    readonly hotSpot?: {
      readonly x: number;
      readonly y: number;
      readonly xunits: Unit;
      readonly yunits: Unit;
    };
  };
  readonly LabelStyle?: { readonly color?: string; readonly scale?: number };
  readonly LineStyle?: { readonly color?: string; readonly width?: number };
  readonly PolyStyle?: {
    readonly color?: string;
    readonly fill?: boolean;
    readonly outline?: boolean;
  };
}

interface Rgb {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

const WHITE: Rgb = { red: 255, green: 255, blue: 255 };

/** The color of simplestyle for lines and polygons without one. */
const GREY: Rgb = { red: 0x55, green: 0x55, blue: 0x55 };

/** The opacity of simplestyle for the fill of polygons without one. */
const FILL_OPACITY = 0.6;

/**
 * KML multiplies the color of an icon with its image, and the image of a
 * placemark without an icon is yellow, which turns blue to black. A color for
 * a marker needs a white one.
 */
const WHITE_MARKER = "https://maps.google.com/mapfiles/kml/paddle/wht-blank.png";

/** The middle of the lower edge, where a marker points. */
const MARKER_TIP = { x: 0.5, y: 0, xunits: "fraction", yunits: "fraction" } as const;

const SIZES: ReadonlyMap<unknown, number> = new Map([
  ["small", 0.5],
  ["medium", 1],
  ["large", 2],
]);

const rgb: Reader<Rgb> = (value) => {
  const digits =
    typeof value === "string" ? /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(value.trim()) : null;
  if (digits?.[1] === undefined) {
    return undefined;
  }
  const hex = digits[1].length === 3 ? digits[1].replaceAll(/./g, "$&$&") : digits[1];
  const byte = (index: number): number => Number.parseInt(hex.slice(index, index + 2), 16);
  return { red: byte(0), green: byte(2), blue: byte(4) };
};

const opacity: Reader<number> = (value) => {
  const result = number(value);
  return result !== undefined && result >= 0 && result <= 1 ? result : undefined;
};

const positive: Reader<number> = (value) => {
  const result = number(value);
  return result !== undefined && result >= 0 ? result : undefined;
};

const link: Reader<string> = (value) =>
  typeof value === "string" && value !== "" ? value : undefined;

const markerSize: Reader<number> = (value) => SIZES.get(value);

const pair: Reader<readonly [number, number]> = (value) => {
  const [x, y, ...more] = Array.isArray(value) ? value.map(number) : [];
  return x === undefined || y === undefined || more.length > 0 ? undefined : [x, y];
};

function isUnit(value: unknown): value is Unit {
  return value === "fraction" || value === "pixels" || value === "insetPixels";
}

const units: Reader<readonly [Unit, Unit]> = (value) => {
  const [x, y]: unknown[] = Array.isArray(value) ? value : [];
  return isUnit(x) && isUnit(y) ? [x, y] : undefined;
};

/** A color of KML, when there is a color or an opacity. */
function colorOf(
  color: Rgb | undefined,
  alpha: number | undefined,
  otherwise: { readonly color: Rgb; readonly alpha: number },
): string | undefined {
  return color === undefined && alpha === undefined
    ? undefined
    : formatColor({ ...(color ?? otherwise.color), alpha: alpha ?? otherwise.alpha });
}

/** `object` without what is `undefined`, or `undefined` when nothing is left. */
function some<T extends object>(object: T) {
  const result = defined(object);
  return Object.keys(result).length === 0 ? undefined : result;
}

function lineAndPolygon(
  properties: Properties,
  geometry: Geometry | null,
  fillOpacity: number,
): Pick<FoundStyle, "LineStyle" | "PolyStyle"> {
  const stroke = properties.take("stroke", rgb);
  const strokeOpacity = properties.take("stroke-opacity", opacity);
  const fill = properties.take("fill", rgb);
  const alpha = properties.take("fill-opacity", opacity);
  // Hidden, and no color to hide: KML can say just that.
  const hidesFill = fill === undefined && alpha === 0;
  const hidesOutline =
    stroke === undefined &&
    strokeOpacity === 0 &&
    (geometry?.type === "Polygon" || geometry?.type === "MultiPolygon");
  return defined({
    LineStyle: some({
      color: hidesOutline ? undefined : colorOf(stroke, strokeOpacity, { color: GREY, alpha: 1 }),
      width: properties.take("stroke-width", positive),
    }),
    PolyStyle: some({
      color: hidesFill ? undefined : colorOf(fill, alpha, { color: GREY, alpha: fillOpacity }),
      fill: hidesFill ? false : undefined,
      outline: hidesOutline ? false : undefined,
    }),
  });
}

function hotSpotOf(properties: Properties) {
  const offset = properties.take("icon-offset", pair);
  if (offset === undefined) {
    return undefined;
  }
  const [x, y] = offset;
  const [xunits, yunits] = properties.take("icon-offset-units", units) ?? ["fraction", "fraction"];
  return { x, y, xunits, yunits };
}

/** The styles of togeojson for icons and labels. */
function iconAndLabel(properties: Properties): Pick<FoundStyle, "IconStyle" | "LabelStyle"> {
  const white = { color: WHITE, alpha: 1 };
  const href = properties.take("icon", link);
  return defined({
    IconStyle: some({
      color: colorOf(
        properties.take("icon-color", rgb),
        properties.take("icon-opacity", opacity),
        white,
      ),
      scale: properties.take("icon-scale", positive),
      heading: properties.take("icon-heading", number),
      Icon: href === undefined ? undefined : { href },
      hotSpot: hotSpotOf(properties),
    }),
    LabelStyle: some({
      color: colorOf(
        properties.take("label-color", rgb),
        properties.take("label-opacity", opacity),
        white,
      ),
      scale: properties.take("label-scale", positive),
    }),
  });
}

/** `icon` with what the marker of simplestyle says and it does not. */
function withMarker(
  properties: Properties,
  markerIcon: string,
  icon: FoundStyle["IconStyle"] = {},
): FoundStyle["IconStyle"] {
  const color = icon.color === undefined ? properties.take("marker-color", rgb) : undefined;
  const scale = icon.scale ?? properties.take("marker-size", markerSize);
  return some({
    ...(color !== undefined && icon.Icon === undefined
      ? { Icon: { href: markerIcon }, hotSpot: MARKER_TIP }
      : {}),
    ...icon,
    color: color === undefined ? icon.color : formatColor({ ...color, alpha: 1 }),
    scale,
  });
}

/**
 * Uses the style properties of `format`, or of both, in `properties`. Where
 * both say the same thing togeojson is used, which says it more exactly.
 */
export function takeStyle(
  properties: Properties,
  { geometry }: Feature<Geometry | null>,
  format: StyleName | "detect",
  markerIcon = WHITE_MARKER,
): { readonly style: FoundStyle | undefined; readonly styleUrl: string | undefined } {
  const lines = lineAndPolygon(properties, geometry, format === "togeojson" ? 1 : FILL_OPACITY);
  const { IconStyle: icon, LabelStyle } = format === "simplestyle" ? {} : iconAndLabel(properties);
  const IconStyle = format === "togeojson" ? icon : withMarker(properties, markerIcon, icon);
  const found = some({ IconStyle, LabelStyle, ...lines });
  const styleUrl = format === "simplestyle" ? undefined : properties.take("styleUrl", link);
  return {
    style: found === undefined ? undefined : { kind: "Style", ...found },
    // A link in the same file leads to a style that is not here. Its values are in the properties.
    styleUrl: styleUrl?.startsWith("#") === true ? undefined : styleUrl,
  };
}
