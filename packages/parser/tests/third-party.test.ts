import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml } from "../src/index.js";
import { THIRD_PARTY_FILES, thirdPartyFile } from "./fixtures/third-party-files.js";
import { elementPaths, values } from "./helpers/kml-content.js";
import { kmlTree } from "./helpers/kml-tree.js";

// Files written by others are not written the way the builder writes KML, so
// they are compared by what they contain and not by how it is written.
describe.each(THIRD_PARTY_FILES)("a round trip of %s", (path) => {
  const xml = thirdPartyFile(path);
  const document = parseKml(xml, adapter);
  const built = buildKml(document, adapter);

  it("reads the file as KML 2.2", () => {
    expect(document.version).toBe("2.2");
  });

  it("keeps every element and attribute", () => {
    expect(elementPaths(kmlTree(built, adapter))).toEqual(elementPaths(kmlTree(xml, adapter)));
  });

  it("keeps every value", () => {
    expect(values(kmlTree(built, adapter))).toEqual(values(kmlTree(xml, adapter)));
  });

  it("parses what it built to exactly the same document", () => {
    expect(parseKml(built, adapter)).toStrictEqual(document);
  });

  it("builds the same KML again from what it built", () => {
    const again = buildKml(parseKml(built, adapter), adapter);
    expect(kmlTree(again, adapter)).toEqual(kmlTree(built, adapter));
  });
});
