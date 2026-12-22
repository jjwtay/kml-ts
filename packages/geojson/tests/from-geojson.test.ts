import {
  buildKml,
  CoordinatesError,
  parseKml,
  type Kml22GxDocument,
  type Kml23Document,
  type KmlDocument,
  type KmlVersion,
} from "@kml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import type { Feature, GeoJsonProperties, Geometry } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import { fromGeoJson, toGeoJson, type KmlFeature } from "../src/index.js";

const VERSIONS = ["2.2", "2.3"] as const;

const feature = (
  geometry: Geometry | null,
  properties: GeoJsonProperties = {},
): Feature<Geometry | null> => ({ type: "Feature", geometry, properties });

/** What a program reads that opens the KML written for `document`. */
const reread = (document: KmlDocument): KmlDocument =>
  parseKml(buildKml(document, adapter), adapter);

/** The features of `document`, without the document around them. */
function featuresOf({ kml }: KmlDocument): readonly KmlFeature[] {
  const root = kml.AbstractFeatureGroup;
  return root?.kind === "Document" ? (root.AbstractFeatureGroup ?? []) : [];
}

const LINE: Geometry = {
  type: "LineString",
  coordinates: [
    [1, 2],
    [3, 4, 5],
  ],
};
const SQUARE = [
  [0, 0],
  [4, 0],
  [4, 4],
  [0, 4],
  [0, 0],
];

describe("fromGeoJson", () => {
  it("gives KML 2.2 by default, and 2.3 when asked, typed by the version", () => {
    const by22 = fromGeoJson(feature(LINE));
    const by23 = fromGeoJson(feature(LINE), { version: "2.3" });
    expect(by22.version).toBe("2.2");
    expect(by23.version).toBe("2.3");
    expect(reread(by22).version).toBe("2.2");
    expect(reread(by23).version).toBe("2.3");
    expectTypeOf(by22).toEqualTypeOf<Kml22GxDocument>();
    expectTypeOf(by23).toEqualTypeOf<Kml23Document>();
    const version = "2.2" as KmlVersion;
    expectTypeOf(fromGeoJson(LINE, { version })).toEqualTypeOf<KmlDocument>();
  });

  it("takes a collection, a feature or a geometry", () => {
    const one = fromGeoJson(LINE);
    expect(featuresOf(one)).toHaveLength(1);
    expect(fromGeoJson(feature(LINE))).toEqual(one);
    expect(fromGeoJson({ type: "FeatureCollection", features: [feature(LINE)] })).toEqual(one);
    expect(featuresOf(fromGeoJson({ type: "FeatureCollection", features: [] }))).toEqual([]);
  });

  it("does not take the properties of a feature that has none", () => {
    expect(featuresOf(fromGeoJson(feature(null, null)))).toEqual([{ kind: "Placemark" }]);
  });

  it("keeps the id, as text", () => {
    const [placemark] = featuresOf(fromGeoJson({ ...feature(LINE), id: 7 }));
    expect(placemark?.id).toBe("7");
  });
});

