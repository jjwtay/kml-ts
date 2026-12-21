import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml, type KmlVersion } from "../src/index.js";
import { asVersion } from "./fixtures/kml-files.js";
import { kmlTree } from "./helpers/kml-tree.js";

/** Elements of another namespace in `<ExtendedData>`, with `xmlns:my` declared where the arguments say. */
function customData(version: KmlVersion, onRoot: string, onExtendedData: string): string {
  const xml =
    `<kml xmlns="http://www.opengis.net/kml/2.2" ${onRoot}><Placemark><name>Home</name>` +
    `<ExtendedData ${onExtendedData}><my:rooms>4</my:rooms><my:owner since="2019">A</my:owner>` +
    `</ExtendedData></Placemark></kml>`;
  return asVersion(xml, version);
}

const DECLARATION = 'xmlns:my="urn:example:my"';

function expectSameKml(xml: string): void {
  const built = buildKml(parseKml(xml, adapter), adapter);
  expect(kmlTree(built, adapter)).toEqual(kmlTree(xml, adapter));
}

describe("a KML 2.3 round trip of elements of another namespace in ExtendedData", () => {
  it("keeps them when the namespace is declared on <kml>", () => {
    expectSameKml(customData("2.3", DECLARATION, ""));
  });

  it("keeps them when the namespace is declared on <ExtendedData>", () => {
    expectSameKml(customData("2.3", "", DECLARATION));
  });
});

// The 2.2 parser keeps the elements but not the declaration of their prefix, so
// the built XML uses a prefix it does not declare. To be fixed in @xmlez/xml-docs
// (https://github.com/jjwtay/xmlez/issues/3); these then pass, and `fails` goes.
describe("a KML 2.2 round trip of elements of another namespace in ExtendedData", () => {
  it.fails("keeps them when the namespace is declared on <kml>", () => {
    expectSameKml(customData("2.2", DECLARATION, ""));
  });

  it.fails("keeps them when the namespace is declared on <ExtendedData>", () => {
    expectSameKml(customData("2.2", "", DECLARATION));
  });

  it("keeps the elements themselves", () => {
    const built = buildKml(parseKml(customData("2.2", DECLARATION, ""), adapter), adapter);
    expect(built).toContain('<my:rooms>4</my:rooms><my:owner since="2019">A</my:owner>');
  });
});
