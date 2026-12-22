import { kml } from "@tmcw/togeojson";
import { DOMParser } from "@xmldom/xmldom";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml } from "../src/index.js";
import {
  THIRD_PARTY_FILES,
  THIRD_PARTY_FILES_WITH_UNKNOWN_ELEMENTS,
  thirdPartyFile,
} from "./fixtures/third-party-files.js";

const FILES = [
  ...THIRD_PARTY_FILES,
  ...THIRD_PARTY_FILES_WITH_UNKNOWN_ELEMENTS.map(([path]) => path),
];

/** The geometries that togeojson reads from `xml`. */
function geometries(xml: string): readonly unknown[] {
  const document = new DOMParser().parseFromString(xml, "text/xml");
  return kml(document).features.map((feature) => feature.geometry);
}

// togeojson looks elements up by their name as written, so it finds nothing
// in KML whose elements have a prefix, although that is the same XML.
describe("KML built by buildKml, read by @tmcw/togeojson", () => {
  it.each(FILES)("has the geometries of the original: %s", (path) => {
    const xml = thirdPartyFile(path);
    const built = buildKml(parseKml(xml, adapter), adapter);
    expect(geometries(built)).toEqual(geometries(xml));
  });

  it("has geometries in most of the files compared", () => {
    const withFeatures = FILES.filter((path) => geometries(thirdPartyFile(path)).length > 0);
    expect(withFeatures.length).toBeGreaterThan(FILES.length / 2);
  });
});
