import { XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import {
  buildKml,
  parseKml,
  strictReadOptions,
  type KmlReadReport,
  type ParseKmlTextOptions,
} from "../src/index.js";
import { parseKml as parseKml22Gx } from "../src/kml22-gx.js";
import { parseKml as parseKml23 } from "../src/kml23.js";
import { fakeZip } from "./helpers/fake-zip.js";

const NAMESPACES = `xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"`;

const kml = (body: string, attributes = NAMESPACES) => `<kml ${attributes}>${body}</kml>`;
const placemark = (content: string) => kml(`<Placemark>${content}</Placemark>`);

/** Parses `xml`, and gives its feature and the reports, each as its reason and path. */
function reporting(xml: string, options: Omit<ParseKmlTextOptions, "onReport"> = {}) {
  const reports: KmlReadReport[] = [];
  const document = parseKml(xml, adapter, {
    ...options,
    onReport: (report) => reports.push(report),
  });
  return {
    document,
    feature: document.kml.AbstractFeatureGroup,
    reports: reports.map(({ reason, path }) => `${reason} ${path}`),
  };
}

describe("onReport", () => {
  it("tells what is left out, and does not change what is read", () => {
    const xml = placemark(
      `<name>a</name><LookAt foo="1"><roll>1</roll></LookAt><drawOrder>1</drawOrder><visibility/>`,
    );
    const { document, reports } = reporting(xml);
    expect(document).toEqual(parseKml(xml, adapter));
    expect(reports.toSorted()).toEqual([
      "emptyValue /kml/Placemark/visibility",
      "unknownAttribute /kml/Placemark/LookAt/@foo",
      "unknownElement /kml/Placemark/LookAt/roll",
      "unknownElement /kml/Placemark/drawOrder",
    ]);
  });

  it("tells which of two altitude modes is left out, by its name", () => {
    const onReport = vi.fn<(report: KmlReadReport) => void>();
    const modes = `<altitudeMode>absolute</altitudeMode><gx:altitudeMode>clampToSeaFloor</gx:altitudeMode>`;
    parseKml(placemark(`<Point>${modes}</Point>`), adapter, { onReport });
    expect(onReport.mock.calls).toEqual([
      [
        expect.objectContaining({
          reason: "notPreferred",
          name: "{http://www.google.com/kml/ext/2.2}altitudeMode",
        }),
      ],
    ]);
  });

  it("does not make errors go away on its own", () => {
    expect(() => reporting(placemark("<visibility>yes</visibility>"))).toThrow(XmlDataError);
  });
});

describe('errors: "report"', () => {
  const options = { errors: "report" } as const;

  it("leaves out a value that cannot be read, and reads the rest", () => {
    const onReport = vi.fn<(report: KmlReadReport) => void>();
    const document = parseKml(placemark("<name>a</name><visibility>yes</visibility>"), adapter, {
      ...options,
      onReport,
    });
    expect(document.kml.AbstractFeatureGroup).toEqual({ kind: "Placemark", name: "a" });
    expect(onReport).toHaveBeenCalledTimes(1);
    const report = onReport.mock.calls[0]?.[0];
    expect(report).toMatchObject({
      reason: "invalid",
      path: "/kml/Placemark/visibility",
      message: 'expected a boolean, got "yes"',
    });
    expect(report?.error).toBeInstanceOf(XmlDataError);
  });

  it("keeps the first of two where KML has one", () => {
    const { feature, reports } = reporting(placemark("<name>a</name><name>b</name>"), options);
    expect(feature).toEqual({ kind: "Placemark", name: "a" });
    expect(reports).toEqual(["tooMany /kml/Placemark/name[1]"]);
  });

  it("leaves out what misses something it needs", () => {
    const data = `<ExtendedData><Data name="a"/><Data name="b"><value>1</value></Data></ExtendedData>`;
    const { feature, reports } = reporting(placemark(data), options);
    expect(feature).toEqual({
      kind: "Placemark",
      ExtendedData: { Data: [{ name: "b", value: "1" }] },
    });
    expect(reports).toEqual(["invalid /kml/Placemark/ExtendedData/Data[0]"]);
  });

  it("never gives an optional element its default", () => {
    const style = `<Style><LineStyle><width>2</width><gx:outerWidth>foo</gx:outerWidth></LineStyle></Style>`;
    const { feature, reports } = reporting(placemark(style), options);
    expect(feature?.AbstractStyleSelectorGroup).toEqual([
      { kind: "Style", LineStyle: { width: 2 } },
    ]);
    expect(reports).toHaveLength(1);
  });

  it("still forgives what the default read options do", () => {
    const xml = kml(
      "<Placemark><visibility>TRUE</visibility><open>maybe</open></Placemark>",
      `xmlns="http://earth.google.com/kml/2.1"`,
    );
    const { feature, reports } = reporting(xml, options);
    expect(feature).toEqual({ kind: "Placemark", visibility: true });
    expect(reports).toEqual(["invalid /kml/Placemark/open"]);
  });

  it("goes with other read options", () => {
    const { feature, reports } = reporting(placemark("<visibility>TRUE</visibility>"), {
      ...options,
      read: strictReadOptions,
    });
    expect(feature).toEqual({ kind: "Placemark" });
    expect(reports).toEqual(["invalid /kml/Placemark/visibility"]);
  });

  it("gives a document that is read again in strict mode without a change", () => {
    const { document } = reporting(
      kml(
        `<Document><name>d</name><open>?</open><Placemark><name>a</name><name>b</name><Point><extrude>x</extrude><coordinates>1,2</coordinates></Point></Placemark></Document>`,
      ),
      options,
    );
    expect(parseKml(buildKml(document, adapter), adapter, { read: strictReadOptions })).toEqual(
      document,
    );
  });

  it("rejects what is not a <kml> element, or not XML", () => {
    expect(() => reporting("<gpx/>", options)).toThrow(XmlDataError);
    expect(() => reporting("<kml><Placemark></kml>", options)).toThrow("Placemark");
  });

  it("is a TypeError without onReport", () => {
    expect(() => parseKml(kml(""), adapter, options)).toThrow(TypeError);
  });

  it("throws when it is not set, or set to throw", () => {
    const xml = placemark("<visibility>yes</visibility>");
    const onReport = vi.fn();
    expect(() => parseKml(xml, adapter, { errors: "throw", onReport })).toThrow(XmlDataError);
    expect(onReport).not.toHaveBeenCalled();
  });

  it("is for the KML of a KMZ too", async () => {
    const reports: string[] = [];
    const xml = placemark("<name>a</name><visibility>yes</visibility>");
    const { document } = await parseKml(new Uint8Array(), adapter, {
      zip: fakeZip([["doc.kml", xml]]),
      ...options,
      onReport: ({ path }) => reports.push(path),
    });
    expect(document.kml.AbstractFeatureGroup).toEqual({ kind: "Placemark", name: "a" });
    expect(reports).toEqual(["/kml/Placemark/visibility"]);
  });

  it.each([
    ["kml22-gx", parseKml22Gx],
    ["kml23", parseKml23],
  ] as const)("is an option of @kml-ts/parser/%s too", (_name, parse) => {
    const onReport = vi.fn();
    const xml = placemark("<name>a</name><visibility>yes</visibility>");
    expect(parse(xml, adapter, { ...options, onReport }).AbstractFeatureGroup).toEqual({
      kind: "Placemark",
      name: "a",
    });
    expect(onReport).toHaveBeenCalledTimes(1);
  });
});

describe("a whole number that a number cannot hold", () => {
  const xml = kml("<GroundOverlay><drawOrder>9007199254740993</drawOrder></GroundOverlay>");

  it("is rounded by default", () => {
    const { feature, reports } = reporting(xml);
    expect(feature).toEqual({ kind: "GroundOverlay", drawOrder: 9007199254740992 });
    expect(reports).toEqual([]);
  });

  it("is an error with the strict options", () => {
    expect(() => parseKml(xml, adapter, { read: strictReadOptions })).toThrow(XmlDataError);
  });
});

describe("the types", () => {
  it("are those of the generated parsers", () => {
    expectTypeOf<KmlReadReport>().toEqualTypeOf<XmlReadReport>();
  });
});
