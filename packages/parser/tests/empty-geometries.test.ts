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
import { parseKml as parseKml23 } from "../src/kml23.js";

const KML = "http://www.opengis.net/kml/2.2";
const NAMESPACES = `xmlns="${KML}" xmlns:gx="http://www.google.com/kml/ext/2.2"`;

const POINT = "<Point><coordinates>1,2</coordinates></Point>";
const EMPTY_POINT = "<Point><coordinates/></Point>";
const LINE = "<LineString><coordinates>1,2 3,4</coordinates></LineString>";
const TRACK = "<gx:Track><when>2020</when><gx:coord>1 2 3</gx:coord></gx:Track>";
const EMPTY_TRACK = "<gx:Track><altitudeMode>clampToGround</altitudeMode></gx:Track>";
const RING = "<LinearRing><coordinates>0,0 1,0 1,1 0,0</coordinates></LinearRing>";

const placemark = (content: string, attributes = NAMESPACES) =>
  `<kml ${attributes}><Placemark>${content}</Placemark></kml>`;

/** The geometry of the placemark in `xml`, and the reports as their reason and path. */
function read(xml: string, options: ParseKmlTextOptions = {}) {
  const reports: string[] = [];
  const { kml } = parseKml(xml, adapter, {
    ...options,
    onReport: ({ reason, path }) => reports.push(`${reason} ${path}`),
  });
  const feature = kml.AbstractFeatureGroup;
  const geometry = feature?.kind === "Placemark" ? feature.AbstractGeometryGroup : undefined;
  return { kind: geometry?.kind, geometry, reports };
}

const POINT_LEFT_OUT = ["unknownElement /kml/Placemark/Point"];
const TRACK_LEFT_OUT = ["unknownElement /kml/Placemark/Track"];

