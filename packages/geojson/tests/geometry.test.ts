import { CoordinatesError } from "@kml-ts/parser";
import type { Geometry } from "geojson";
import { describe, expect, it } from "vitest";

import { toGeoJson } from "../src/index.js";
import { kml } from "./helpers.js";

const VERSIONS = ["2.2", "2.3"] as const;

function geometryOf(
  geometry: string,
  version: (typeof VERSIONS)[number] = "2.2",
): Geometry | null | undefined {
  const document = kml(`<Placemark>${geometry}</Placemark>`, version);
  return toGeoJson(document, { errors: "throw" }).features[0]?.geometry;
}

const point = (coordinates: string) => `<Point><coordinates>${coordinates}</coordinates></Point>`;
const line = (coordinates: string) =>
  `<LineString><coordinates>${coordinates}</coordinates></LineString>`;
const ring = (coordinates: string) =>
  `<LinearRing><coordinates>${coordinates}</coordinates></LinearRing>`;
const polygon = (outer: string, ...inner: string[]) =>
  `<Polygon><outerBoundaryIs>${ring(outer)}</outerBoundaryIs>${inner
    .map((hole) => `<innerBoundaryIs>${ring(hole)}</innerBoundaryIs>`)
    .join("")}</Polygon>`;

const multi = (...parts: string[]) => `<MultiGeometry>${parts.join("")}</MultiGeometry>`;
const overlay = (body: string, version: "2.2" | "2.3" = "2.2") =>
  toGeoJson(
    kml(
      `<GroundOverlay><name>o</name><Icon><href>a.png</href></Icon>${body}</GroundOverlay>`,
      version,
    ),
  ).features[0];
const box = (rotation = "") =>
  `<LatLonBox><north>2</north><south>0</south><east>4</east><west>0</west>${rotation}</LatLonBox>`;

const SQUARE = "0,0 4,0 4,4 0,4 0,0";
const SQUARE_RING = [
  [0, 0],
  [4, 0],
  [4, 4],
  [0, 4],
  [0, 0],
];

describe.each(VERSIONS)("the geometry of a KML %s placemark", (version) => {
  it("is a point, with its altitude", () => {
    expect(geometryOf(point("1,2,3"), version)).toEqual({ type: "Point", coordinates: [1, 2, 3] });
  });

  it("is a line where a comma is after each position", () => {
    expect(geometryOf(line("1,2,3, 4,5,6,"), version)).toEqual({
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    });
  });

  it("is a line for a line and for a ring on its own", () => {
    const expected = {
      type: "LineString",
      coordinates: [
        [1, 2],
        [3, 4],
      ],
    };
    expect(geometryOf(line("1,2 3,4"), version)).toEqual(expected);
    expect(geometryOf(ring("1,2 3,4"), version)).toEqual(expected);
  });

  it("is a polygon with its holes", () => {
    const geometry = geometryOf(polygon(SQUARE, "1,1 1,2 2,2 1,1"), version);
    expect(geometry).toEqual({
      type: "Polygon",
      coordinates: [
        SQUARE_RING,
        [
          [1, 1],
          [1, 2],
          [2, 2],
          [1, 1],
        ],
      ],
    });
  });

  it("is null for a placemark without one", () => {
    expect(geometryOf("<name>n</name>", version)).toBeNull();
  });

  it("is the place of a 3D model", () => {
    const model = `<Model><Location><longitude>1</longitude><latitude>2</latitude><altitude>3</altitude></Location></Model>`;
    expect(geometryOf(model, version)).toEqual({ type: "Point", coordinates: [1, 2, 3] });
    expect(geometryOf("<Model/>", version)).toBeNull();
  });
});

describe("a polygon", () => {
  it("has its rings closed and in the direction of RFC 7946: the outer one counterclockwise", () => {
    expect(geometryOf(polygon("0,0 0,4 4,4 4,0", "1,1 2,2 1,2"))).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
          [0, 0],
        ],
        [
          [1, 1],
          [1, 2],
          [2, 2],
          [1, 1],
        ],
      ],
    });
  });

  it("is left out without an outer ring, and a hole of too few positions is too", () => {
    expect(geometryOf(polygon("0,0 1,1"))).toBeNull();
    expect(geometryOf("<Polygon/>")).toBeNull();
    expect(geometryOf(polygon(SQUARE, "1,1"))).toEqual({
      type: "Polygon",
      coordinates: [SQUARE_RING],
    });
  });
});

describe("a line or point with too few positions", () => {
  it.each([line("1,2"), line(""), point(""), "<Point/>"])("%s has no geometry", (geometry) => {
    expect(geometryOf(geometry)).toBeNull();
  });
});

describe("coordinates that are not valid", () => {
  it("are read with spaces after the commas", () => {
    expect(geometryOf(point("1, 2"))).toEqual({ type: "Point", coordinates: [1, 2] });
  });

  it("are read without a fourth number", () => {
    expect(geometryOf(point("1,2,3,20"))).toEqual({ type: "Point", coordinates: [1, 2, 3] });
    expect(geometryOf(line("1,2,3,20 4,5,6,21"))).toEqual({
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    });
  });

  it("throw when they are not numbers", () => {
    expect(() => geometryOf(point("1,north"))).toThrow(CoordinatesError);
  });
});

