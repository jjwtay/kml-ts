import type { Kml as Kml22Gx } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";
import * as kml22Gx from "@kml-ts/parser/kml22-gx";
import * as kml23 from "@kml-ts/parser/kml23";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { defaultReadOptions, strictReadOptions } from "../src/index.js";
import { KML_22_GX, KML_23 } from "./fixtures/documents.js";
import { collect } from "./helpers/collect.js";
import { withoutNamespaceDeclarations } from "./helpers/declarations.js";
import { fakeZip } from "./helpers/fake-zip.js";

const EXPORTS = [
  "ColorError",
  "CoordinatesError",
  "buildKml",
  "defaultReadOptions",
  "featuresOf",
  "formatColor",
  "formatCoord",
  "formatCoordinates",
  "parseColor",
  "parseCoord",
  "parseCoordinates",
  "parseKml",
  "parseKmlStream",
  "strictReadOptions",
  "styleResolver",
];

/** A placemark that is not valid KML: an old namespace and a boolean in capitals. */
function sloppy(attributes = ""): string {
  return `<kml xmlns="http://earth.google.com/kml/2.1" ${attributes}><Placemark><visibility>TRUE</visibility></Placemark></kml>`;
}

describe("@kml-ts/parser/kml22-gx", () => {
  it("parses and builds KML 2.2 without detecting the version", () => {
    const kml = kml22Gx.parseKml(KML_22_GX, adapter);
    expectTypeOf(kml).toEqualTypeOf<Kml22Gx>();
    expect(kml22Gx.parseKml(kml22Gx.buildKml(kml, adapter), adapter)).toEqual(kml);
  });

  it("reads with the default read options, or with those given", () => {
    const xml = sloppy();
    expect(kml22Gx.parseKml(xml, adapter).AbstractFeatureGroup).toMatchObject({ visibility: true });
    expect(() => kml22Gx.parseKml(xml, adapter, { read: kml22Gx.strictReadOptions })).toThrow(
      /expected root/,
    );
  });

  it("exports the read options of the main entry point, and nothing else", () => {
    expect(kml22Gx.defaultReadOptions).toBe(defaultReadOptions);
    expect(kml22Gx.strictReadOptions).toBe(strictReadOptions);
    expect(Object.keys(kml22Gx).toSorted()).toEqual(EXPORTS);
  });
});

describe("@kml-ts/parser/kml23", () => {
  it("parses and builds KML 2.3 without detecting the version", () => {
    const kml = kml23.parseKml(KML_23, adapter);
    expectTypeOf(kml).toEqualTypeOf<Kml23>();
    const again = kml23.parseKml(kml23.buildKml(kml, adapter), adapter);
    expect(withoutNamespaceDeclarations(again)).toEqual(withoutNamespaceDeclarations(kml));
  });

  it("reads with the default read options, or with those given", () => {
    const xml = sloppy('version="2.3"');
    expect(kml23.parseKml(xml, adapter).AbstractFeatureGroup).toMatchObject({ visibility: true });
    expect(() => kml23.parseKml(xml, adapter, { read: kml23.strictReadOptions })).toThrow(
      /expected root/,
    );
  });

  it("exports the read options of the main entry point, and nothing else", () => {
    expect(kml23.defaultReadOptions).toBe(defaultReadOptions);
    expect(kml23.strictReadOptions).toBe(strictReadOptions);
    expect(Object.keys(kml23).toSorted()).toEqual(EXPORTS);
  });
});

/** A document with two placemarks. */
const twoPlacemarks = (attributes = ""): string =>
  `<kml xmlns="http://www.opengis.net/kml/2.2" ${attributes}><Document><name>Map</name><Placemark/><Placemark/></Document></kml>`;

describe("parseKmlStream for one version", () => {
  const small = { pieceLength: 1 };

  it("gives <kml> elements typed for the version", async () => {
    const pieces22 = await collect(kml22Gx.parseKmlStream(twoPlacemarks(), adapter, small));
    const pieces23 = await collect(
      kml23.parseKmlStream(twoPlacemarks('version="2.3"'), adapter, small),
    );
    expectTypeOf(pieces22).toEqualTypeOf<Kml22Gx[]>();
    expectTypeOf(pieces23).toEqualTypeOf<Kml23[]>();
    for (const pieces of [pieces22, pieces23]) {
      expect(pieces.length).toBeGreaterThan(1);
      expect(pieces.at(-1)?.AbstractFeatureGroup).toMatchObject({
        name: "Map",
        AbstractFeatureGroup: [{ kind: "Placemark" }],
      });
    }
  });

  it("reads a document as that version, whatever it says it is", async () => {
    const tour = '<gx:Tour xmlns:gx="http://www.google.com/kml/ext/2.2"><name>T</name></gx:Tour>';
    const text = twoPlacemarks('version="2.3"').replace("<Placemark/>", tour);
    const pieces = await collect(kml22Gx.parseKmlStream(text, adapter, small));
    const features = pieces.flatMap((kml) => [...kml22Gx.featuresOf(kml)]);
    expect(features.map(({ feature }) => feature.kind)).toContain("gx:Tour");
    expect(await collect(kml23.parseKmlStream(twoPlacemarks(), adapter))).toEqual([
      kml23.parseKml(twoPlacemarks(), adapter),
    ]);
  });

  it("reads a KMZ", async () => {
    const zip = fakeZip([["doc.kml", twoPlacemarks()]]);
    const kmz = new Uint8Array([80, 75, 3, 4]);
    for (const parse of [kml22Gx.parseKmlStream, kml23.parseKmlStream]) {
      expect(await collect<unknown>(parse(kmz, adapter, { zip }))).toHaveLength(1);
    }
  });
});
