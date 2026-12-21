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

const VERSIONS: readonly KmlVersion[] = ["2.2", "2.3"];
const DECLARATION = 'xmlns:my="urn:example:my"';

function expectSameKml(xml: string): void {
  const built = buildKml(parseKml(xml, adapter), adapter);
  expect(kmlTree(built, adapter)).toEqual(kmlTree(xml, adapter));
}

describe.each(VERSIONS)(
  "a KML %s round trip of elements of another namespace in ExtendedData",
  (version) => {
    it("keeps them when the namespace is declared on <kml>", () => {
      expectSameKml(customData(version, DECLARATION, ""));
    });

    it("keeps them when the namespace is declared on <ExtendedData>", () => {
      expectSameKml(customData(version, "", DECLARATION));
    });

    it("declares the namespace in what it builds", () => {
      const built = buildKml(parseKml(customData(version, DECLARATION, ""), adapter), adapter);
      expect(built).toContain(DECLARATION);
    });
  },
);
