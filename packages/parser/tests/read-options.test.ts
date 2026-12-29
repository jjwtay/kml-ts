import { XmlDataError, type XmlReadOptions } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildKml,
  defaultReadOptions,
  detectKmlVersion,
  parseKml,
  strictReadOptions,
  type KmlReadOptions,
  type ParseKmlOptions,
} from "../src/index.js";
import { fakeZip } from "./helpers/fake-zip.js";

const KML_NAMESPACE = "http://www.opengis.net/kml/2.2";

/** A `<kml>` element in `namespace` holding one placemark with `content`. */
function placemark(content: string, namespace = `xmlns="${KML_NAMESPACE}"`): string {
  return `<kml ${namespace}><Placemark><name>Home</name>${content}</Placemark></kml>`;
}

const OLD_NAMESPACES = [
  "http://earth.google.com/kml/2.0",
  "http://earth.google.com/kml/2.1",
  "http://earth.google.com/kml/2.2",
] as const;

/** Content that is not valid KML, and what it is read as by default. */
const SLOPPY = [
  ["a boolean in capitals", "<visibility>TRUE</visibility>", { visibility: true }],
  ["a boolean with a capital", "<open>False</open>", { open: false }],
  ["an empty boolean", "<visibility/>", {}],
  [
    "an empty number",
    "<Camera><heading> </heading></Camera>",
    { AbstractViewGroup: { kind: "Camera" } },
  ],
  [
    "an empty enumeration",
    "<Style><LineStyle><colorMode/></LineStyle></Style>",
    { AbstractStyleSelectorGroup: [{ kind: "Style", LineStyle: {} }] },
  ],
] as const;

const GX_NAMESPACES = `xmlns="${KML_NAMESPACE}" xmlns:gx="http://www.google.com/kml/ext/2.2"`;

/** Empty elements that are read as an object with a value, and what is left. */
const EMPTY_GX_VALUES = [
  [
    "<altitudeMode>",
    "<Point><altitudeMode/><coordinates>1,2</coordinates></Point>",
    { AbstractGeometryGroup: { kind: "Point", coordinates: ["1,2"] } },
  ],
  [
    "<altitudeMode> with white space",
    "<Point><altitudeMode> </altitudeMode></Point>",
    { AbstractGeometryGroup: { kind: "Point" } },
  ],
  [
    "<gx:altitudeMode>",
    "<LookAt><gx:altitudeMode/></LookAt>",
    { AbstractViewGroup: { kind: "LookAt" } },
  ],
  [
    "<gx:altitudeOffset>",
    "<LineString><gx:altitudeOffset/></LineString>",
    { AbstractGeometryGroup: { kind: "LineString" } },
  ],
  [
    "<gx:drawOrder>",
    "<LineString><gx:drawOrder/></LineString>",
    { AbstractGeometryGroup: { kind: "LineString" } },
  ],
  ["<gx:balloonVisibility>", "<gx:balloonVisibility/>", {}],
  ["<gx:rank>", "<gx:rank/>", {}],
  [
    "<gx:outerWidth> and <gx:physicalWidth>",
    "<Style><LineStyle><gx:outerWidth/><gx:physicalWidth/></LineStyle></Style>",
    { AbstractStyleSelectorGroup: [{ kind: "Style", LineStyle: {} }] },
  ],
  [
    "<gx:x>, <gx:y>, <gx:w> and <gx:h>",
    "<Style><IconStyle><Icon><gx:x/><gx:y/><gx:w/><gx:h/></Icon></IconStyle></Style>",
    { AbstractStyleSelectorGroup: [{ kind: "Style", IconStyle: { Icon: {} } }] },
  ],
] as const;

