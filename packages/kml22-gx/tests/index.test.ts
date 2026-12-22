import { describe, expectTypeOf, it } from "vitest";

import type {
  AltitudeMode,
  AltitudeModeElement,
  Kml,
  Placemark,
  Point,
  Tour,
  Track,
} from "../src/index.js";

type Feature = NonNullable<Kml["AbstractFeatureGroup"]>;
type Geometry = NonNullable<Placemark["AbstractGeometryGroup"]>;

describe("@kml-ts/kml22-gx", () => {
  it("types the root element", () => {
    expectTypeOf<Kml["kind"]>().toEqualTypeOf<"kml">();
    expectTypeOf<Placemark>().toExtend<Feature>();
  });

  it("has no version attribute, which KML 2.3 added", () => {
    expectTypeOf<Kml>().not.toHaveProperty("version");
  });

  it("accepts gx elements where the KML elements they substitute are allowed", () => {
    expectTypeOf<Tour>().toExtend<Feature>();
    expectTypeOf<Track>().toExtend<Geometry>();
  });

  it("names gx elements with the gx prefix, apart from their KML namesakes", () => {
    expectTypeOf<Tour["kind"]>().toEqualTypeOf<"gx:Tour">();
    expectTypeOf<Track["kind"]>().toEqualTypeOf<"gx:Track">();
    expectTypeOf<AltitudeModeElement["kind"]>().toEqualTypeOf<"gx:altitudeMode">();
    expectTypeOf<AltitudeMode["kind"]>().toEqualTypeOf<"altitudeMode">();
    expectTypeOf<Placemark["kind"]>().toEqualTypeOf<"Placemark">();
  });

  it("accepts a document written as an object", () => {
    const point: Point = { kind: "Point", coordinates: ["-122.08,37.42,0"] };
    const kml: Kml = {
      kind: "kml",
      AbstractFeatureGroup: { kind: "Placemark", name: "Home", AbstractGeometryGroup: point },
    };
    expectTypeOf(kml).toEqualTypeOf<Kml>();
  });

  it("lets gx:altitudeMode have every altitude mode, as Google documents", () => {
    expectTypeOf<AltitudeModeElement["value"]>().toEqualTypeOf<
      AltitudeMode["value"] | "clampToSeaFloor" | "relativeToSeaFloor"
    >();
  });
});
