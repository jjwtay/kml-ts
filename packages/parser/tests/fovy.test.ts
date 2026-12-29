import type { Camera, LookAt } from "@kml-ts/kml22-gx";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { saxAdapter } from "@xmlez/adapter-sax";
import { describe, expect, expectTypeOf, it } from "vitest";

import { buildKml, parseKml, type KmlReadReport } from "../src/index.js";

const kml = (view: string): string =>
  `<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Placemark>${view}</Placemark></kml>`;

// Google Earth on the web writes <gx:fovy>, which is not in Google's schema.
describe.each([
  ["fast-xml-parser", fastXmlParserAdapter],
  ["sax", saxAdapter],
])("<gx:fovy> with %s", (_, adapter) => {
  it.each(["LookAt", "Camera"])("is read in <%s> and written back", (kind) => {
    const reports: KmlReadReport[] = [];
    const document = parseKml(
      kml(`<${kind}><longitude>1</longitude><gx:fovy>35</gx:fovy></${kind}>`),
      adapter,
      { onReport: (report) => reports.push(report) },
    );
    expect(document.kml.AbstractFeatureGroup).toEqual({
      kind: "Placemark",
      AbstractViewGroup: { kind, longitude: 1, fovy: 35 },
    });
    expect(reports).toEqual([]);
    const built = buildKml(document, adapter);
    expect(built).toContain("<gx:fovy>35</gx:fovy>");
    expect(parseKml(built, adapter)).toStrictEqual(document);
  });

  it("is read beside <gx:horizFov>, which stays as it was", () => {
    const xml = kml("<LookAt><gx:horizFov>60</gx:horizFov><gx:fovy>35</gx:fovy></LookAt>");
    expect(parseKml(xml, adapter).kml.AbstractFeatureGroup).toMatchObject({
      AbstractViewGroup: { horizFov: [60], fovy: 35 },
    });
  });

  it.each([
    ["is not a number", "<gx:fovy>wide</gx:fovy>", "invalid", undefined],
    ["is there twice", "<gx:fovy>1</gx:fovy><gx:fovy>2</gx:fovy>", "tooMany", 1],
  ])("throws when it %s, or is reported", (_name, content, reason, fovy) => {
    const xml = kml(`<LookAt>${content}</LookAt>`);
    expect(() => parseKml(xml, adapter, { errors: "throw" })).toThrow(/LookAt/);
    const reasons: string[] = [];
    const document = parseKml(xml, adapter, {
      errors: "report",
      onReport: ({ reason: found }) => reasons.push(found),
    });
    expect(reasons).toEqual([reason]);
    expect(document.kml.AbstractFeatureGroup).toMatchObject({
      AbstractViewGroup: fovy === undefined ? { kind: "LookAt" } : { fovy },
    });
  });
});

it("types fovy as an optional number", () => {
  expectTypeOf<LookAt["fovy"]>().toEqualTypeOf<number | undefined>();
  expectTypeOf<Camera["fovy"]>().toEqualTypeOf<number | undefined>();
});