describe("reading with the default options", () => {
  it.each(OLD_NAMESPACES)("reads a document in the namespace %s as KML 2.2", (namespace) => {
    const document = parseKml(placemark("", `xmlns="${namespace}"`), adapter);
    expect(document).toEqual(parseKml(placemark(""), adapter));
    expect(document.version).toBe("2.2");
  });

  it("reads a document in no namespace", () => {
    expect(parseKml(placemark("", ""), adapter)).toEqual(parseKml(placemark(""), adapter));
  });

  it("reads an old namespace under a prefix", () => {
    const xml = `<k:kml xmlns:k="http://earth.google.com/kml/2.1"><k:Placemark><k:name>Home</k:name></k:Placemark></k:kml>`;
    expect(parseKml(xml, adapter)).toEqual(parseKml(placemark(""), adapter));
  });

  it("reads a document in an old namespace as 2.3 when it says so", () => {
    const xml = `<kml xmlns="http://earth.google.com/kml/2.2" version="2.3"><Placemark><Track/></Placemark></kml>`;
    expect(detectKmlVersion(xml, adapter)).toBe("2.3");
    expect(parseKml(xml, adapter)).toMatchObject({
      version: "2.3",
      kml: { AbstractFeatureGroup: { AbstractGeometryGroup: { kind: "Track" } } },
    });
  });

  it.each(SLOPPY)("reads %s", (_, content, expected) => {
    const { kml } = parseKml(placemark(content), adapter);
    expect(kml.AbstractFeatureGroup).toEqual({ kind: "Placemark", name: "Home", ...expected });
  });

  it("reads a boolean with white space around it", () => {
    const { kml } = parseKml(placemark("<visibility>\n  1\n</visibility>"), adapter);
    expect(kml.AbstractFeatureGroup).toMatchObject({ visibility: true });
  });

  it("reads an empty <altitudeMode/> of KML 2.3", () => {
    const xml = `<kml xmlns="${KML_NAMESPACE}" version="2.3"><Placemark><Point><altitudeMode/></Point></Placemark></kml>`;
    expect(parseKml(xml, adapter).kml.AbstractFeatureGroup).toMatchObject({
      AbstractGeometryGroup: { kind: "Point" },
    });
  });

  it.each(EMPTY_GX_VALUES)("leaves out an empty %s of KML 2.2 with gx", (_, content, expected) => {
    const xml = placemark(content, GX_NAMESPACES);
    const { kml } = parseKml(xml, adapter);
    expect(kml.AbstractFeatureGroup).toEqual({ kind: "Placemark", name: "Home", ...expected });
    expect(() => parseKml(xml, adapter, { read: strictReadOptions })).toThrow(XmlDataError);
  });

  it("keeps the gx values beside an empty one", () => {
    const xml = placemark(
      "<gx:balloonVisibility/><gx:balloonVisibility>1</gx:balloonVisibility>",
      GX_NAMESPACES,
    );
    expect(parseKml(xml, adapter).kml.AbstractFeatureGroup).toMatchObject({
      AbstractFeatureSimpleExtensionGroup: [{ kind: "gx:balloonVisibility", value: true }],
    });
  });

  // An empty element still counts towards the one that is allowed:
  // https://github.com/jjwtay/xmlez/issues/15
  it.each([
    ["<visibility/><visibility>1</visibility>"],
    ["<Point><altitudeMode/><gx:altitudeMode>clampToSeaFloor</gx:altitudeMode></Point>"],
  ])("has an error for an empty element beside one with a value: %s", (content) => {
    const xml = placemark(content, GX_NAMESPACES);
    expect(() => parseKml(xml, adapter, { errors: "throw" })).toThrow(
      /expected at most one .*, found 2/,
    );
  });

  it("has an error for a value no option covers", () => {
    expect(() =>
      parseKml(placemark("<visibility>yes</visibility>"), adapter, { errors: "throw" }),
    ).toThrow(XmlDataError);
  });

  it("builds the KML namespace and canonical values from what it read", () => {
    const xml = placemark("<visibility>TRUE</visibility><open/>", `xmlns="${OLD_NAMESPACES[1]}"`);
    const built = buildKml(parseKml(xml, adapter), adapter);
    expect(built).toContain(`xmlns="${KML_NAMESPACE}"`);
    expect(built).toContain("<visibility>true</visibility>");
    expect(built).not.toContain("earth.google.com");
    expect(built).not.toContain("<open");
    expect(parseKml(built, adapter, { read: strictReadOptions })).toEqual(parseKml(xml, adapter));
  });

  it("reads the main file of a KMZ the same way", async () => {
    const xml = placemark("<visibility>TRUE</visibility>", `xmlns="${OLD_NAMESPACES[1]}"`);
    const zip = fakeZip([["doc.kml", xml]]);
    const kmz = await parseKml(new Uint8Array([80, 75, 3, 4]), adapter, { zip });
    expect(kmz.document).toEqual(parseKml(xml, adapter));
  });
});

/** A placemark whose `<LookAt>` has `content`. */
function lookAt(content: string): string {
  return placemark(`<LookAt>${content}</LookAt>`, GX_NAMESPACES);
}

