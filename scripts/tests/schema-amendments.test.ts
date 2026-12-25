import { describe, expect, it } from "vitest";

import { amendedSchema } from "../generate/schema-amendments.ts";

const GX = "https://developers.google.com/kml/schema/kml22gx.xsd";
const KML = "http://schemas.opengis.net/kml/2.2.0/ogckml22.xsd";
const HORIZ_FOV = `<element name="horizFov" type="kml:anglepos180Type"/>`;
const VIEW = `<element ref="kml:AbstractViewSimpleExtensionGroup"/>
  <element name="AbstractViewSimpleExtensionGroup"/>`;
const MODES = `<simpleType name="altitudeModeEnumType">
    <restriction base="string">
      <enumeration value="clampToSeaFloor"/>
      <enumeration value="relativeToSeaFloor"/>
    </restriction>`;

describe("amendedSchema", () => {
  it("gives gx:altitudeMode the values of altitudeMode that Google documents", () => {
    const amended = amendedSchema(GX, `<schema>${HORIZ_FOV}${MODES}</simpleType></schema>`);
    expect([...amended.matchAll(/enumeration value="(\w+)"/g)].map((match) => match[1])).toEqual([
      "clampToSeaFloor",
      "relativeToSeaFloor",
      "clampToGround",
      "relativeToGround",
      "absolute",
    ]);
  });

  it("adds gx:fovy to the views, as a group of its own beside that of gx:horizFov", () => {
    expect(amendedSchema(GX, HORIZ_FOV + MODES)).toMatch(
      /<element name="fovy" type="kml:anglepos180Type"\s+substitutionGroup="kml:AbstractViewFovyGroup"/,
    );
    const amended = amendedSchema(KML, VIEW);
    expect(amended).toContain(`<element name="AbstractViewFovyGroup" abstract="true"`);
    expect(amended).toMatch(/<element ref="kml:AbstractViewFovyGroup" minOccurs="0"/);
  });

  it("does not change a schema without amendments", () => {
    expect(amendedSchema("http://example.com/a.xsd", MODES)).toBe(MODES);
  });

  it("throws when the schema does not have what is amended exactly once", () => {
    expect(() => amendedSchema(GX, "<schema/>")).toThrow(/kml22gx\.xsd: .*found 0/);
    expect(() => amendedSchema(GX, HORIZ_FOV + MODES + MODES)).toThrow(/found 2/);
  });
});