describe.each(VERSIONS)("geometry in KML %s", (version) => {
  const back = (geometry: Geometry | null) =>
    toGeoJson(reread(fromGeoJson(feature(geometry), { version }))).features[0]?.geometry;

  it.each<Geometry>([
    { type: "Point", coordinates: [1, 2, 3] },
    LINE,
    {
      type: "Polygon",
      coordinates: [
        SQUARE,
        [
          [1, 1],
          [1, 2],
          [2, 2],
          [1, 1],
        ],
      ],
    },
    {
      type: "MultiPoint",
      coordinates: [
        [1, 2],
        [3, 4],
      ],
    },
    { type: "MultiLineString", coordinates: [LINE.coordinates, LINE.coordinates] },
    { type: "MultiPolygon", coordinates: [[SQUARE], [SQUARE]] },
    { type: "GeometryCollection", geometries: [{ type: "Point", coordinates: [1, 2] }, LINE] },
  ])("$type survives", (geometry) => {
    expect(back(geometry)).toEqual(geometry);
  });

  it.each<Geometry | null>([
    null,
    { type: "Point", coordinates: [] },
    { type: "LineString", coordinates: [] },
    { type: "Polygon", coordinates: [] },
    { type: "MultiPoint", coordinates: [] },
    { type: "GeometryCollection", geometries: [] },
  ])("%j gives a placemark without a geometry", (geometry) => {
    const [placemark] = featuresOf(fromGeoJson(feature(geometry), { version }));
    expect(placemark).toEqual({ kind: "Placemark" });
  });

  it("leaves out numbers after the altitude, and throws for what is not a position", () => {
    expect(back({ type: "Point", coordinates: [1, 2, 3, 4] })).toEqual({
      type: "Point",
      coordinates: [1, 2, 3],
    });
    expect(() => back({ type: "Point", coordinates: [1] })).toThrow(CoordinatesError);
    expect(() => back({ type: "Point", coordinates: [1, Number.NaN] })).toThrow(CoordinatesError);
  });

  it("with the time of each position is a track", () => {
    const times = ["2020-01-01", "2020-01-02T03:04:05Z"];
    const track = feature(LINE, { coordinateProperties: { times } });
    const document = reread(fromGeoJson(track, { version }));
    const [placemark] = featuresOf(document);
    const kind = placemark?.kind === "Placemark" && placemark.AbstractGeometryGroup?.kind;
    expect(kind).toBe(version === "2.2" ? "gx:Track" : "Track");
    expect(toGeoJson(document).features[0]).toEqual(track);
  });

  it("with times for each part is a multi track", () => {
    const multi = feature(
      { type: "MultiLineString", coordinates: [LINE.coordinates, LINE.coordinates] },
      {
        coordinateProperties: {
          times: [
            ["2020", "2021"],
            ["2022", "2023"],
          ],
        },
      },
    );
    const document = reread(fromGeoJson(multi, { version }));
    const [placemark] = featuresOf(document);
    const kind = placemark?.kind === "Placemark" && placemark.AbstractGeometryGroup?.kind;
    expect(kind).toBe(version === "2.2" ? "gx:MultiTrack" : "MultiTrack");
    expect(toGeoJson(document).features[0]).toEqual(multi);
  });

  it("keeps times that do not fit the positions as data", () => {
    for (const times of [["2020"], ["2020", "later"], [1, 2], "2020"]) {
      const { features } = toGeoJson(
        fromGeoJson(feature(LINE, { coordinateProperties: { times } }), { version }),
      );
      expect(features[0]?.geometry).toEqual(LINE);
      expect(features[0]?.properties).toEqual({
        coordinateProperties: JSON.stringify({ times }),
      });
    }
  });

  it("keeps what else there is for each position as data", () => {
    const coordinateProperties = { times: ["2020", "2021"], heartRates: [80, 81] };
    const { features } = toGeoJson(
      fromGeoJson(feature(LINE, { coordinateProperties }), { version }),
    );
    // Data does not replace the times, which have the same name.
    expect(features[0]?.properties["coordinateProperties"]).toEqual({ times: ["2020", "2021"] });
    expect(features[0]?.properties["coordinateProperties.heartRates"]).toBe("[80,81]");
  });
});

const overlay = (ring: number[][]) =>
  feature(
    { type: "Polygon", coordinates: [ring] },
    { name: "o", "@geometry-type": "groundoverlay", href: "a.png" },
  );

