import { CoordinatesError, type KmlDocument } from "@kml-ts/parser";
import { describe, expect, it } from "vitest";

import { simplestyle, toGeoJson, togeojsonStyle } from "../src/index.js";
import { kml } from "./helpers.js";

type Version = "2.2" | "2.3";
type Values = Readonly<Record<string, number | string>>;

const elements = (values: Values) =>
  Object.entries(values)
    .map(([name, value]) => `<${name}>${value}</${name}>`)
    .join("");

/** An overlay on a box. A number such as `1e400` is read as `Infinity`. */
const overlay = (box: Values, version: Version = "2.2") =>
  kml(
    `<GroundOverlay><name>o</name><LatLonBox>${elements({ north: 1, south: 0, east: 1, west: 0, ...box })}</LatLonBox></GroundOverlay>`,
    version,
  );
const model = (location: Values, version: Version = "2.2") =>
  kml(
    `<Placemark><name>m</name><Model><Location>${elements({ longitude: 1, latitude: 2, ...location })}</Location></Model></Placemark>`,
    version,
  );

/** What is in the GeoJSON and what is reported, with `errors: "report"`. */
function reporting(document: KmlDocument) {
  const reports: string[] = [];
  const { features } = toGeoJson(document, {
    errors: "report",
    onReport: ({ feature, error }) => {
      expect(error).toBeInstanceOf(CoordinatesError);
      reports.push(`${feature.name}: ${error.message}`);
    },
  });
  return { features, reports };
}

const VERSIONS = ["2.2", "2.3"] as const;

describe.each(VERSIONS)("a place in KML %s with a number that is not finite", (version) => {
  it.each(["north", "south", "east", "west", "rotation"])("throws for the %s of a box", (side) => {
    expect(() => toGeoJson(overlay({ [side]: "1e400" }, version), { errors: "throw" })).toThrow(
      CoordinatesError,
    );
  });

  it.each(["longitude", "latitude", "altitude"])("throws for the %s of a model", (part) => {
    expect(() => toGeoJson(model({ [part]: "-1e400" }, version), { errors: "throw" })).toThrow(
      CoordinatesError,
    );
  });

  it.each(["INF", "-INF", "NaN"])("throws for %s", (text) => {
    expect(() => toGeoJson(overlay({ north: text }, version), { errors: "throw" })).toThrow(
      CoordinatesError,
    );
    expect(() => toGeoJson(model({ altitude: text }, version), { errors: "throw" })).toThrow(
      CoordinatesError,
    );
  });

  it('is reported with errors: "report", and the feature stays', () => {
    const box = reporting(overlay({ north: "1e400" }, version));
    expect(box.features[0]).toMatchObject({ geometry: null, properties: { name: "o" } });
    expect(box.reports).toEqual(["o: expected a finite number for <north>, got Infinity"]);
    const location = reporting(model({ altitude: "-1e400" }, version));
    expect(location.features[0]).toMatchObject({ geometry: null, properties: { name: "m" } });
    expect(location.reports).toEqual(["m: expected a finite number for <altitude>, got -Infinity"]);
  });
});

describe("a place that is not complete", () => {
  it("has no geometry, and is not an error", () => {
    const { features, reports } = reporting(
      kml("<GroundOverlay><LatLonBox><north>1</north></LatLonBox></GroundOverlay>"),
    );
    expect(features[0]?.geometry).toBeNull();
    expect(reports).toEqual([]);
  });
});

describe("a document of a program with NaN", () => {
  it("throws, as for a box and a model that were read", () => {
    const document: KmlDocument = {
      version: "2.2",
      kml: {
        kind: "kml",
        AbstractFeatureGroup: {
          kind: "GroundOverlay",
          LatLonBox: { north: Number.NaN, south: 0, east: 1, west: 0 },
        },
      },
    };
    expect(() => toGeoJson(document, { errors: "throw" })).toThrow("got NaN");
  });
});

describe("style numbers that are not finite", () => {
  const style = `<Style><IconStyle><scale>1e400</scale><heading>1e400</heading><hotSpot x="1e400" y="1"/></IconStyle><LabelStyle><scale>1e400</scale></LabelStyle><LineStyle><color>ff0000ff</color><width>1e400</width></LineStyle></Style>`;
  const document = kml(`<Placemark>${style}</Placemark>`);

  it.each(["togeojson", "simplestyle"] as const)("are left out by %s", (name) => {
    expect(toGeoJson(document, { style: name }).features[0]?.properties).toEqual({
      stroke: "#ff0000",
      "stroke-opacity": 1,
    });
  });

  it("are left out by the functions on their own", () => {
    const own = {
      kind: "Style",
      IconStyle: { scale: Number.NaN },
      LineStyle: { width: Number.NaN },
    } as const;
    expect(togeojsonStyle(own, { kind: "Placemark" })).toEqual({});
    expect(simplestyle(own, { kind: "Placemark" })).toEqual({});
  });
});
