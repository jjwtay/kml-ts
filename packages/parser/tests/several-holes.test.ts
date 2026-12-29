import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  defaultReadOptions,
  parseKml,
  parseKmlStream,
  strictReadOptions,
  type KmlReadOptions,
  type ParseKmlTextOptions,
} from "../src/index.js";
import { parseKml as parseKml22Gx } from "../src/kml22-gx.js";
import { parseKml as parseKml23 } from "../src/kml23.js";
import { collect } from "./helpers/collect.js";

const KML = "http://www.opengis.net/kml/2.2";

const ring = (coordinates: string): string =>
  `<LinearRing><coordinates>${coordinates}</coordinates></LinearRing>`;
const [A, B, C] = [ring("1,1 2,1 2,2 1,1"), ring("3,3 4,3 4,4 3,3"), ring("5,5 6,5 6,6 5,5")];
const inner = (...rings: readonly string[]): string =>
  `<innerBoundaryIs>${rings.join("")}</innerBoundaryIs>`;
const polygon = (holes: string, outer = ring("0,0 9,0 9,9 0,0")): string =>
  `<Polygon><outerBoundaryIs>${outer}</outerBoundaryIs>${holes}</Polygon>`;
const placemark = (content: string, attributes = `xmlns="${KML}"`): string =>
  `<kml ${attributes}><Placemark>${content}</Placemark></kml>`;

const VALID = placemark(polygon(inner(A) + inner(B) + inner(C)));

describe("an <innerBoundaryIs> with several rings", () => {
  it.each([
    ["all in one", inner(A, B, C)],
    ["some in the first", inner(A, B) + inner(C)],
    ["some in the last", inner(A) + inner(B, C)],
  ])("is read as one for each hole, in the same order: %s", (_, holes) => {
    const reports: unknown[] = [];
    const document = parseKml(placemark(polygon(holes)), adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(document).toEqual(parseKml(VALID, adapter));
    expect(reports).toEqual([]);
  });

  it("is read in a <MultiGeometry>, next to an empty geometry, and in several features", () => {
    const wrong = polygon(inner(A, B, C));
    const right = polygon(inner(A) + inner(B) + inner(C));
    for (const wrap of [
      (one: string) => placemark(`<MultiGeometry>${one}${one}</MultiGeometry>`),
      (one: string) => placemark(`<Point><coordinates/></Point>${one}`),
      (one: string) => placemark(`${one}</Placemark><Placemark>${one}`),
    ]) {
      expect(parseKml(wrap(wrong), adapter)).toEqual(parseKml(wrap(right), adapter));
    }
  });

  it("is found by namespace: in an old one, in none and with a prefix", () => {
    const holes = polygon(inner(A, B, C));
    const { kml } = parseKml(VALID, adapter);
    for (const attributes of ['xmlns="http://earth.google.com/kml/2.1"', ""]) {
      expect(parseKml(placemark(holes, attributes), adapter).kml.AbstractFeatureGroup).toEqual(
        kml.AbstractFeatureGroup,
      );
    }
    const prefixed = placemark(holes, "").replaceAll(/<(\/?)/g, "<$1k:");
    const declared = prefixed.replace("<k:kml ", `<k:kml xmlns:k="${KML}"`);
    expect(parseKml(declared, adapter).kml.AbstractFeatureGroup).toEqual(kml.AbstractFeatureGroup);
  });

  it("is read by the entry point of each version, and in pieces", async () => {
    const xml = placemark(polygon(inner(A, B, C)));
    const { kml } = parseKml(VALID, adapter);
    expect(parseKml22Gx(xml, adapter)).toEqual(kml);
    const xml23 = xml.replace("<kml ", '<kml version="2.3" ');
    const valid23 = VALID.replace("<kml ", '<kml version="2.3" ');
    expect(parseKml23(xml23, adapter)).toEqual(parseKml23(valid23, adapter));
    expect(await collect(parseKmlStream(xml, adapter))).toEqual([parseKml(VALID, adapter)]);
  });

  it("is written as valid KML", () => {
    const document = parseKml(placemark(polygon(inner(A, B, C))), adapter);
    const built = buildKml(document, adapter);
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });
});

describe("what is still an error", () => {
  it("is an <outerBoundaryIs> with several rings, which can mean several things", () => {
    expect(() => parseKml(placemark(polygon("", A + B)), adapter, { errors: "throw" })).toThrow(
      /at most one/,
    );
  });
});

describe("the read option severalHoles", () => {
  const xml = placemark(polygon(inner(A, B)));

  it.each<[string, KmlReadOptions]>([
    ["strictReadOptions", strictReadOptions],
    ["options that do not have it", { booleans: "ignoreCase" }],
    ['"error"', { ...defaultReadOptions, severalHoles: "error", errors: "throw" }],
  ])("throws with %s, or keeps the first", (_, read) => {
    expect(() => parseKml(xml, adapter, { read })).toThrow(/at most one <LinearRing>, found 2/);
    const reported: ParseKmlTextOptions = { read, errors: "report", onReport: () => {} };
    expect(parseKml(xml, adapter, reported)).toEqual(
      parseKml(placemark(polygon(inner(A))), adapter),
    );
  });

  it('works on its own with "split"', () => {
    const read: KmlReadOptions = { ...strictReadOptions, severalHoles: "split" };
    expect(parseKml(xml, adapter, { read })).toEqual(
      parseKml(placemark(polygon(inner(A) + inner(B))), adapter),
    );
  });

  it("is typed", () => {
    expectTypeOf<KmlReadOptions["severalHoles"]>().toEqualTypeOf<"split" | "error" | undefined>();
  });
});
