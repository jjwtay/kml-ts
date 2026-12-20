import type { Kml as Kml22Gx } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import { parseKml, type KmlDocument } from "../src/index.js";
import { KML_22_GX, KML_23 } from "./fixtures/documents.js";

describe("parseKml", () => {
  it("parses a KML 2.2 document, with its gx elements", () => {
    const document = parseKml(KML_22_GX, adapter);
    expect(document.version).toBe("2.2");
    expect(document.kml.AbstractFeatureGroup).toMatchObject({
      kind: "Document",
      name: "Trip",
      AbstractFeatureGroup: [
        {
          kind: "Placemark",
          name: "Home",
          AbstractGeometryGroup: { kind: "Point", coordinates: ["-122.08,37.42,0"] },
        },
        { kind: "gx:Tour", name: "Fly" },
      ],
    });
  });

  it("parses a KML 2.3 document", () => {
    const document = parseKml(KML_23, adapter);
    expect(document).toMatchObject({
      version: "2.3",
      kml: {
        kind: "kml",
        version: "2.3",
        AbstractFeatureGroup: {
          kind: "Placemark",
          name: "Run",
          AbstractGeometryGroup: { kind: "Track", coord: ["-122.08 37.42 0"] },
        },
      },
    });
  });

  it("narrows the types of the document by its version", () => {
    const document = parseKml(KML_23, adapter);
    expectTypeOf(document).toEqualTypeOf<KmlDocument>();
    if (document.version === "2.3") {
      expectTypeOf(document.kml).toEqualTypeOf<Kml23>();
    } else {
      expectTypeOf(document.kml).toEqualTypeOf<Kml22Gx>();
    }
  });

  it("parses the XML once", () => {
    const parse = vi.fn(adapter.parse);
    parseKml(KML_23, { ...adapter, parse });
    expect(parse).toHaveBeenCalledTimes(1);
  });

  it("throws on a document whose root is not <kml>", () => {
    expect(() => parseKml("<gpx/>", adapter)).toThrow();
  });
});
