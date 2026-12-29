import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml, type KmlVersion } from "../src/index.js";

const VERSIONS: readonly KmlVersion[] = ["2.2", "2.3"];

/** A document with `text` as the longitude of a camera. */
const camera = (text: string, version: KmlVersion) =>
  `<kml xmlns="http://www.opengis.net/kml/2.2" version="${version}"><Placemark><Camera><longitude>${text}</longitude></Camera></Placemark></kml>`;

const parsed = (longitude: number) => ({
  kind: "Placemark",
  AbstractViewGroup: { kind: "Camera", longitude },
});

describe.each(VERSIONS)("a number in KML %s", (version) => {
  it.each([
    ["INF", Number.POSITIVE_INFINITY],
    ["-INF", Number.NEGATIVE_INFINITY],
    ["NaN", Number.NaN],
  ])("is read as XML Schema writes it: %s", (text, value) => {
    const document = parseKml(camera(text, version), adapter);
    expect(document.kml.AbstractFeatureGroup).toEqual(parsed(value));
    expect(buildKml(document, adapter)).toContain(`<longitude>${text}</longitude>`);
  });

  it.each([
    ["1e-7", "0.0000001"],
    ["1.4471523800659e-13", "0.00000000000014471523800659"],
    ["1e21", "1000000000000000000000"],
  ])("is read with an exponent and written without one: %s", (text, written) => {
    const document = parseKml(camera(text, version), adapter);
    expect(document.kml.AbstractFeatureGroup).toEqual(parsed(Number(text)));
    const xml = buildKml(document, adapter);
    expect(xml).toContain(`<longitude>${written}</longitude>`);
    expect(parseKml(xml, adapter).kml.AbstractFeatureGroup).toEqual(parsed(Number(text)));
  });

  it.each(["Infinity", "0x10"])("is not what only JavaScript has: %s", (text) => {
    expect(() => parseKml(camera(text, version), adapter, { errors: "throw" })).toThrow(
      "expected a number",
    );
  });
});
