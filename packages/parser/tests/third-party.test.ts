import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml, strictReadOptions } from "../src/index.js";
import {
  GX_ALTITUDE_MODE_FILES,
  SLOPPY_THIRD_PARTY_FILES,
  THIRD_PARTY_FILES,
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

  it("is read with the default read options", () => {
    expect(parseKml(xml, adapter).version).toBe("2.2");
  });

  it("is built as valid KML that parses to exactly the same document", () => {
    const document = parseKml(xml, adapter);
    const built = buildKml(document, adapter);
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });
});

// Google's documentation lets <gx:altitudeMode> have the three values of
// <altitudeMode> too, and real files do that. Its schema has only the two sea
// floor modes, and the parser follows the schema.
describe.each(GX_ALTITUDE_MODE_FILES)("%s, with <gx:altitudeMode>%s", (path, mode, unknown) => {
  const xml = thirdPartyFile(path);

  it("is rejected for that value, with any read options", () => {
    const error = new RegExp(`/altitudeMode: expected one of .*, got "${mode}"$`);
    expect(() => parseKml(xml, adapter)).toThrow(error);
    expect(() => parseKml(xml, adapter, { read: strictReadOptions })).toThrow(error);
  });

  it("is read with <altitudeMode> in its place, but for elements KML does not have", () => {
    const standard = xml.replaceAll(
      `<gx:altitudeMode>${mode}</gx:altitudeMode>`,
      `<altitudeMode>${mode}</altitudeMode>`,
    );
    const built = elementPaths(kmlTree(buildKml(parseKml(standard, adapter), adapter), adapter));
    const known = elementPaths(kmlTree(standard, adapter)).filter(
      (elementPath) => !unknown.some((name) => elementPath.endsWith(name)),
    );
    expect(built).toEqual(known);
  });

  // Passes, and so fails here, once the parser takes these values: then move
  // the files to THIRD_PARTY_FILES and remove this block.
  it.fails("is read with the default read options", () => {
    expect(parseKml(xml, adapter).version).toBe("2.2");
  });
});
