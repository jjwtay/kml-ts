import { XmlDataError } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  defaultReadOptions,
  parseKml,
  parseKmlStream,
  strictReadOptions,
  type KmlReadOptions,
} from "../src/index.js";
import { parseKml as parseKml22Gx, parseKmlStream as parseKmlStream22Gx } from "../src/kml22-gx.js";
import { parseKml as parseKml23, parseKmlStream as parseKmlStream23 } from "../src/kml23.js";
import { collect } from "./helpers/collect.js";
import { withoutNamespaceDeclarations } from "./helpers/declarations.js";
import { fakeZip } from "./helpers/fake-zip.js";

const KML = "http://www.opengis.net/kml/2.2";
const GX = "http://www.google.com/kml/ext/2.2";

const UNKNOWN = [
  "http://opengis.net",
  "http://opengis.net/kml/2.2",
  "https://www.opengis.net/kml/2.2",
  "http://www.opengis.net/kml/2.2/",
  "http://www.opengis.net/kml/2.3",
  "urn:something-else",
  "toString",
] as const;

const CONTENT = "<Placemark><name>Home</name><visibility>TRUE</visibility></Placemark>";
const kml = (namespace: string, content = CONTENT, attributes = ""): string =>
  `<kml xmlns="${namespace}" ${attributes}>${content}</kml>`;

const without: KmlReadOptions = { ...defaultReadOptions, unknownRootNamespace: "error" };

