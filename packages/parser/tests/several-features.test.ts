import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  defaultReadOptions,
  parseKml,
  strictReadOptions,
  styleResolver,
  type KmlReadOptions,
  type ParseKmlTextOptions,
} from "../src/index.js";
import { parseKml as parseKml22Gx } from "../src/kml22-gx.js";
import { parseKml as parseKml23 } from "../src/kml23.js";

const KML = "http://www.opengis.net/kml/2.2";
const NAMESPACES = `xmlns="${KML}" xmlns:gx="http://www.google.com/kml/ext/2.2"`;
const A = '<Placemark id="a"><name>a</name></Placemark>';
const B = "<Folder><name>b</name></Folder>";

const file = (content: string, attributes = NAMESPACES) => `<kml ${attributes}>${content}</kml>`;
const inDocument = (content: string, attributes = NAMESPACES) =>
  file(`<Document>${content}</Document>`, attributes);

function read(xml: string, options: ParseKmlTextOptions = {}) {
  const reports: string[] = [];
  const document = parseKml(xml, adapter, {
    ...options,
    onReport: ({ reason, path }) => reports.push(`${reason} ${path}`),
  });
  return { document, reports };
}

describe("several features in <kml>", () => {
  it.each([
    ["two", A + B],
    ["with white space between them", `\n  ${A}\n  ${B}\n`],
    ["a document and a placemark", `<Document><name>d</name></Document>${A}`],
    [
      "one of each kind",
      `${A}${B}<Document/><NetworkLink/><GroundOverlay/><ScreenOverlay/><PhotoOverlay/><gx:Tour/>`,
    ],
  ])("are read as those of one <Document>: %s", (_, content) => {
    const expected = read(inDocument(content));
    expect(read(file(content))).toStrictEqual(expected);
    expect(read(file(content), { errors: "report" })).toStrictEqual(expected);
  });

  it("are read the same in KML 2.3, whose tour is not gx", () => {
    const attributes = `xmlns="${KML}" version="2.3"`;
    const xml = file(`${A}<Tour/>`, attributes);
    expect(read(xml)).toStrictEqual(read(inDocument(`${A}<Tour/>`, attributes)));
    expect(parseKml23(xml, adapter)).toEqual(parseKml(xml, adapter).kml);
  });

  it("are read whatever the prefix, in old namespaces and in none", () => {
    const { document } = read(inDocument(A + B));
    expect(read(file(A + B, "")).document).toStrictEqual(document);
    expect(read(file(A + B, `xmlns="http://earth.google.com/kml/2.1"`)).document).toStrictEqual(
      document,
    );
    const prefixed = file(A + B, `xmlns:k="${KML}"`)
      .replaceAll("</", "</k:")
      .replaceAll(/<(?=\w)/g, "<k:");
    expect(read(prefixed).document).toStrictEqual(document);
  });

  it("leave the other content of <kml> where it is", () => {
    const control = "<NetworkLinkControl><message>m</message></NetworkLinkControl>";
    const { document, reports } = read(file(`${control}${A}<other/>${B}`));
    expect(document).toStrictEqual(read(file(`${control}<Document>${A}${B}</Document>`)).document);
    expect(reports).toEqual(["unknownElement /kml/other"]);
  });

  it("are read when one of them cannot be, with its new path", () => {
    const bad = "<Placemark><visibility>yes</visibility></Placemark>";
    expect(() => read(file(A + bad), { errors: "throw" })).toThrow(
      "/kml/Document/Placemark[1]/visibility",
    );
    expect(read(file(A + bad), { errors: "report" }).reports).toEqual([
      "invalid /kml/Document/Placemark[1]/visibility",
    ]);
  });

  it("find the shared styles of a document beside them", () => {
    const style =
      '<Document><Style id="s"><LineStyle><width>7</width></LineStyle></Style></Document>';
    const kml = parseKml22Gx(
      file(`${style}<Placemark><styleUrl>#s</styleUrl></Placemark>`),
      adapter,
    );
    const root = kml.AbstractFeatureGroup;
    const placemark = root?.kind === "Document" ? root.AbstractFeatureGroup?.[1] : undefined;
    if (placemark === undefined) {
      throw new Error("expected a second feature");
    }
    expect(styleResolver({ version: "2.2", kml })(placemark).style.LineStyle?.width).toBe(7);
  });

  it("are written as valid KML", () => {
    const { document } = read(file(A + B));
    const built = buildKml(document, adapter);
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });
});

describe("one feature in <kml>", () => {
  it.each([
    ["on its own", A],
    ["beside other content", `<NetworkLinkControl/>${A}<other/>`],
  ])("is not put in a <Document>: %s", (_, content) => {
    const { document } = read(file(content));
    expect(document.kml.AbstractFeatureGroup?.kind).toBe("Placemark");
  });
});

describe("the read option severalFeatures", () => {
  it.each<[string, KmlReadOptions]>([
    ["strictReadOptions", strictReadOptions],
    ["options that do not have it", { booleans: "ignoreCase" }],
    ['"error"', { ...defaultReadOptions, severalFeatures: "error", errors: "throw" }],
  ])("throws with %s", (_, options) => {
    expect(() => read(file(A + B), { read: options })).toThrow(/at most one of .*, found 2/);
  });

  it('works on its own with "document"', () => {
    const options: KmlReadOptions = { ...strictReadOptions, severalFeatures: "document" };
    expect(read(file(A + B), { read: options })).toStrictEqual(read(inDocument(A + B)));
  });

  it("is typed", () => {
    expectTypeOf<KmlReadOptions["severalFeatures"]>().toEqualTypeOf<
      "document" | "error" | undefined
    >();
  });
});
