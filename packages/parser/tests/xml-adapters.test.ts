import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { saxAdapter } from "@xmlez/adapter-sax";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml } from "../src/index.js";
import { THIRD_PARTY_FILES, thirdPartyFile } from "./fixtures/third-party-files.js";

/** Stops at errors, as the `DOMParser` of a browser does. */
class StrictDOMParser extends DOMParser {
  constructor() {
    super({ onError: onErrorStopParsing });
  }
}

const domAdapter = createDomParserAdapter({ DOMParser: StrictDOMParser });

const ADAPTERS = [
  ["a DOMParser", domAdapter],
  ["sax", saxAdapter],
] as const;

// The README says that the adapters can be used in place of each other.
describe.each(THIRD_PARTY_FILES)("%s", (path) => {
  const xml = thirdPartyFile(path);
  const document = parseKml(xml, fastXmlParserAdapter);

  it.each(ADAPTERS)(
    "is parsed with %s to the same document as with fast-xml-parser",
    (_, adapter) => {
      expect(parseKml(xml, adapter)).toStrictEqual(document);
    },
  );

  it.each(ADAPTERS)("is built with %s to the same KML", (_, adapter) => {
    expect(buildKml(document, adapter)).toBe(buildKml(document, fastXmlParserAdapter));
  });
});

it.each([
  [
    "tracks without gx:",
    "<Placemark><MultiTrack><Track><when>2020</when><coord>1 2 3</coord></Track></MultiTrack></Placemark>",
  ],
  ["several features in <kml>", "<Placemark><name>a</name></Placemark>\n<Placemark/>"],
])("reads %s with every adapter as with fast-xml-parser", (_, content) => {
  const xml = `<kml xmlns="http://www.opengis.net/kml/2.2">${content}</kml>`;
  const document = parseKml(xml, fastXmlParserAdapter);
  for (const [, adapter] of ADAPTERS) {
    expect(parseKml(xml, adapter)).toStrictEqual(document);
    expect(buildKml(document, adapter)).toBe(buildKml(document, fastXmlParserAdapter));
  }
});