describe.each(VERSIONS)("a ground overlay in KML %s", (version) => {
  const convert = (ring: number[][]) => reread(fromGeoJson(overlay(ring), { version }));

  it("has a box when its sides are straight north", () => {
    const ring = [
      [0, 0],
      [4, 0],
      [4, 2],
      [0, 2],
      [0, 0],
    ];
    const document = convert(ring);
    expect(buildKml(document, adapter)).toContain("LatLonBox");
    expect(toGeoJson(document).features[0]).toEqual(overlay(ring));
  });

  it("over the antimeridian has an east in the range of KML", () => {
    const ring = [
      [179, 0],
      [181, 0],
      [181, 1],
      [179, 1],
      [179, 0],
    ];
    const document = convert(ring);
    expect(buildKml(document, adapter)).toMatch(/<(?:kml:)?east>-179</);
    expect(toGeoJson(document).features[0]).toEqual(overlay(ring));
  });

  it("has four corners when it is turned", () => {
    const ring = [
      [1, 0],
      [5, 1],
      [4, 3],
      [0, 2],
      [1, 0],
    ];
    const document = convert(ring);
    expect(buildKml(document, adapter)).toMatch(
      /LatLonQuad>\s*<(?:kml:)?coordinates>1,0 5,1 4,3 0,2</,
    );
    expect(toGeoJson(document).features[0]).toEqual(overlay(ring));
  });

  it("has the same corners from @tmcw/togeojson, clockwise from the upper left", () => {
    for (const [lowerLeft = [], lowerRight = [], upperRight = [], upperLeft = []] of [
      [
        [0, 0],
        [4, 0],
        [4, 2],
        [0, 2],
      ],
      [
        [1, 0],
        [5, 1],
        [4, 3],
        [0, 2],
      ],
    ]) {
      expect(convert([upperLeft, upperRight, lowerRight, lowerLeft, upperLeft])).toEqual(
        convert([lowerLeft, lowerRight, upperRight, upperLeft, lowerLeft]),
      );
    }
  });

  it("is a placemark when it does not have four corners", () => {
    const ring = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 0],
    ];
    const [placemark] = toGeoJson(convert(ring)).features;
    expect(placemark).toEqual(overlay(ring));
    expect(featuresOf(convert(ring))[0]?.kind).toBe("Placemark");
  });
});

describe.each(VERSIONS)("properties in KML %s", (version) => {
  const convert = (...properties: GeoJsonProperties[]) =>
    reread(
      fromGeoJson(
        { type: "FeatureCollection", features: properties.map((each) => feature(null, each)) },
        { version },
      ),
    );
  const back = (...properties: GeoJsonProperties[]) =>
    toGeoJson(convert(...properties)).features.map((each) => each.properties);

  it("that KML has survive", () => {
    const properties = {
      name: "n",
      description: "<b>d</b> & more",
      address: "a",
      phoneNumber: "p",
      visibility: false,
      open: true,
    };
    expect(back(properties)).toEqual([properties]);
    expect(featuresOf(convert(properties))[0]).toMatchObject(properties);
    expect(back({ timestamp: "2020-01-02" }, { timespan: { begin: "2020" } })).toEqual([
      { timestamp: "2020-01-02" },
      { timespan: { begin: "2020" } },
    ]);
  });

  it("have the HTML that @tmcw/togeojson marks as such", () => {
    const description = { "@type": "html", value: "<b>d</b>" };
    expect(back({ description })).toEqual([{ description: "<b>d</b>" }]);
  });

  it("take the title for the name, unless there is a name", () => {
    expect(back({ title: "t" }, { title: "t", name: "t" }, { title: "t", name: "n" })).toEqual([
      { name: "t" },
      { name: "t" },
      { name: "n", title: "t" },
    ]);
  });

  it("keep other data, with its type", () => {
    const properties = [
      { text: "x", number: 1.5, yes: true, digits: "007", big: 1e21 },
      { text: "y", number: -2, yes: false },
    ];
    expect(back(...properties)).toEqual(properties);
  });

  it("are text where one name has values of several types", () => {
    expect(back({ a: 1, b: true }, { a: "x", b: 2 })).toEqual([
      { a: "1", b: "true" },
      { a: "x", b: "2" },
    ]);
  });

  it("are JSON for lists and objects, and left out for null", () => {
    expect(back({ list: [1, "a"], object: { a: 1 }, none: null })).toEqual([
      { list: `[1,"a"]`, object: `{"a":1}` },
    ]);
  });

  it("that KML has, with a value it cannot have, are kept as data", () => {
    const [placemark] = featuresOf(
      fromGeoJson(feature(null, { timestamp: "yesterday", visibility: "maybe" }), { version }),
    );
    expect(placemark?.visibility).toBeUndefined();
    expect(back({ timestamp: "yesterday", visibility: "maybe" })).toEqual([
      { timestamp: "yesterday", visibility: "maybe" },
    ]);
  });

  it("can have any name", () => {
    const properties = JSON.parse(`{"__proto__": 1, "a b": 2, "<&\\"": "x"}`) as object;
    expect(JSON.stringify(back({ ...properties })[0])).toContain(`"a b":2`);
    const [own] = back(Object.fromEntries([["__proto__", 1]]));
    expect(Object.keys(own ?? {})).toEqual(["__proto__"]);
  });
});
