/** Documents without anything to replace are not searched for the names of all their elements. */
import { type XmlAdapter, replaceElements } from "@xmlez/adapter";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultReadOptions, parseKml } from "../src/index.js";

vi.mock("@xmlez/adapter", { spy: true });

const KML = 'xmlns="http://www.opengis.net/kml/2.2"';
const GX = 'xmlns:gx="http://www.google.com/kml/ext/2.2"';
const POINT = "<Point><coordinates>1,2</coordinates></Point>";
const EMPTY = "<Point><coordinates/></Point>";

const searches = (xml: string, read = defaultReadOptions): number => {
  const adapter: XmlAdapter = fastXmlParserAdapter;
  parseKml(xml, adapter, { read, errors: "report", onReport: () => undefined });
  return vi.mocked(replaceElements).mock.calls.length;
};

beforeEach(() => {
  vi.mocked(replaceElements).mockClear();
});

describe("a document without anything to replace", () => {
  it.each([
    ["2.2", `<kml ${KML}>`],
    ["2.3", `<kml ${KML} version="2.3">`],
  ])("is not searched in KML %s", (_version, start) => {
    const placemarks = `<Placemark>${POINT}</Placemark><Placemark><name>A</name>${EMPTY}</Placemark>`;
    expect(searches(`${start}<Document>${placemarks}</Document></kml>`)).toBe(0);
  });

  it("is not searched for several geometries in a <MultiGeometry>", () => {
    const several = `<MultiGeometry>${POINT}${POINT}</MultiGeometry>`;
    expect(searches(`<kml ${KML}><Placemark>${several}</Placemark></kml>`)).toBe(0);
  });
});

describe("a document that may have something to replace", () => {
  it.each([
    ["several geometries", `<kml ${KML}><Placemark>${POINT}${EMPTY}</Placemark></kml>`],
    [
      "several geometries with a prefix",
      `<k:kml xmlns:k="http://www.opengis.net/kml/2.2"><k:Folder><k:Placemark><k:Point><k:coordinates/></k:Point><k:Point><k:coordinates>1,2</k:coordinates></k:Point></k:Placemark></k:Folder></k:kml>`,
    ],
    [
      "a track beside a geometry",
      `<kml ${KML} ${GX}><Placemark>${EMPTY}<gx:Track><when>2020</when><gx:coord>1 2 3</gx:coord></gx:Track></Placemark></kml>`,
    ],
    [
      "a track without gx",
      `<kml ${KML}><Placemark><Track><when>2020</when><coord>1 2 3</coord></Track></Placemark></kml>`,
    ],
    [
      "a cascading style",
      `<kml ${KML} ${GX}><Document><gx:CascadingStyle><Style/></gx:CascadingStyle></Document></kml>`,
    ],
    ["several features", `<kml ${KML}><Placemark/><Placemark/></kml>`],
  ])("is searched: %s", (_name, xml) => {
    expect(searches(xml)).toBeGreaterThan(0);
  });

  it("is not searched for what the read options do not replace", () => {
    const read = { ...defaultReadOptions, emptyGeometries: "keep" } as const;
    const several = `<kml ${KML}><Placemark>${POINT}${POINT}</Placemark></kml>`;
    expect(searches(several, read)).toBe(0);
  });
});
