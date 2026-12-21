import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml } from "../src/index.js";
import { KML_22_GX, KML_22_GX_NAMESAKES, KML_23 } from "./fixtures/documents.js";
import { withoutNamespaceDeclarations } from "./helpers/declarations.js";

describe("buildKml", () => {
  it("writes a KML 2.2 document that parses back to the same value", () => {
    const document = parseKml(KML_22_GX, adapter);
    const xml = buildKml(document, adapter);
    expect(xml).toContain("http://www.google.com/kml/ext/2.2");
    expect(parseKml(xml, adapter)).toEqual(document);
  });

  it("keeps gx elements apart from the KML elements of the same name", () => {
    const document = parseKml(KML_22_GX_NAMESAKES, adapter);
    expect(document.kml.AbstractFeatureGroup).toMatchObject({
      AbstractViewGroup: {
        AbstractViewObjectExtensionGroup: [{ kind: "gx:TimeSpan", begin: "2020" }],
        altitudeModeGroup: { kind: "gx:altitudeMode", value: "clampToSeaFloor" },
      },
      AbstractTimePrimitiveGroup: { kind: "TimeStamp", when: "2021" },
      AbstractGeometryGroup: { altitudeModeGroup: { kind: "altitudeMode", value: "absolute" } },
    });
    const xml = buildKml(document, adapter);
    expect(xml).toContain("<gx:altitudeMode>clampToSeaFloor</gx:altitudeMode>");
    expect(xml).toContain("<kml:altitudeMode>absolute</kml:altitudeMode>");
    expect(xml).toContain("<gx:TimeSpan>");
    expect(xml).toContain("<kml:TimeStamp>");
    expect(parseKml(xml, adapter)).toEqual(document);
  });

  // A parsed 2.3 document keeps namespace declarations in otherAttributes, and a
  // built one declares more of them, so the documents are compared without them.
  it("writes a KML 2.3 document that parses back to the same value, declarations aside", () => {
    const document = parseKml(KML_23, adapter);
    const again = parseKml(buildKml(document, adapter), adapter);
    expect(withoutNamespaceDeclarations(again)).toEqual(withoutNamespaceDeclarations(document));
  });

  it("writes version 2.3 when a 2.3 document does not say its version", () => {
    const xml = buildKml({ version: "2.3", kml: { kind: "kml" } }, adapter);
    expect(parseKml(xml, adapter)).toMatchObject({ version: "2.3", kml: { version: "2.3" } });
  });

  it("keeps the version a 2.3 document gives", () => {
    const xml = buildKml({ version: "2.3", kml: { kind: "kml", version: "2.3.0" } }, adapter);
    expect(parseKml(xml, adapter).kml).toMatchObject({ kind: "kml", version: "2.3.0" });
  });
});