describe("reading both <altitudeMode> and <gx:altitudeMode>", () => {
  const KML_MODE = "<altitudeMode>relativeToGround</altitudeMode>";
  const GX_MODE = "<gx:altitudeMode>relativeToSeaFloor</gx:altitudeMode>";
  const kept = {
    AbstractViewGroup: {
      kind: "LookAt",
      altitudeModeGroup: { kind: "altitudeMode", value: "relativeToGround" },
    },
  };

  it.each([
    ["first", KML_MODE + GX_MODE],
    ["last", GX_MODE + KML_MODE],
  ])("keeps <altitudeMode> when it comes %s", (_, content) => {
    const { kml } = parseKml(lookAt(content), adapter);
    expect(kml.AbstractFeatureGroup).toEqual({ kind: "Placemark", name: "Home", ...kept });
  });

  it("keeps it in a document in an old namespace", () => {
    const namespaces = GX_NAMESPACES.replace(KML_NAMESPACE, OLD_NAMESPACES[1]);
    const xml = placemark(`<LookAt>${KML_MODE}${GX_MODE}</LookAt>`, namespaces);
    expect(parseKml(xml, adapter).kml.AbstractFeatureGroup).toMatchObject(kept);
  });

  it("reads <gx:altitudeMode> when it is the only one", () => {
    expect(parseKml(lookAt(GX_MODE), adapter).kml.AbstractFeatureGroup).toMatchObject({
      AbstractViewGroup: {
        altitudeModeGroup: { kind: "gx:altitudeMode", value: "relativeToSeaFloor" },
      },
    });
  });

  it("builds valid KML, without the one left out", () => {
    const built = buildKml(parseKml(lookAt(KML_MODE + GX_MODE), adapter), adapter);
    expect(built).toContain("relativeToGround");
    expect(built).not.toContain("relativeToSeaFloor");
    expect(() => parseKml(built, adapter, { read: strictReadOptions })).not.toThrow();
  });

  it("can prefer <gx:altitudeMode>", () => {
    const read: KmlReadOptions = {
      ...defaultReadOptions,
      preferElements: ["{http://www.google.com/kml/ext/2.2}altitudeMode"],
    };
    const { kml } = parseKml(lookAt(KML_MODE + GX_MODE), adapter, { read });
    expect(kml.AbstractFeatureGroup).toMatchObject({
      AbstractViewGroup: { altitudeModeGroup: { value: "relativeToSeaFloor" } },
    });
  });

  it("throws with strictReadOptions, and names the two apart", () => {
    const read = strictReadOptions;
    expect(() => parseKml(lookAt(KML_MODE + GX_MODE), adapter, { read })).toThrow(
      /at most one of .*kml\/2\.2\}altitudeMode.*kml\/ext\/2\.2\}altitudeMode/,
    );
  });

  it.each([
    ["two <altitudeMode>", `<LookAt>${KML_MODE}${KML_MODE}</LookAt>`],
    [
      "two geometries with coordinates",
      "<Point><coordinates>1,2</coordinates></Point><LineString><coordinates>1,2 3,4</coordinates></LineString>",
    ],
    ["two views", "<LookAt/><Camera/>"],
    ["two times", "<TimeStamp/><TimeSpan/>"],
  ])("has an error for %s", (_, content) => {
    const xml = placemark(content, GX_NAMESPACES);
    expect(() => parseKml(xml, adapter, { errors: "throw" })).toThrow(/at most one/);
  });
});

describe("reading with strictReadOptions", () => {
  const options: ParseKmlOptions = { read: strictReadOptions };

  it.each([...OLD_NAMESPACES, ""])("rejects a document in the namespace '%s'", (namespace) => {
    const xml = placemark("", namespace === "" ? "" : `xmlns="${namespace}"`);
    expect(() => parseKml(xml, adapter, options)).toThrow(/expected root/);
  });

  it.each(SLOPPY)("rejects %s", (_, content) => {
    expect(() => parseKml(placemark(content), adapter, options)).toThrow(XmlDataError);
  });

  it("reads valid KML to the same document as the default options", () => {
    const xml = placemark("<visibility>1</visibility>");
    expect(parseKml(xml, adapter, options)).toEqual(parseKml(xml, adapter));
  });

  it("rejects a KMZ whose main file is not valid KML", async () => {
    const zip = fakeZip([["doc.kml", placemark("<visibility>TRUE</visibility>")]]);
    const kmz = new Uint8Array([80, 75, 3, 4]);
    await expect(parseKml(kmz, adapter, { zip, read: strictReadOptions })).rejects.toThrow(
      XmlDataError,
    );
  });
});

