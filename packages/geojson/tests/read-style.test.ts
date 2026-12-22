import type { KmlDocument } from "@kml-ts/parser";
import type { Feature, GeoJsonProperties } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import { fromGeoJson, toGeoJson, type FromGeoJsonOptions, type KmlStyle } from "../src/index.js";
import { kml } from "./helpers.js";

const feature = (properties: GeoJsonProperties): Feature => ({
  type: "Feature",
  geometry: { type: "Point", coordinates: [1, 2] },
  properties,
});

function placemarkOf({ kml: { AbstractFeatureGroup: root } }: KmlDocument) {
  const child = root?.kind === "Document" ? root.AbstractFeatureGroup?.[0] : undefined;
  return child?.kind === "Placemark" ? child : undefined;
}

/** The style and the data that a feature with `properties` gets. */
function read(properties: GeoJsonProperties, options?: FromGeoJsonOptions<"2.2">) {
  const document = fromGeoJson(feature(properties), options);
  const style = placemarkOf(document)?.AbstractStyleSelectorGroup?.[0];
  return { style, data: toGeoJson(document, { style: false }).features[0]?.properties };
}

const linkOf = (styleUrl: string) => placemarkOf(fromGeoJson(feature({ styleUrl })))?.styleUrl;

/** The style that a feature gets with an image for its marker. */
const iconOf = (properties: GeoJsonProperties, options?: FromGeoJsonOptions<"2.2">) =>
  read(properties, { ...options, markerIcon: "files/pin.png" }).style;

describe("detecting styles", () => {
  it("reads the names that both formats have", () => {
    expect(
      read({
        stroke: "#f00",
        "stroke-opacity": 0.5,
        "stroke-width": 3,
        fill: "00FF00",
        "fill-opacity": 1,
      }),
    ).toEqual({
      style: {
        kind: "Style",
        LineStyle: { color: "800000ff", width: 3 },
        PolyStyle: { color: "ff00ff00" },
      },
      data: {},
    });
  });

  it("reads the names of togeojson", () => {
    const properties = {
      icon: "a.png",
      "icon-color": "#0000ff",
      "icon-opacity": 1,
      "icon-scale": 2,
      "icon-heading": 90,
      "icon-offset": [0.5, 1],
      "icon-offset-units": ["fraction", "pixels"],
      "label-color": "#ffffff",
      "label-opacity": 0,
      "label-scale": 0.5,
    };
    expect(read(properties)).toEqual({
      style: {
        kind: "Style",
        IconStyle: {
          color: "ffff0000",
          scale: 2,
          heading: 90,
          Icon: { href: "a.png" },
          hotSpot: { x: 0.5, y: 1, xunits: "fraction", yunits: "pixels" },
        },
        LabelStyle: { color: "00ffffff", scale: 0.5 },
      },
      data: {},
    });
  });

  it("gives a simplestyle marker a white icon, which its color can tint", () => {
    const { style, data } = read({ "marker-color": "#0000ff", "marker-size": "large" });
    expect(style).toEqual({
      kind: "Style",
      IconStyle: {
        color: "ffff0000",
        scale: 2,
        Icon: { href: "https://maps.google.com/mapfiles/kml/paddle/wht-blank.png" },
        hotSpot: { x: 0.5, y: 0, xunits: "fraction", yunits: "fraction" },
      },
    });
    expect(data).toEqual({});
  });

  it("can have another image for the marker, such as one in a KMZ", () => {
    const marker = { "marker-color": "#0000ff" };
    const expected = {
      kind: "Style",
      IconStyle: {
        color: "ffff0000",
        Icon: { href: "files/pin.png" },
        hotSpot: { x: 0.5, y: 0, xunits: "fraction", yunits: "fraction" },
      },
    };
    expect(iconOf(marker)).toEqual(expected);
    expect(iconOf(marker, { style: "simplestyle" })).toEqual(expected);
    expect(iconOf(marker, { style: () => undefined })).toEqual(expected);
    // Only for a marker that has no icon of its own.
    expect(iconOf({ ...marker, icon: "a.png" })).toMatchObject({
      IconStyle: { Icon: { href: "a.png" } },
    });
    expect(iconOf({ stroke: "#fff" })).not.toHaveProperty("IconStyle");
  });

  it("has the image of the marker in KML 2.3 too", () => {
    const document = fromGeoJson(feature({ "marker-color": "#0000ff" }), {
      version: "2.3",
      markerIcon: "files/pin.png",
    });
    expect(placemarkOf(document)?.AbstractStyleSelectorGroup?.[0]).toMatchObject({
      IconStyle: { Icon: { href: "files/pin.png" } },
    });
  });

  it("has the opacity of simplestyle for a color without one", () => {
    expect(read({ fill: "#fff", stroke: "#fff" }).style).toEqual({
      kind: "Style",
      LineStyle: { color: "ffffffff" },
      PolyStyle: { color: "99ffffff" },
    });
  });

  it("reads a hidden fill without a color", () => {
    expect(read({ "fill-opacity": 0 }).style).toEqual({
      kind: "Style",
      PolyStyle: { fill: false },
    });
  });

  it("detects each property by itself, and prefers the names of togeojson", () => {
    const mixed = {
      "icon-scale": 3,
      "marker-size": "small",
      "marker-color": "#ff0000",
      "marker-symbol": "bus",
      icon: "a.png",
    };
    expect(read(mixed)).toEqual({
      style: {
        kind: "Style",
        IconStyle: { color: "ff0000ff", scale: 3, Icon: { href: "a.png" } },
      },
      // What was not used is not lost.
      data: { "marker-size": "small", "marker-symbol": "bus" },
    });
  });

  it("keeps a value that is not a style as data", () => {
    const data = { fill: "yes", "stroke-width": "wide", "stroke-opacity": 2, icon: 5 };
    expect(read(data)).toEqual({ style: undefined, data });
  });

  it("reads numbers that are written as text", () => {
    expect(read({ "stroke-width": "2" }).style).toMatchObject({ LineStyle: { width: 2 } });
  });

  it("has no style without any of the names", () => {
    expect(read({ a: 1 })).toEqual({ style: undefined, data: { a: 1 } });
  });

  it("keeps a link to a style in another file, but not in the file that is gone", () => {
    expect(linkOf("styles.kml#a")).toBe("styles.kml#a");
    expect(linkOf("#a")).toBeUndefined();
  });
});

