import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  defaultReadOptions,
  parseKml,
  strictReadOptions,
  type KmlReadOptions,
  type ParseKmlTextOptions,
} from "../src/index.js";
import { parseKml as parseKml22Gx } from "../src/kml22-gx.js";

const KML = "http://www.opengis.net/kml/2.2";
const GX = "http://www.google.com/kml/ext/2.2";
const NAMESPACES = `xmlns="${KML}" xmlns:gx="${GX}"`;

const VALID_TRACK =
  '<gx:Track id="t"><when>2020</when><gx:coord>1 2 3</gx:coord><gx:angles>4 5 6</gx:angles></gx:Track>';
const VALID = `<gx:MultiTrack><gx:interpolate>1</gx:interpolate>${VALID_TRACK}</gx:MultiTrack>`;
const TRACK = VALID_TRACK.replaceAll("gx:", "");
const MULTI_TRACK = VALID.replaceAll("gx:", "");

const placemark = (content: string, attributes = NAMESPACES) =>
  `<kml ${attributes}><Placemark>${content}</Placemark></kml>`;

function read(xml: string, options: ParseKmlTextOptions = {}) {
  const reports: string[] = [];
  const document = parseKml(xml, adapter, {
    ...options,
    onReport: ({ reason, path }) => reports.push(`${reason} ${path}`),
  });
  return { document, reports };
}

describe("tracks that are not in the gx namespace", () => {
  it.each([
    ["a track", TRACK, VALID_TRACK],
    ["a multi-track", MULTI_TRACK, VALID],
    [
      "a multi-track with gx tracks",
      `<MultiTrack>${VALID_TRACK}</MultiTrack>`,
      `<gx:MultiTrack>${VALID_TRACK}</gx:MultiTrack>`,
    ],
    [
      "a gx multi-track with tracks",
      `<gx:MultiTrack>${TRACK}</gx:MultiTrack>`,
      `<gx:MultiTrack>${VALID_TRACK}</gx:MultiTrack>`,
    ],
    ["a gx track with other coord", VALID_TRACK.replaceAll("gx:coord", "coord"), VALID_TRACK],
    [
      "a track in a multi-geometry",
      `<MultiGeometry>${TRACK}</MultiGeometry>`,
      `<MultiGeometry>${VALID_TRACK}</MultiGeometry>`,
    ],
    [
      "a track beside an empty point",
      `<Point><coordinates/></Point>${MULTI_TRACK}`,
      `<Point><coordinates/></Point>${VALID}`,
    ],
  ])("are read as gx: %s", (_, content, valid) => {
    const expected = read(placemark(valid));
    expect(read(placemark(content))).toStrictEqual(expected);
    expect(read(placemark(content), { errors: "report" })).toStrictEqual(expected);
  });

  it("are read whatever the prefixes, in old namespaces and in none", () => {
    const { document } = read(placemark(VALID));
    const old = `xmlns="http://earth.google.com/kml/2.1"`;
    expect(read(placemark(MULTI_TRACK, old)).document).toStrictEqual(document);
    expect(read(placemark(MULTI_TRACK, "")).document).toStrictEqual(document);
    const otherGx = `xmlns="${KML}" xmlns:gx="urn:other"`;
    expect(read(placemark(MULTI_TRACK, otherGx)).document).toStrictEqual(document);
    const prefixed = placemark(MULTI_TRACK, `xmlns:k="${KML}"`)
      .replaceAll("</", "</k:")
      .replaceAll(/<(?=\w)/g, "<k:");
    expect(read(prefixed).document).toStrictEqual(document);
  });

  it("are written as valid KML", () => {
    const { document } = read(placemark(MULTI_TRACK));
    const built = buildKml(document, adapter);
    expect(built).toContain("<gx:MultiTrack>");
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });

  it("are read by the entry point for KML 2.2", () => {
    const xml = placemark(MULTI_TRACK);
    expect(parseKml22Gx(xml, adapter)).toEqual(parseKml(xml, adapter).kml);
  });
});

describe("what is not changed", () => {
  it("the tracks of KML 2.3, where gx is not known", () => {
    const attributes = `${NAMESPACES} version="2.3"`;
    expect(read(placemark(MULTI_TRACK, attributes)).reports).toEqual([]);
    expect(read(placemark(VALID, attributes)).reports).toEqual([
      "unknownElement /kml/Placemark/MultiTrack",
    ]);
  });

  it("an element that only has the name", () => {
    const data = "<ExtendedData><Track>5</Track><MultiTrack><a/></MultiTrack></ExtendedData>";
    for (const attributes of [NAMESPACES, ""]) {
      const xml = placemark(data, attributes);
      const gxOnly: KmlReadOptions = { ...defaultReadOptions, tracks: "gxOnly" };
      expect(read(xml)).toStrictEqual(read(xml, { read: gxOnly }));
    }
  });

  it("a track in a namespace that is not KML", () => {
    const xml = placemark(MULTI_TRACK.replace("<MultiTrack>", '<MultiTrack xmlns="urn:other">'));
    expect(read(xml).reports).toEqual(["unknownElement /kml/Placemark/MultiTrack"]);
  });
});

describe("the read option tracks", () => {
  it.each<[string, KmlReadOptions]>([
    ["strictReadOptions", strictReadOptions],
    ["options that do not have it", { booleans: "ignoreCase" }],
    ['"gxOnly"', { ...defaultReadOptions, tracks: "gxOnly" }],
  ])("leaves them out with %s", (_, options) => {
    expect(read(placemark(MULTI_TRACK), { read: options }).reports).toEqual([
      "unknownElement /kml/Placemark/MultiTrack",
    ]);
  });

  it('works on its own with "anyNamespace"', () => {
    const options: KmlReadOptions = { ...strictReadOptions, tracks: "anyNamespace" };
    expect(read(placemark(MULTI_TRACK), { read: options })).toStrictEqual(read(placemark(VALID)));
  });

  it("is typed", () => {
    expectTypeOf<KmlReadOptions["tracks"]>().toEqualTypeOf<"anyNamespace" | "gxOnly" | undefined>();
  });
});