describe("a <kml> in a namespace that is not known", () => {
  it.each(UNKNOWN)("is read as KML: %s", (namespace) => {
    const reports: unknown[] = [];
    const document = parseKml(kml(namespace), adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(document).toEqual(parseKml(kml(KML), adapter));
    expect(reports).toEqual([]);
  });

  it("is read with a prefix", () => {
    const xml =
      '<k:kml xmlns:k="http://opengis.net"><k:Placemark><k:name>Home</k:name></k:Placemark></k:kml>';
    expect(parseKml(xml, adapter)).toEqual(
      parseKml(kml(KML, "<Placemark><name>Home</name></Placemark>"), adapter),
    );
  });

  it("is read when what is in it has the namespace of KML", () => {
    const content = `<Placemark xmlns="${KML}"><name>Home</name></Placemark>`;
    expect(parseKml(kml("http://opengis.net", content), adapter)).toEqual(
      parseKml(kml(KML, content), adapter),
    );
  });

  it("keeps the elements of gx, and the version", () => {
    const gx = `xmlns:gx="${GX}"`;
    const tour = "<gx:Tour><name>Trip</name></gx:Tour>";
    expect(parseKml(kml("http://opengis.net", tour, gx), adapter)).toEqual(
      parseKml(kml(KML, tour, gx), adapter),
    );
    expect(parseKml(kml("http://opengis.net", "", 'version="2.3"'), adapter).version).toBe("2.3");
  });

  it("has the other read options too", () => {
    const point = "<Point><coordinates/></Point><Point><coordinates>1,2</coordinates></Point>";
    const content = `<Placemark>${point}</Placemark><Placemark><name>B</name></Placemark>`;
    expect(parseKml(kml("http://opengis.net", content), adapter)).toEqual(
      parseKml(kml(KML, content), adapter),
    );
  });

  it("is written in the namespace of KML", () => {
    const xml = buildKml(parseKml(kml("http://opengis.net"), adapter), adapter);
    expect(xml).toContain(`xmlns="${KML}"`);
    expect(xml).not.toContain('"http://opengis.net"');
  });

  it.each([
    ["as the default", '<kml xmlns="http://opengis.net" version="2.3"><Placemark/></kml>'],
    ["with a prefix", '<k:kml xmlns:k="http://opengis.net" version="2.3"><k:Placemark/></k:kml>'],
  ])("is written as valid KML 2.3 too, declared %s", (_, xml) => {
    const built = buildKml(parseKml(xml, adapter), adapter);
    const { version, kml: root } = parseKml(built, adapter, { read: strictReadOptions });
    expect(version).toBe("2.3");
    expect(root.AbstractFeatureGroup?.kind).toBe("Placemark");
  });

  it("is read by the entry points of one version", () => {
    const xml = kml("http://opengis.net");
    expect(parseKml22Gx(xml, adapter)).toEqual(parseKml22Gx(kml(KML), adapter));
    expect(withoutNamespaceDeclarations(parseKml23(xml, adapter))).toEqual(
      withoutNamespaceDeclarations(parseKml23(kml(KML), adapter)),
    );
  });

  it("is read in pieces", async () => {
    const content = `<Document>${CONTENT.repeat(20)}</Document>${CONTENT}`;
    const [wrong, right] = [kml("http://opengis.net", content), kml(KML, content)];
    const options = { pieceLength: 200 };
    const pieces = await collect(parseKmlStream(wrong, adapter, options));
    expect(pieces.length).toBeGreaterThan(2);
    expect(pieces).toEqual(await collect(parseKmlStream(right, adapter, options)));
    expect(await collect(parseKmlStream22Gx(wrong, adapter, options))).toEqual(
      await collect(parseKmlStream22Gx(right, adapter, options)),
    );
    expect(
      withoutNamespaceDeclarations(await collect(parseKmlStream23(wrong, adapter, options))),
    ).toEqual(
      withoutNamespaceDeclarations(await collect(parseKmlStream23(right, adapter, options))),
    );
  });

  it("is read in a KMZ", async () => {
    const zip = fakeZip([["doc.kml", kml("http://opengis.net")]]);
    const { document } = await parseKml(new Uint8Array([80, 75, 3, 4]), adapter, { zip });
    expect(document).toEqual(parseKml(kml(KML), adapter));
  });
});

describe("what is still not read as KML", () => {
  it.each([
    ["another root element", '<gpx xmlns="http://opengis.net"/>'],
    ["a <kml> in the namespace of gx", kml(GX)],
  ])("%s", async (_, xml) => {
    expect(() => parseKml(xml, adapter)).toThrow(XmlDataError);
    await expect(collect(parseKmlStream(xml, adapter))).rejects.toThrow(XmlDataError);
  });

  it("an element in another namespace than that of <kml>", () => {
    const content = '<Placemark><name>A</name><open xmlns="urn:other">1</open></Placemark>';
    expect(parseKml(kml("http://opengis.net", content), adapter)).toEqual(
      parseKml(kml(KML, "<Placemark><name>A</name></Placemark>"), adapter),
    );
  });
});

describe("unknownRootNamespace", () => {
  it('throws with "error", without it and when strict', async () => {
    const xml = kml("http://opengis.net", "");
    for (const read of [without, {}, strictReadOptions]) {
      expect(() => parseKml(xml, adapter, { read })).toThrow(XmlDataError);
      expect(() => parseKml22Gx(xml, adapter, { read })).toThrow(XmlDataError);
      expect(() => parseKml23(xml, adapter, { read })).toThrow(XmlDataError);
      await expect(collect(parseKmlStream(xml, adapter, { read }))).rejects.toThrow(XmlDataError);
    }
  });

  it('leaves the aliases as they are with "error"', () => {
    const old = kml("http://earth.google.com/kml/2.1");
    expect(parseKml(old, adapter, { read: without })).toEqual(parseKml(old, adapter));
  });

  it('reads any namespace, and none, without aliases with "kml"', () => {
    const read: KmlReadOptions = { unknownRootNamespace: "kml" };
    const content = "<Placemark><name>A</name></Placemark>";
    const expected = parseKml(kml(KML, content), adapter);
    expect(parseKml(kml("http://opengis.net", content), adapter, { read })).toEqual(expected);
    expect(parseKml(`<kml>${content}</kml>`, adapter, { read })).toEqual(expected);
  });

  it("is one of two words", () => {
    expectTypeOf<KmlReadOptions["unknownRootNamespace"]>().toEqualTypeOf<
      "kml" | "error" | undefined
    >();
  });
});
