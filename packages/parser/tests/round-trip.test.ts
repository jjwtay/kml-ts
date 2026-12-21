import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml, type KmlDocument } from "../src/index.js";
import { KML_CASES, kmlFile } from "./fixtures/kml-files.js";
import { withoutNamespaceDeclarations } from "./helpers/declarations.js";
import { kmlTree } from "./helpers/kml-tree.js";

/** `document` built as XML and parsed again. */
function roundTrip(document: KmlDocument): KmlDocument {
  return parseKml(buildKml(document, adapter), adapter);
}

describe.each(KML_CASES)("a KML $version round trip of $name.kml ($covers)", (file) => {
  const xml = kmlFile(file, file.version);

  it("reads the file as that version", () => {
    expect(parseKml(xml, adapter).version).toBe(file.version);
  });

  it("builds the same KML: every element, attribute and value, in the same order", () => {
    const built = buildKml(parseKml(xml, adapter), adapter);
    expect(kmlTree(built, adapter)).toEqual(kmlTree(xml, adapter));
  });

  it("parses what it built to the same document, namespace declarations aside", () => {
    const document = parseKml(xml, adapter);
    expect(withoutNamespaceDeclarations(roundTrip(document))).toEqual(
      withoutNamespaceDeclarations(document),
    );
  });

  it("is stable: after one round trip, another gives exactly the same document", () => {
    const second = roundTrip(parseKml(xml, adapter));
    expect(roundTrip(second)).toStrictEqual(second);
  });
});

// KML 2.2 documents have no namespace declarations in them, so the first round
// trip already gives exactly the document that was parsed.
const KML_22_CASES = KML_CASES.filter((file) => file.version === "2.2");

describe.each(KML_22_CASES)("a KML 2.2 round trip of $name.kml", (file) => {
  it("parses what it built to exactly the same document", () => {
    const document = parseKml(kmlFile(file, "2.2"), adapter);
    expect(roundTrip(document)).toStrictEqual(document);
  });
});
