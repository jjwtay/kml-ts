import * as kml22Gx from "@kml-ts/parser/kml22-gx";
import * as kml23 from "@kml-ts/parser/kml23";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  buildKmz,
  parseKml,
  type BuildKmlOptions,
  type BuildKmzOptions,
} from "../src/index.js";
import { KML_22_GX_NAMESAKES } from "./fixtures/documents.js";
import { asVersion } from "./fixtures/kml-files.js";
import { fakeZip } from "./helpers/fake-zip.js";
import { kmlTree } from "./helpers/kml-tree.js";

const KML = "http://www.opengis.net/kml/2.2";
const HOME = `<kml xmlns="${KML}"><Placemark><name>Home</name></Placemark></kml>`;

describe.each(["2.2", "2.3"] as const)("the prefix of the elements in KML %s", (version) => {
  const xml = asVersion(HOME, version);
  const document = parseKml(xml, adapter);

  it("is none by default", () => {
    const built = buildKml(document, adapter);
    expect(built).toMatch(/^<kml /);
    expect(built).toContain(`xmlns="${KML}"`);
    expect(built).toContain("<Placemark><name>Home</name></Placemark>");
    expect(buildKml(document, adapter, {})).toBe(built);
    expect(buildKml(document, adapter, { prefix: "" })).toBe(built);
  });

  it.each(["kml", "k"])("is %s when that is given", (prefix) => {
    const built = buildKml(document, adapter, { prefix });
    expect(built).toContain(`<${prefix}:kml `);
    expect(built).toContain(`xmlns:${prefix}="${KML}"`);
    expect(built).toContain(`<${prefix}:name>Home</${prefix}:name>`);
    expect(kmlTree(built, adapter)).toEqual(kmlTree(xml, adapter));
  });

  it.each(["atom", "xsi", "not valid"])("cannot be %s", (prefix) => {
    expect(() => buildKml(document, adapter, { prefix })).toThrow(TypeError);
  });

  it("does not put data without a namespace in the KML namespace", () => {
    const data = asVersion(
      `<k:kml xmlns:k="${KML}"><k:Placemark><k:ExtendedData><rooms>4</rooms></k:ExtendedData></k:Placemark></k:kml>`,
      version,
    );
    const built = buildKml(parseKml(data, adapter), adapter);
    expect(built).toContain('<rooms xmlns="">4</rooms>');
    expect(kmlTree(built, adapter)).toEqual(kmlTree(data, adapter));
  });
});

describe("the prefix option", () => {
  it("leaves the gx prefix as it is", () => {
    const document = parseKml(KML_22_GX_NAMESAKES, adapter);
    expect(buildKml(document, adapter)).toContain("<gx:TimeSpan>");
    expect(buildKml(document, adapter, { prefix: "kml" })).toContain("<gx:TimeSpan>");
    expect(() => buildKml(document, adapter, { prefix: "gx" })).toThrow(TypeError);
  });

  it("is an option of the entry points for one version too", () => {
    const old = kml22Gx.parseKml(HOME, adapter);
    expect(kml22Gx.buildKml(old, adapter)).toContain("<name>Home</name>");
    expect(kml22Gx.buildKml(old, adapter, { prefix: "kml" })).toContain("<kml:name>");
    const current = kml23.parseKml(asVersion(HOME, "2.3"), adapter);
    expect(kml23.buildKml(current, adapter)).toContain("<name>Home</name>");
    expect(kml23.buildKml(current, adapter, { prefix: "kml" })).toContain("<kml:name>");
    expectTypeOf(kml23.buildKml).parameter(2).toEqualTypeOf<BuildKmlOptions | undefined>();
    expectTypeOf(kml22Gx.buildKml).parameter(2).toEqualTypeOf<BuildKmlOptions | undefined>();
  });

  it("is an option of buildKmz", async () => {
    const document = parseKml(HOME, adapter);
    const zip = fakeZip();
    await buildKmz({ document }, adapter, { zip });
    await buildKmz({ document }, adapter, { zip, prefix: "kml" });
    const texts = zip.written.map((files) => new TextDecoder().decode(files[0]?.bytes));
    expect(texts[0]).toContain("<name>Home</name>");
    expect(texts[1]).toContain("<kml:name>Home</kml:name>");
    expectTypeOf<BuildKmzOptions>().toExtend<BuildKmlOptions>();
  });
});

describe("a KML 2.3 document in a namespace KML had before", () => {
  it.each(["", "kml"])("is built in the KML namespace, with the prefix %j", (prefix) => {
    const colon = prefix === "" ? "" : ":";
    const old =
      `<${prefix}${colon}kml xmlns${colon}${prefix}="http://earth.google.com/kml/2.2" version="2.3">` +
      `<${prefix}${colon}Placemark/></${prefix}${colon}kml>`;
    const built = kmlTree(buildKml(parseKml(old, adapter), adapter), adapter);
    const current = old.replace("http://earth.google.com/kml/2.2", KML);
    expect(built).toEqual(kmlTree(current, adapter));
  });
});
