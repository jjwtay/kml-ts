import { describe, expectTypeOf, it } from "vitest";

import type { Kml, Placemark, Point, Tour, Track } from "../src/index.js";

type Feature = NonNullable<Kml["AbstractFeatureGroup"]>;
type Geometry = NonNullable<Placemark["AbstractGeometryGroup"]>;

describe("@kml-ts/kml23", () => {
  it("types the root element", () => {
    expectTypeOf<Kml["kind"]>().toEqualTypeOf<"kml">();
    expectTypeOf<Placemark>().toExtend<Feature>();
  });

  it("has the version attribute that tells KML 2.3 from 2.2", () => {
    expectTypeOf<Kml>().toHaveProperty("version");
    expectTypeOf<"2.3">().toExtend<NonNullable<Kml["version"]>>();
  });

  it("has the tours and tracks that were gx extensions of KML 2.2", () => {
    expectTypeOf<Tour>().toExtend<Feature>();
    expectTypeOf<Track>().toExtend<Geometry>();
  });

  it("accepts a document written as an object", () => {
    const point: Point = { kind: "Point", coordinates: ["-122.08,37.42,0"] };
    const kml: Kml = {
      kind: "kml",
      version: "2.3",
      AbstractFeatureGroup: { kind: "Placemark", name: "Home", AbstractGeometryGroup: point },
    };
    expectTypeOf(kml).toEqualTypeOf<Kml>();
  });
});
