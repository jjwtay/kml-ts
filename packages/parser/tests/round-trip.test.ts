import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml, type KmlVersion } from "../src/index.js";
import { KML_FILES, kmlFile } from "./fixtures/kml-files.js";
import { withoutNamespaceDeclarations } from "./helpers/declarations.js";
import { kmlTree } from "./helpers/kml-tree.js";

const VERSIONS: readonly KmlVersion[] = ["2.2", "2.3"];
describe.each(VERSIONS)("a KML %s round trip", (version) => {
  describe.each(KML_FILES)("of $name.kml ($covers)", ({ name }) => {
    const xml = kmlFile(name, version);

    it("reads the file as that version", () => {
      expect(parseKml(xml, adapter).version).toBe(version);
    });

    it("builds the same KML: every element, attribute and value, in the same order", () => {
      const built = buildKml(parseKml(xml, adapter), adapter);
      expect(kmlTree(built, adapter)).toEqual(kmlTree(xml, adapter));
    });

    it("parses what it built to the same document, namespace declarations aside", () => {
      const document = parseKml(xml, adapter);
      const again = parseKml(buildKml(document, adapter), adapter);
      expect(withoutNamespaceDeclarations(again)).toEqual(withoutNamespaceDeclarations(document));
    });
  });
});