describe("a MultiGeometry", () => {
  it("of one kind is a multi geometry of that kind", () => {
    expect(geometryOf(multi(point("1,2"), point("3,4")))).toEqual({
      type: "MultiPoint",
      coordinates: [
        [1, 2],
        [3, 4],
      ],
    });
    expect(geometryOf(multi(line("1,2 3,4"), line("5,6 7,8")))?.type).toBe("MultiLineString");
    expect(geometryOf(multi(polygon(SQUARE), polygon(SQUARE)))).toEqual({
      type: "MultiPolygon",
      coordinates: [[SQUARE_RING], [SQUARE_RING]],
    });
  });

  it("of one part is that part, and of none is null", () => {
    expect(geometryOf(multi(multi(point("1,2"))))).toEqual({ type: "Point", coordinates: [1, 2] });
    expect(geometryOf(multi())).toBeNull();
  });

  it("of several kinds is one collection, also when they are nested", () => {
    expect(geometryOf(multi(point("1,2"), multi(line("1,2 3,4"), point("5,6"))))).toEqual({
      type: "GeometryCollection",
      geometries: [
        { type: "Point", coordinates: [1, 2] },
        {
          type: "LineString",
          coordinates: [
            [1, 2],
            [3, 4],
          ],
        },
        { type: "Point", coordinates: [5, 6] },
      ],
    });
  });
});

describe.each([
  ["2.2", "gx:"],
  ["2.3", ""],
] as const)("a KML %s track", (version, prefix) => {
  const track = (...samples: [string, string][]) =>
    `<${prefix}Track>${samples.map(([when]) => `<when>${when}</when>`).join("")}${samples
      .map(([, coord]) => `<${prefix}coord>${coord}</${prefix}coord>`)
      .join("")}</${prefix}Track>`;
  const featureOf = (geometry: string) =>
    toGeoJson(kml(`<Placemark>${geometry}</Placemark>`, version)).features[0];

  it("is a line with the time of each position", () => {
    const feature = featureOf(track(["2020-01-01", "1 2 3"], ["2020-01-02", "4 5 6"]));
    expect(feature?.geometry).toEqual({
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    });
    expect(feature?.properties.coordinateProperties).toEqual({
      times: ["2020-01-01", "2020-01-02"],
    });
  });

  it("leaves out the times at which the position is not known", () => {
    const feature = featureOf(track(["2020", "1 2"], ["2021", ""], ["2022", "3 4"]));
    expect(feature?.geometry).toMatchObject({ coordinates: { length: 2 } });
    expect(feature?.properties.coordinateProperties).toEqual({ times: ["2020", "2022"] });
  });

  it("of one position is a point", () => {
    expect(featureOf(track(["2020", "1 2"]))?.geometry).toEqual({
      type: "Point",
      coordinates: [1, 2],
    });
  });

  it("in a MultiTrack gives several lines, with the times of each", () => {
    const one = track(["2020", "1 2"], ["2021", "3 4"]);
    const feature = featureOf(`<${prefix}MultiTrack>${one}${one}</${prefix}MultiTrack>`);
    expect(feature?.geometry?.type).toBe("MultiLineString");
    expect(feature?.properties.coordinateProperties).toEqual({
      times: [
        ["2020", "2021"],
        ["2020", "2021"],
      ],
    });
  });
});

describe("a GroundOverlay", () => {
  it.each(VERSIONS)("of KML %s is a polygon around its box, with the link of its image", (v) => {
    const feature = overlay(box(), v);
    expect(feature?.geometry).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [4, 0],
          [4, 2],
          [0, 2],
          [0, 0],
        ],
      ],
    });
    expect(feature?.properties).toMatchObject({
      name: "o",
      "@geometry-type": "groundoverlay",
      href: "a.png",
    });
  });

  it("is turned counterclockwise around its middle", () => {
    const geometry = overlay(box("<rotation>90</rotation>"))?.geometry;
    const corner = geometry?.type === "Polygon" ? geometry.coordinates[0]?.[0] : undefined;
    // The south west corner goes to the south east. Near the equator a degree
    // of longitude is about as long as one of latitude.
    expect(corner?.[0]).toBeCloseTo(3, 2);
    expect(corner?.[1]).toBeCloseTo(-1, 2);
  });

  it("over the antimeridian stays in one piece", () => {
    const across = `<LatLonBox><north>1</north><south>0</south><east>-179</east><west>179</west></LatLonBox>`;
    expect(overlay(across)?.geometry).toMatchObject({
      coordinates: [
        [
          [179, 0],
          [181, 0],
          [181, 1],
          [179, 1],
          [179, 0],
        ],
      ],
    });
  });

  it.each([
    ["2.2", "gx:LatLonQuad"],
    ["2.3", "LatLonQuad"],
  ] as const)("of KML %s can have four corners of its own", (version, name) => {
    const quad = `<${name}><coordinates>0,0 4,1 4,3 0,2</coordinates></${name}>`;
    expect(overlay(quad, version)?.geometry).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [4, 1],
          [4, 3],
          [0, 2],
          [0, 0],
        ],
      ],
    });
  });

  it("without a place has no geometry", () => {
    expect(overlay("")?.geometry).toBeNull();
    expect(overlay("<LatLonBox><north>2</north></LatLonBox>")?.geometry).toBeNull();
  });
});

it("has the tracks of Google's location history, which have an empty point before them", () => {
  const track = "<gx:Track><gx:coord>1 2 3</gx:coord><gx:coord>4 5 6</gx:coord></gx:Track>";
  expect(geometryOf(`<Point><coordinates/></Point>${track}`)).toEqual({
    type: "LineString",
    coordinates: [
      [1, 2, 3],
      [4, 5, 6],
    ],
  });
});
