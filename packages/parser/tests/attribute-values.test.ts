import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml } from "../src/index.js";
import { asVersion } from "./fixtures/kml-files.js";

const KML = "http://www.opengis.net/kml/2.2";

const withId = (value: string): string =>
  `<kml xmlns="${KML}"><Placemark id="${value}"><name>Home</name></Placemark></kml>`;
const withDataName = (value: string): string =>
  `<kml xmlns="${KML}"><Placemark><ExtendedData><Data name="${value}"><value>4</value></Data></ExtendedData></Placemark></kml>`;
const withUnknownAttribute = (value: string): string =>
  `<kml xmlns="${KML}"><Placemark extra="${value}"><name>Home</name></Placemark></kml>`;

// The generated builders mark some attributes with `{type}` while they work.
const VALUES = ["{type}", "{type}abc", "{type}kml:abc"];

describe.each(["2.2", "2.3"] as const)("attribute values like a mark, in KML %s", (version) => {
  describe.each([{}, { prefix: "kml" }])("built with %o", (options) => {
    const rebuilt = (xml: string): string =>
      buildKml(parseKml(asVersion(xml, version), adapter), adapter, options);

    it.each(VALUES)("%s is written like any other value", (value) => {
      for (const documentWith of [withId, withDataName, withUnknownAttribute]) {
        const ordinary = rebuilt(documentWith("ordinary"));
        expect(rebuilt(documentWith(value))).toBe(ordinary.replace('"ordinary"', `"${value}"`));
      }
    });
  });
});
