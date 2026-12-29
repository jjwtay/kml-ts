import { CoordinatesError } from "@kml-ts/parser";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import {
  simplestyle,
  toGeoJson,
  togeojsonStyle,
  type KmlFeature,
  type ToGeoJsonOptions,
  type ToGeoJsonReport,
} from "../src/index.js";
import { kml } from "./helpers.js";

const coordinates = (text: string) => `<coordinates>${text}</coordinates>`;
const point = (text: string) => `<Point>${coordinates(text)}</Point>`;
const line = (text: string) => `<LineString>${coordinates(text)}</LineString>`;
const ring = (text: string) => `<LinearRing>${coordinates(text)}</LinearRing>`;
const multi = (...parts: string[]) => `<MultiGeometry>${parts.join("")}</MultiGeometry>`;
const placemark = (name: string, more: string) =>
  `<Placemark><name>${name}</name>${more}</Placemark>`;

const SQUARE = "0,0 4,0 4,4 0,4 0,0";
const polygon = (outer: string, hole = "") =>
  `<Polygon><outerBoundaryIs>${ring(outer)}</outerBoundaryIs>${
    hole === "" ? "" : `<innerBoundaryIs>${ring(hole)}</innerBoundaryIs>`
  }</Polygon>`;

/** Converts `body` with `errors: "report"`, and gives the features and what was reported. */
function reporting(
  body: string,
  options: Omit<ToGeoJsonOptions, "errors" | "onReport"> = {},
  version: "2.2" | "2.3" = "2.2",
) {
  const reports: [name: string | undefined, message: string][] = [];
  const { features } = toGeoJson(kml(body, version), {
    ...options,
    errors: "report",
    onReport: ({ feature, error }) => {
      expect(error).toBeInstanceOf(CoordinatesError);
      reports.push([feature.name, error.message]);
    },
  });
  return { features, geometry: features[0]?.geometry, reports };
}

/** A style function with an error of its own. */
function throwing(): undefined {
  throw new RangeError("mine");
}

const notPosition = (text: string) => expect.stringContaining(`"${text}"`);