describe("reading with options of one's own", () => {
  it("takes them in place of the defaults, not merged with them", () => {
    const xml = placemark("<visibility>TRUE</visibility>");
    expect(() => parseKml(xml, adapter, { read: {} })).toThrow(XmlDataError);
    expect(() => parseKml(xml, adapter, { read: { emptyScalars: "absent" } })).toThrow(
      XmlDataError,
    );
  });

  it("changes one of the defaults by spreading them", () => {
    const read: KmlReadOptions = { ...defaultReadOptions, booleans: "exact", errors: "throw" };
    const old = `xmlns="${OLD_NAMESPACES[1]}"`;
    expect(parseKml(placemark("<open/>", old), adapter, { read }).version).toBe("2.2");
    expect(() =>
      parseKml(placemark("<visibility>TRUE</visibility>", old), adapter, { read }),
    ).toThrow(/expected a boolean/);
  });

  it("reads a namespace of one's own as KML", () => {
    const read: KmlReadOptions = { namespaceAliases: { "urn:mine": KML_NAMESPACE } };
    const xml = placemark("", 'xmlns="urn:mine"');
    expect(parseKml(xml, adapter, { read })).toEqual(parseKml(placemark(""), adapter));
  });

  it("throws a TypeError, not an XmlDataError, when an alias reads a namespace as none", () => {
    const read: KmlReadOptions = { namespaceAliases: { "urn:mine": "" } };
    expect(() => parseKml(placemark(""), adapter, { read })).toThrow(TypeError);
  });
});

describe("the read options", () => {
  it("are, by default, the old namespaces, booleans in any case, empty values left out and altitudeMode", () => {
    expect(defaultReadOptions).toEqual({
      namespaceAliases: {
        "": KML_NAMESPACE,
        "http://earth.google.com/kml/2.0": KML_NAMESPACE,
        "http://earth.google.com/kml/2.1": KML_NAMESPACE,
        "http://earth.google.com/kml/2.2": KML_NAMESPACE,
      },
      unknownRootNamespace: "kml",
      booleans: "ignoreCase",
      emptyScalars: "absent",
      inexactIntegers: "round",
      preferElements: [`{${KML_NAMESPACE}}altitudeMode`],
      cascadingStyles: "style",
      emptyGeometries: "leaveOut",
      tracks: "anyNamespace",
      severalFeatures: "document",
      severalHoles: "split",
      errors: "ignore",
    });
  });

  it("are, when strict, what the schema says", () => {
    expect(strictReadOptions).toEqual({
      namespaceAliases: {},
      unknownRootNamespace: "error",
      booleans: "exact",
      emptyScalars: "error",
      inexactIntegers: "error",
      preferElements: [],
      cascadingStyles: "leaveOut",
      emptyGeometries: "keep",
      tracks: "gxOnly",
      severalFeatures: "error",
      severalHoles: "error",
      errors: "throw",
    });
  });

  it("cannot be changed", () => {
    expect(Object.isFrozen(defaultReadOptions)).toBe(true);
    expect(Object.isFrozen(defaultReadOptions.namespaceAliases)).toBe(true);
    expect(Object.isFrozen(defaultReadOptions.preferElements)).toBe(true);
    expect(Object.isFrozen(strictReadOptions)).toBe(true);
    expect(Object.isFrozen(strictReadOptions.preferElements)).toBe(true);
  });

  it("are the read options of the generated parsers, and seven of our own", () => {
    expectTypeOf<
      Omit<
        KmlReadOptions,
        | "unknownRootNamespace"
        | "cascadingStyles"
        | "emptyGeometries"
        | "tracks"
        | "severalFeatures"
        | "severalHoles"
        | "errors"
      >
    >().toEqualTypeOf<Omit<XmlReadOptions, "errors" | "onReport" | "unknownMembers">>();
    expectTypeOf(defaultReadOptions).toExtend<KmlReadOptions>();
    expectTypeOf(strictReadOptions).toExtend<KmlReadOptions>();
    expectTypeOf<ParseKmlOptions["read"]>().toEqualTypeOf<KmlReadOptions | undefined>();
  });
});
