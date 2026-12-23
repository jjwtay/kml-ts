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
import { fakeZip } from "./helpers/fake-zip.js";

const KML = "http://www.opengis.net/kml/2.2";
const NAMESPACES = `xmlns="${KML}" xmlns:gx="http://www.google.com/kml/ext/2.2" xmlns:kml="${KML}"`;

const LINE_STYLE = "<LineStyle><color>ff0000ff</color><width>5</width></LineStyle>";
const STYLE = { kind: "Style", id: "a", LineStyle: { color: "ff0000ff", width: 5 } };

const inDocument = (content: string, attributes = NAMESPACES) =>
  `<kml ${attributes}><Document>${content}</Document></kml>`;

/** A `<gx:CascadingStyle>` as Google Earth on the web writes it. */
const cascading = (content: string, attributes = 'kml:id="a"') =>
  `<gx:CascadingStyle ${attributes}>${content}</gx:CascadingStyle>`;

const WEB_STYLE = cascading(`<Style>${LINE_STYLE}</Style>`);
const WEB = inDocument(WEB_STYLE);

/** The styles of the document in `xml`, and the reports as their reason and path. */
function read(xml: string, options: ParseKmlTextOptions = {}) {
  const reports: string[] = [];
  const { kml } = parseKml(xml, adapter, {
    ...options,
    onReport: ({ reason, path }) => reports.push(`${reason} ${path}`),
  });
  const document = kml.AbstractFeatureGroup;
  const styles = document?.kind === "Document" ? document.AbstractStyleSelectorGroup : undefined;
  return { styles, reports };
}

describe("reading <gx:CascadingStyle>", () => {
  it("reads the <Style> in it, with its id", () => {
    expect(read(WEB)).toEqual({ styles: [STYLE], reports: [] });
  });

  it("resolves the style through a <StyleMap>", () => {
    const xml = inDocument(
      `${WEB_STYLE}
      <StyleMap id="m"><Pair><key>normal</key><styleUrl>#a</styleUrl></Pair></StyleMap>
      <Placemark><styleUrl>#m</styleUrl></Placemark>`,
    );
    const document = parseKml(xml, adapter);
    const feature = document.kml.AbstractFeatureGroup;
    const [placemark] = feature?.kind === "Document" ? (feature.AbstractFeatureGroup ?? []) : [];
    if (placemark === undefined) {
      throw new Error("no placemark");
    }
    expect(styleResolver(document)(placemark)).toMatchObject({
      style: { id: "a", LineStyle: { width: 5 } },
    });
  });

  it("keeps the order of the styles", () => {
    const xml = inDocument(
      `<Style id="first"/>${cascading("<Style/>")}<StyleMap id="m"/>${cascading("<Style/>", 'kml:id="b"')}`,
    );
    expect(read(xml).styles?.map(({ id }) => id)).toEqual(["first", "a", "m", "b"]);
  });

  it("leaves out its <styleUrl>, and reports it", () => {
    const xml = inDocument(
      cascading(`<styleUrl>https://example.com/#t</styleUrl><Style>${LINE_STYLE}</Style>`),
    );
    expect(read(xml)).toEqual({
      styles: [STYLE],
      reports: ["unknownElement /kml/Document/Style[0]/styleUrl"],
    });
  });

  it("reports a second <Style>, and reads the first", () => {
    const xml = inDocument(cascading(`<Style>${LINE_STYLE}</Style><Style/>`));
    expect(read(xml)).toEqual({
      styles: [STYLE],
      reports: ["unknownElement /kml/Document/Style[0]/Style"],
    });
  });

  it.each([
    ["without a prefix", 'id="a"', "<Style>"],
    ["on the <Style> only", "", '<Style id="a">'],
    ["on both, where styleUrls refer to the outer one", 'kml:id="a"', '<Style id="b">'],
  ])("reads an id %s", (_, attributes, start) => {
    const xml = inDocument(cascading(`${start}${LINE_STYLE}</Style>`, attributes));
    expect(read(xml).styles).toEqual([STYLE]);
  });

  it("finds it by namespace, whatever the prefixes are", () => {
    const xml = `<k:kml xmlns:k="${KML}"><k:Document>
      <g:CascadingStyle xmlns:g="http://www.google.com/kml/ext/2.2" k:id="a">
        <k:Style><k:LineStyle><k:color>ff0000ff</k:color><k:width>5</k:width></k:LineStyle></k:Style>
      </g:CascadingStyle></k:Document></k:kml>`;
    expect(read(xml).styles).toEqual([STYLE]);
  });

  it("reads it in a document in an old namespace", () => {
    const xml = WEB.replaceAll(KML, "http://earth.google.com/kml/2.2");
    expect(read(xml).styles).toEqual([STYLE]);
  });

  it("leaves out one without a <Style>, and reports it", () => {
    expect(read(inDocument(cascading("")))).toEqual({
      styles: undefined,
      reports: ["unknownElement /kml/Document/CascadingStyle"],
    });
  });

  it("reads it with the entry point for KML 2.2, and in a KMZ", async () => {
    const document = parseKml(WEB, adapter);
    expect(parseKml22Gx(WEB, adapter)).toEqual(document.kml);
    const zip = fakeZip([["doc.kml", WEB]]);
    const kmz = await parseKml(new Uint8Array([80, 75, 3, 4]), adapter, { zip });
    expect(kmz.document).toEqual(document);
  });

  it("does not read it in KML 2.3, which has no gx", () => {
    expect(read(inDocument(WEB_STYLE, `${NAMESPACES} version="2.3"`))).toEqual({
      styles: undefined,
      reports: ["unknownElement /kml/Document/CascadingStyle"],
    });
  });

  it("is written as a <Style>, which is valid KML", () => {
    const document = parseKml(WEB, adapter);
    const built = buildKml(document, adapter);
    expect(built).toContain('<Style id="a">');
    expect(built).not.toContain("CascadingStyle");
    expect(parseKml(built, adapter, { read: strictReadOptions })).toStrictEqual(document);
  });
});

describe("the read option cascadingStyles", () => {
  const leftOut = {
    styles: undefined,
    reports: ["unknownElement /kml/Document/CascadingStyle"],
  };

  it.each<[string, KmlReadOptions]>([
    ["strictReadOptions", strictReadOptions],
    ["options that do not have it", { booleans: "ignoreCase" }],
    ['"leaveOut"', { ...defaultReadOptions, cascadingStyles: "leaveOut" }],
  ])("leaves the element out with %s", (_, options) => {
    expect(read(WEB, { read: options })).toEqual(leftOut);
  });

  it('reads the style with "style"', () => {
    const { styles } = read(WEB, { read: { ...strictReadOptions, cascadingStyles: "style" } });
    expect(styles).toEqual([STYLE]);
  });

  it("is typed", () => {
    expectTypeOf<KmlReadOptions["cascadingStyles"]>().toEqualTypeOf<
      "style" | "leaveOut" | undefined
    >();
  });
});