describe('toGeoJson with errors: "report"', () => {
  it("keeps a feature with a bad coordinate, without its geometry, and the others", () => {
    const { features, reports } = reporting(
      `<Document>${placemark("a", point("1,2"))}${placemark(
        "b",
        `<description>text</description>${point("x,y")}`,
      )}${placemark("c", point("3,4"))}</Document>`,
    );
    expect(features.map(({ geometry }) => geometry)).toEqual([
      { type: "Point", coordinates: [1, 2] },
      null,
      { type: "Point", coordinates: [3, 4] },
    ]);
    expect(features[1]?.properties).toEqual({ name: "b", description: "text" });
    expect(reports).toEqual([["b", notPosition("x,y")]]);
  });

  it("leaves out a whole line with one bad position", () => {
    const { geometry, reports } = reporting(placemark("p", line("1,2 x,y 3,4")));
    expect(geometry).toBeNull();
    expect(reports).toHaveLength(1);
  });

  it("leaves out only the bad parts of a MultiGeometry, with a report for each", () => {
    const { geometry, reports } = reporting(
      placemark("p", multi(point("1,2"), point("x,y"), multi(point("z,0"), point("3,4")))),
    );
    expect(geometry).toEqual({
      type: "MultiPoint",
      coordinates: [
        [1, 2],
        [3, 4],
      ],
    });
    expect(reports).toEqual([
      ["p", notPosition("x,y")],
      ["p", notPosition("z,0")],
    ]);
  });

  it("leaves out the whole polygon when a hole is bad", () => {
    const { geometry, reports } = reporting(placemark("p", polygon(SQUARE, "1,1 x,y 2,2 1,1")));
    expect(geometry).toBeNull();
    expect(reports).toEqual([["p", notPosition("x,y")]]);
  });

  it.each(["2.2", "2.3"] as const)("leaves out only the bad track of several in %s", (version) => {
    const gx = version === "2.2" ? "gx:" : "";
    const track = (...coords: string[]) =>
      `<${gx}Track>${coords.map((_, index) => `<when>202${index}</when>`).join("")}${coords
        .map((coord) => `<${gx}coord>${coord}</${gx}coord>`)
        .join("")}</${gx}Track>`;
    const { features, reports } = reporting(
      placemark(
        "p",
        `<${gx}MultiTrack>${track("1 2", "x y")}${track("3 4", "5 6")}</${gx}MultiTrack>`,
      ),
      {},
      version,
    );
    expect(features[0]?.geometry).toEqual({
      type: "LineString",
      coordinates: [
        [3, 4],
        [5, 6],
      ],
    });
    expect(features[0]?.properties.coordinateProperties).toEqual({ times: ["2020", "2021"] });
    expect(reports).toEqual([["p", notPosition("x y")]]);
  });

  it.each(["2.2", "2.3"] as const)("keeps a ground overlay with bad corners in %s", (version) => {
    const gx = version === "2.2" ? "gx:" : "";
    const { features, reports } = reporting(
      `<GroundOverlay><name>o</name><Icon><href>a.png</href></Icon><${gx}LatLonQuad>${coordinates("0,0 1,0 x,y 0,1")}</${gx}LatLonQuad></GroundOverlay>`,
      {},
      version,
    );
    expect(features[0]).toMatchObject({ geometry: null, properties: { name: "o", href: "a.png" } });
    expect(reports).toEqual([["o", notPosition("x,y")]]);
  });

  it.each(["togeojson", "simplestyle"] as const)("reports once with the style %s", (style) => {
    const { features, reports } = reporting(
      placemark(
        "p",
        `<Style><PolyStyle><outline>0</outline></PolyStyle></Style>${multi(polygon(SQUARE), line("x,y 1,2"))}`,
      ),
      { style },
    );
    // Only the polygon is left, so its outline is hidden.
    expect(features[0]).toMatchObject({
      geometry: { type: "Polygon" },
      properties: { "stroke-opacity": 0 },
    });
    expect(reports).toHaveLength(1);
  });

  it("does not report what has no coordinates", () => {
    const { geometry, reports } = reporting(placemark("p", "<Point/>"));
    expect(geometry).toBeNull();
    expect(reports).toEqual([]);
  });

  it("reports for the files that a fetcher loads", async () => {
    const onReport = vi.fn<(report: ToGeoJsonReport) => void>();
    const link = "<NetworkLink><Link><href>https://a.test/a.kml</href></Link></NetworkLink>";
    const { features } = await toGeoJson(kml(link), {
      networkLinks: true,
      fetcher: async () => kml(placemark("linked", point("x,y"))),
      errors: "report",
      onReport,
    });
    expect(features).toHaveLength(2);
    expect(onReport.mock.calls.map(([{ feature }]) => feature.name)).toEqual(["linked"]);
  });

  it("stops with an error that onReport throws", () => {
    const error = new CoordinatesError("enough");
    const onReport = vi.fn(() => {
      throw error;
    });
    const document = kml(placemark("p", multi(point("x,y"), point("z,0"))));
    expect(() => toGeoJson(document, { errors: "report", onReport })).toThrow(error);
    expect(onReport).toHaveBeenCalledTimes(1);
  });

  it("throws other errors, such as those of a style function", () => {
    const options = { style: throwing };
    expect(() => reporting(placemark("p", point("1,2")), options)).toThrow(RangeError);
  });

  it("is a TypeError without onReport, also when nothing is wrong", async () => {
    expect(() => toGeoJson(kml(""), { errors: "report" })).toThrow(TypeError);
    const fetcher = vi.fn(async () => undefined);
    await expect(
      toGeoJson(kml(""), { networkLinks: true, fetcher, errors: "report" }),
    ).rejects.toThrow(TypeError);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

type OtherErrors = Pick<ToGeoJsonOptions, "errors">;

describe("toGeoJson without it", () => {
  const document = kml(
    `<Document>${placemark("a", point("x,y"))}${placemark("b", point("1,2"))}</Document>`,
  );

  it.each<OtherErrors>([{}, { errors: "ignore" }])(
    "leaves out a bad geometry and keeps its feature with %j",
    (options) => {
      expect(
        toGeoJson(document, { ...options, style: "togeojson" }).features.map(
          ({ geometry, properties }) => [properties.name, geometry],
        ),
      ).toEqual([
        ["a", null],
        ["b", { type: "Point", coordinates: [1, 2] }],
      ]);
    },
  );

  it("reports when there is only an onReport", () => {
    const onReport = vi.fn<(report: ToGeoJsonReport) => void>();
    expect(toGeoJson(document, { onReport }).features).toHaveLength(2);
    expect(onReport.mock.calls.map(([{ feature }]) => feature.name)).toEqual(["a"]);
  });

  it('throws and does not report with errors: "throw"', () => {
    const onReport = vi.fn();
    expect(() => toGeoJson(document, { errors: "throw" })).toThrow(CoordinatesError);
    expect(() => toGeoJson(document, { errors: "throw", onReport })).toThrow(CoordinatesError);
    expect(onReport).not.toHaveBeenCalled();
  });

  it('is a TypeError with errors: "ignore" and onReport, which it would never call', () => {
    expect(() => toGeoJson(kml(""), { errors: "ignore", onReport: () => {} })).toThrow(
      new TypeError('errors: "ignore" does not call onReport: leave out one of the two'),
    );
  });
});

describe("the style functions on their own", () => {
  it.each([togeojsonStyle, simplestyle])("do not throw for a bad coordinate", (styleOf) => {
    const feature = kml(placemark("p", polygon("x,y"))).kml.AbstractFeatureGroup;
    if (feature === undefined) {
      throw new Error("no feature");
    }
    expect(styleOf({ kind: "Style", PolyStyle: { outline: false } }, feature)).not.toHaveProperty(
      "stroke-opacity",
    );
  });
});

describe("the types", () => {
  it("give the feature and the error", () => {
    expectTypeOf<ToGeoJsonReport["feature"]>().toEqualTypeOf<KmlFeature>();
    expectTypeOf<ToGeoJsonReport["error"]>().toEqualTypeOf<CoordinatesError>();
    expectTypeOf<ToGeoJsonOptions["errors"]>().toEqualTypeOf<
      "ignore" | "report" | "throw" | undefined
    >();
  });
});