describe("a placemark with several geometries", () => {
  it.each([
    ["an empty point before a track", EMPTY_POINT + TRACK, "gx:Track", POINT_LEFT_OUT],
    ["an empty point after a track", TRACK + EMPTY_POINT, "gx:Track", POINT_LEFT_OUT],
    ["an empty track before a point", EMPTY_TRACK + POINT, "Point", TRACK_LEFT_OUT],
    ["an empty track after a point", POINT + EMPTY_TRACK, "Point", TRACK_LEFT_OUT],
    ["an empty point and a line", EMPTY_POINT + LINE, "LineString", POINT_LEFT_OUT],
    [
      "blank coordinates and a line",
      `<Point><coordinates> \n </coordinates></Point>${LINE}`,
      "LineString",
      POINT_LEFT_OUT,
    ],
    ["a point without <coordinates>", `<Point/>${LINE}`, "LineString", POINT_LEFT_OUT],
    [
      "a multi-track",
      `${EMPTY_POINT}<gx:MultiTrack>${TRACK}</gx:MultiTrack>`,
      "gx:MultiTrack",
      POINT_LEFT_OUT,
    ],
    [
      "a multi-geometry",
      `${EMPTY_POINT}<MultiGeometry>${POINT}${LINE}</MultiGeometry>`,
      "MultiGeometry",
      POINT_LEFT_OUT,
    ],
    [
      "a polygon",
      `${EMPTY_POINT}<Polygon><outerBoundaryIs>${RING}</outerBoundaryIs></Polygon>`,
      "Polygon",
      POINT_LEFT_OUT,
    ],
    ["a model, which has no coordinates", `${EMPTY_POINT}<Model/>`, "Model", POINT_LEFT_OUT],
  ])("keeps the geometry with coordinates: %s", (_, content, kind, reports) => {
    expect(read(placemark(content))).toMatchObject({ kind, reports });
    expect(read(placemark(content), { errors: "report" })).toMatchObject({ kind, reports });
  });

  it("keeps the first when none has coordinates", () => {
    expect(read(placemark(EMPTY_POINT + EMPTY_TRACK))).toMatchObject({
      kind: "Point",
      reports: TRACK_LEFT_OUT,
    });
    expect(read(placemark(EMPTY_TRACK + EMPTY_POINT))).toMatchObject({
      kind: "gx:Track",
      reports: POINT_LEFT_OUT,
    });
  });

  it("is an error when two have coordinates, which keeps the first", () => {
    const xml = placemark(POINT + EMPTY_TRACK + TRACK);
    expect(() => parseKml(xml, adapter, { errors: "throw" })).toThrow(/at most one of .*, found 2/);
    expect(read(xml, { errors: "report" }).kind).toBe("Point");
  });

  it("keeps the other content of the placemark, and its order", () => {
    const { document, expected } = {
      document: parseKml(
        placemark(`<name>a</name>${EMPTY_POINT}${TRACK}`).replace(
          "<Placemark>",
          '<Placemark id="p">',
        ),
        adapter,
      ),
      expected: parseKml(
        placemark(`<name>a</name>${TRACK}`).replace("<Placemark>", '<Placemark id="p">'),
        adapter,
      ),
    };
    expect(document).toEqual(expected);
  });

  it("finds them by namespace, in old namespaces and in none", () => {
    const content = EMPTY_POINT + TRACK;
    const old = NAMESPACES.replace(KML, "http://earth.google.com/kml/2.1");
    expect(read(placemark(content, old)).kind).toBe("gx:Track");
    const none = `xmlns:gx="http://www.google.com/kml/ext/2.2"`;
    expect(read(placemark(content, none)).kind).toBe("gx:Track");
    const prefixed = `<k:kml xmlns:k="${KML}" xmlns:g="http://www.google.com/kml/ext/2.2"><k:Placemark>
      <k:Point><k:coordinates/></k:Point><g:Track><g:coord>1 2 3</g:coord></g:Track></k:Placemark></k:kml>`;
    expect(read(prefixed)).toMatchObject({ kind: "gx:Track", reports: POINT_LEFT_OUT });
  });

  it("does the same in KML 2.3, whose tracks are not gx", () => {
    const xml = placemark(
      EMPTY_POINT + TRACK.replaceAll("gx:", ""),
      `xmlns="${KML}" version="2.3"`,
    );
    expect(read(xml)).toMatchObject({ kind: "Track", reports: POINT_LEFT_OUT });
    expect(parseKml23(xml, adapter)).toEqual(parseKml(xml, adapter).kml);
  });

  it("does the same with the entry point for KML 2.2", () => {
    const xml = placemark(EMPTY_POINT + TRACK);
    expect(parseKml22Gx(xml, adapter)).toEqual(parseKml(xml, adapter).kml);
  });

  it("is written as valid KML", () => {
    const document = parseKml(placemark(EMPTY_POINT + TRACK), adapter);
    const built = buildKml(document, adapter);
    expect(built).not.toContain("Point");
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });
});

describe("what is not changed", () => {
  it.each([
    ["an empty point on its own", EMPTY_POINT, "Point"],
    [
      "an empty point in a multi-geometry",
      `<MultiGeometry>${EMPTY_POINT}${LINE}</MultiGeometry>`,
      "MultiGeometry",
    ],
  ])("%s", (_, content, kind) => {
    const xml = placemark(content);
    expect(read(xml)).toMatchObject({ kind, reports: [] });
    expect(parseKml(xml, adapter)).toEqual(parseKml(xml, adapter, { read: strictReadOptions }));
  });
});

describe("the read option emptyGeometries", () => {
  const xml = placemark(EMPTY_POINT + TRACK);

  it.each<[string, KmlReadOptions]>([
    ["strictReadOptions", strictReadOptions],
    ["options that do not have it", { booleans: "ignoreCase" }],
    ['"keep"', { ...defaultReadOptions, emptyGeometries: "keep", errors: "throw" }],
  ])("throws with %s", (_, options) => {
    expect(() => parseKml(xml, adapter, { read: options })).toThrow(/at most one of .*, found 2/);
  });

  it('works on its own with "leaveOut"', () => {
    const { kind } = read(xml, { read: { ...strictReadOptions, emptyGeometries: "leaveOut" } });
    expect(kind).toBe("gx:Track");
  });

  it("is typed", () => {
    expectTypeOf<KmlReadOptions["emptyGeometries"]>().toEqualTypeOf<
      "leaveOut" | "keep" | undefined
    >();
  });
});
