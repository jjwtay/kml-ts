import type { FeatureCollection, Geometry } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import { fromGeoJson, toGeoJson, type FromGeoJsonOptions } from "../src/index.js";
import { kml } from "./helpers.js";

const TRIP = `<Document><name>Map</name><Placemark><name>Home</name></Placemark>
  <Folder><name>Trip</name><Placemark><name>Car</name></Placemark>
    <Folder><name>Day 1</name><Placemark><name>Hotel</name></Placemark></Folder>
    <Folder><Placemark><name>Odd</name></Placemark></Folder></Folder></Document>`;

describe("the folders of a feature", () => {
  it.each(["2.2", "2.3"] as const)("are their names, from the outermost, in KML %s", (version) => {
    expect(toGeoJson(kml(TRIP, version)).features.map(({ properties }) => properties)).toEqual([
      { name: "Home" },
      { name: "Car", folders: ["Trip"] },
      { name: "Hotel", folders: ["Trip", "Day 1"] },
      { name: "Odd", folders: ["Trip", ""] },
    ]);
  });

  it("are left out with false", () => {
    const { features } = toGeoJson(kml(TRIP), { folders: false });
    expect(features.some(({ properties }) => "folders" in properties)).toBe(false);
  });

  it("can have another name", () => {
    const { features } = toGeoJson(kml(TRIP), { folders: "path" });
    expect(features[2]?.properties).toEqual({ name: "Hotel", path: ["Trip", "Day 1"] });
  });

  it("win over data with the same name, which a feature in no folder keeps", () => {
    const placemark = `<Placemark><ExtendedData><Data name="folders"><value>x</value></Data></ExtendedData></Placemark>`;
    const document = kml(
      `<Document>${placemark}<Folder><name>F</name>${placemark}</Folder></Document>`,
    );
    expect(toGeoJson(document).features.map(({ properties }) => properties)).toEqual([
      { folders: "x" },
      { folders: ["F"] },
    ]);
    expect(toGeoJson(document, { folders: "path" }).features[1]?.properties).toEqual({
      folders: "x",
      path: ["F"],
    });
  });

  it("have a type, with each style", () => {
    const properties = toGeoJson(kml(TRIP), { folders: true, style: "simplestyle" }).features[0]
      ?.properties;
    expectTypeOf(properties?.folders).toEqualTypeOf<readonly string[] | undefined>();
    expectTypeOf(properties?.title).toEqualTypeOf<string | undefined>();
  });
});

function collection(...properties: object[]): FeatureCollection<Geometry | null> {
  return {
    type: "FeatureCollection",
    features: properties.map((own) => ({
      type: "Feature",
      geometry: null,
      properties: { ...own },
    })),
  };
}

function featuresFrom(
  geojson: FeatureCollection<Geometry | null>,
  options?: FromGeoJsonOptions,
): unknown {
  const root = fromGeoJson(geojson, options).kml.AbstractFeatureGroup;
  return root?.kind === "Document" ? root.AbstractFeatureGroup : undefined;
}

const placemark = (name: string) => ({ kind: "Placemark", name });

describe("fromGeoJson", () => {
  it("puts features in folders", () => {
    expect(
      featuresFrom(
        collection(
          { name: "Home" },
          { name: "Hotel", folders: ["Trip", "Day 1"] },
          { name: "Odd", folders: [""] },
        ),
      ),
    ).toEqual([
      placemark("Home"),
      {
        kind: "Folder",
        name: "Trip",
        AbstractFeatureGroup: [
          { kind: "Folder", name: "Day 1", AbstractFeatureGroup: [placemark("Hotel")] },
        ],
      },
      { kind: "Folder", AbstractFeatureGroup: [placemark("Odd")] },
    ]);
  });

  it("makes one folder of a path, where its first feature is", () => {
    expect(
      featuresFrom(
        collection({ name: "a", folders: ["F"] }, { name: "b" }, { name: "c", folders: ["F"] }),
      ),
    ).toEqual([
      { kind: "Folder", name: "F", AbstractFeatureGroup: [placemark("a"), placemark("c")] },
      placemark("b"),
    ]);
  });

  it("reads them from another property, or not at all", () => {
    expect(featuresFrom(collection({ path: ["F"] }), { folders: "path" })).toEqual([
      { kind: "Folder", name: "F", AbstractFeatureGroup: [{ kind: "Placemark" }] },
    ]);
    expect(featuresFrom(collection({ folders: ["F"] }), { folders: false })).toEqual([
      { kind: "Placemark", ExtendedData: { Data: [{ name: "folders", value: `["F"]` }] } },
    ]);
  });

  it.each([["x"], [[]], [["F", 1]], [{ a: 1 }]])("keeps %j as data", (folders) => {
    expect(featuresFrom(collection({ folders }))).toMatchObject([
      { kind: "Placemark", ExtendedData: { Data: [{ name: "folders" }] } },
    ]);
  });

  it("gives folders in KML 2.3 too", () => {
    const document = fromGeoJson(collection({ folders: ["F"] }), { version: "2.3" });
    expect(document.kml.AbstractFeatureGroup).toMatchObject({
      AbstractFeatureGroup: [{ kind: "Folder", name: "F" }],
    });
  });
});