describe("the option style", () => {
  const properties = { "icon-scale": 3, "marker-size": "small", stroke: "#fff" };

  it("can name one format, and keeps the names of the other as data", () => {
    expect(read(properties, { style: "simplestyle" })).toMatchObject({
      style: { IconStyle: { scale: 0.5 } },
      data: { "icon-scale": 3 },
    });
    expect(read(properties, { style: "togeojson" })).toMatchObject({
      style: { IconStyle: { scale: 3 } },
      data: { "marker-size": "small" },
    });
  });

  it("can be false, which keeps everything as data", () => {
    expect(read(properties, { style: false })).toEqual({ style: undefined, data: properties });
  });

  it("can be a function, whose used properties are not kept as data", () => {
    const { style, data } = read(
      { weight: 4, roadClass: "A", stroke: "#fff" },
      {
        style: ({ weight }) => ({
          style: { kind: "Style", LineStyle: { width: Number(weight) } },
          used: ["weight"],
        }),
      },
    );
    expect(style).toEqual({ kind: "Style", LineStyle: { width: 4 } });
    expect(data).toEqual({ roadClass: "A", stroke: "#fff" });
  });

  it("detects the style of a feature for which the function gives nothing", () => {
    const { style } = read({ "stroke-width": 2 }, { style: () => undefined });
    expect(style).toEqual({ kind: "Style", LineStyle: { width: 2 } });
  });

  it("gives the function the feature, and types the style by the version", () => {
    fromGeoJson(feature(null), {
      version: "2.3",
      style: (own, { geometry }) => {
        expect(own).toEqual({});
        expect(geometry?.type).toBe("Point");
        return {};
      },
    });
    expectTypeOf<
      NonNullable<
        ReturnType<Exclude<FromGeoJsonOptions<"2.3">["style"], string | false | undefined>>
      >["style"]
    >().toEqualTypeOf<KmlStyle<"2.3"> | undefined>();
  });
});

it("a style goes to GeoJSON and back", () => {
  const style = `<Style><IconStyle><color>7f0000ff</color><scale>1.1</scale><heading>90</heading>
    <Icon><href>files/a.png</href></Icon><hotSpot x="20" y="2" xunits="pixels" yunits="fraction"/></IconStyle>
    <LabelStyle><color>ff00ff00</color><scale>2</scale></LabelStyle>
    <LineStyle><color>12ff0000</color><width>3</width></LineStyle>
    <PolyStyle><color>00112233</color></PolyStyle></Style>`;
  const document = kml(`<Placemark>${style}</Placemark>`);
  const back = placemarkOf(fromGeoJson(toGeoJson(document)));
  const root = document.kml.AbstractFeatureGroup;
  expect(back?.AbstractStyleSelectorGroup).toEqual(root?.AbstractStyleSelectorGroup);
});
