import { describe, expect, it } from "vitest";

import { amendedSchema } from "../generate/schema-amendments.ts";

const GX = "https://developers.google.com/kml/schema/kml22gx.xsd";
const MODES = `<simpleType name="altitudeModeEnumType">
    <restriction base="string">
      <enumeration value="clampToSeaFloor"/>
      <enumeration value="relativeToSeaFloor"/>
    </restriction>`;

describe("amendedSchema", () => {
  it("gives gx:altitudeMode the values of altitudeMode that Google documents", () => {
    const amended = amendedSchema(GX, `<schema>${MODES}</simpleType></schema>`);
    expect([...amended.matchAll(/enumeration value="(\w+)"/g)].map((match) => match[1])).toEqual([
      "clampToSeaFloor",
      "relativeToSeaFloor",
      "clampToGround",
      "relativeToGround",
      "absolute",
    ]);
  });

  it("does not change a schema without amendments", () => {
    expect(amendedSchema("http://example.com/a.xsd", MODES)).toBe(MODES);
  });

  it("throws when the schema does not have what is amended exactly once", () => {
    expect(() => amendedSchema(GX, "<schema/>")).toThrow(/kml22gx\.xsd: .*found 0/);
    expect(() => amendedSchema(GX, MODES + MODES)).toThrow(/found 2/);
  });
});
