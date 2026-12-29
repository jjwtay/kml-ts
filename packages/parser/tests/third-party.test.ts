import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, defaultReadOptions, parseKml, strictReadOptions } from "../src/index.js";
import {
  SLOPPY_THIRD_PARTY_FILES,
  THIRD_PARTY_FILES,
  THIRD_PARTY_FILES_WITH_UNKNOWN_ELEMENTS,
  thirdPartyFile,
} from "./fixtures/third-party-files.js";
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

// These files are not valid KML, so what is built from them is not written as
// they are: it is in the KML namespace, and has no elements without a value.
describe.each(SLOPPY_THIRD_PARTY_FILES)("%s, which is not valid KML", (path, error) => {
  const xml = thirdPartyFile(path);

  it("is rejected with the strict read options", () => {
    expect(() => parseKml(xml, adapter, { read: strictReadOptions })).toThrow(error);
  });

  it("is read with the default read options, without an error", () => {
    const document = parseKml(xml, adapter, { read: defaultReadOptions, errors: "throw" });
    expect(document.version).toBe("2.2");
    expect(parseKml(xml, adapter)).toStrictEqual(document);
  });

  it("is built as valid KML that parses to exactly the same document", () => {
    const document = parseKml(xml, adapter);
    const built = buildKml(document, adapter);
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });
});

describe.each(THIRD_PARTY_FILES_WITH_UNKNOWN_ELEMENTS)("%s, with an unknown <%s>", (path, name) => {
  const xml = thirdPartyFile(path);

  it("keeps every other element", () => {
    const built = kmlTree(buildKml(parseKml(xml, adapter), adapter), adapter);
    const known = elementPaths(kmlTree(xml, adapter)).filter(
      (elementPath) => !elementPath.endsWith(name),
    );
    expect(elementPaths(built)).toEqual(known);
  });

  it("is read the same with the strict read options", () => {
    expect(parseKml(xml, adapter, { read: strictReadOptions })).toStrictEqual(
      parseKml(xml, adapter),
    );
  });
});

/** How many `<gx:altitudeMode>` with the value `mode` are in `xml`. */
function countGxModes(xml: string, mode: string): number {
  return xml.split(`<gx:altitudeMode>${mode}</gx:altitudeMode>`).length - 1;
}

// Google's schema has only the two sea floor modes for <gx:altitudeMode>, but
// its documentation has these too, and these files use them.
describe.each([
  ["horus/FOV-WIDE.kml", "absolute"],
  ["bimcraft/osp-zone51n.kml", "clampToGround"],
  ["android-maps-utils/amu_poly_style_boolean_alpha.kml", "clampToGround"],
  ["tinygs/Enxaneta.kml", "relativeToGround"],
])("%s, with <gx:altitudeMode>%s", (path, mode) => {
  it("keeps every such mode, as a gx element", () => {
    const xml = thirdPartyFile(path);
    const built = buildKml(parseKml(xml, adapter), adapter);
    expect(countGxModes(xml, mode)).toBeGreaterThan(0);
    expect(countGxModes(built, mode)).toBe(countGxModes(xml, mode));
  });
});
