import { describe, expect, it } from "vitest";

import { toGeoJson } from "../src/index.js";
import { kml } from "./helpers.js";

function propertiesOf(body: string, before = ""): Record<string, unknown> | undefined {
  return toGeoJson(kml(`<Document>${before}<Placemark>${body}</Placemark></Document>`), {
    style: false,
  }).features[0]?.properties;
}

const schemaData = (url: string) => `<ExtendedData><SchemaData schemaUrl="${url}">
  <SimpleData name="i">7</SimpleData><SimpleData name="d"> 1.5 </SimpleData>
  <SimpleData name="b">1</SimpleData><SimpleData name="t">01</SimpleData>
  <SimpleData name="odd">n/a</SimpleData><SimpleData name="none"></SimpleData>
  <SimpleData name="extra">9</SimpleData></SchemaData></ExtendedData>`;

describe("toGeoJson", () => {
  it("gives a feature for each placemark and ground overlay, in document order", () => {
    const { type, features } = toGeoJson(
      kml(`<Document><Folder><Placemark id="a"/><GroundOverlay id="b"/></Folder>
        <ScreenOverlay id="x"/><NetworkLink id="y"/>
        <Folder><Folder><Placemark id="c"/></Folder></Folder><Placemark/></Document>`),
    );
    expect(type).toBe("FeatureCollection");
    expect(features.map(({ id }) => id)).toEqual(["a", "b", "c", undefined]);
    expect("id" in (features[3] ?? {})).toBe(false);
  });

  it("gives no features for a document without any", () => {
    expect(toGeoJson(kml(""))).toEqual({ type: "FeatureCollection", features: [] });
  });
});

describe("the properties of a feature", () => {
  it("are those of the KML that are there", () => {
    expect(propertiesOf("")).toEqual({});
    expect(
      propertiesOf(`<name>n</name><visibility>0</visibility><open>1</open><address>a</address>
        <phoneNumber>p</phoneNumber><description><![CDATA[<b>d</b>]]></description>`),
    ).toEqual({
      name: "n",
      visibility: false,
      open: true,
      address: "a",
      phoneNumber: "p",
      description: "<b>d</b>",
    });
  });

  it("have its time", () => {
    expect(propertiesOf("<TimeStamp><when>2020</when></TimeStamp>")).toEqual({ timestamp: "2020" });
    expect(propertiesOf("<gx:TimeStamp><when>2020</when></gx:TimeStamp>")).toEqual({});
    expect(propertiesOf("<TimeSpan><begin>2020</begin></TimeSpan>")).toEqual({
      timespan: { begin: "2020" },
    });
  });

  it("have its extended data", () => {
    expect(
      propertiesOf(`<ExtendedData><Data name="a"><value>1</value></Data>
        <Data name="b"><displayName>B</displayName><value>x</value></Data></ExtendedData>`),
    ).toEqual({ a: "1", b: "x" });
  });

  it("have typed values where a Schema gives the type", () => {
    const schema = `<Schema name="S" id="s"><SimpleField type="int" name="i"/>
      <SimpleField type="double" name="d"/><SimpleField type="bool" name="b"/>
      <SimpleField type="string" name="t"/><SimpleField type="float" name="odd"/>
      <SimpleField type="float" name="none"/></Schema>`;
    expect(propertiesOf(schemaData("#s"), schema)).toEqual({
      i: 7,
      d: 1.5,
      b: true,
      t: "01",
      odd: "n/a",
      none: null,
      extra: "9",
    });
    expect(propertiesOf(schemaData("#gone"), schema)).toMatchObject({ i: "7", b: "1" });
  });

  it("keep the name and the time of the feature when its data has the same names", () => {
    const data = `<ExtendedData><Data name="name"><value>other</value></Data>
      <Data name="__proto__"><value>p</value></Data></ExtendedData>`;
    const properties = propertiesOf(`<name>n</name>${data}`);
    expect(properties?.["name"]).toBe("n");
    expect(Object.keys(properties ?? {})).toContain("__proto__");
  });
});
