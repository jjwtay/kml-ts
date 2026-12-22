import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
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

// The README says that the adapters can be used in place of each other.
describe.each(THIRD_PARTY_FILES)("%s with a DOMParser", (path) => {
  const xml = thirdPartyFile(path);
  const document = parseKml(xml, fastXmlParserAdapter);

  it("is parsed to the same document as with fast-xml-parser", () => {
    expect(parseKml(xml, domAdapter)).toStrictEqual(document);
  });

  it("is built to the same KML", () => {
    expect(buildKml(document, domAdapter)).toBe(buildKml(document, fastXmlParserAdapter));
  });
});
