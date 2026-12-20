import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { detectKmlVersion, type KmlVersion } from "../src/index.js";
import { emptyKml, KML_22_GX, KML_23 } from "./fixtures/documents.js";

describe("detectKmlVersion", () => {
  it("returns a KmlVersion", () => {
    expectTypeOf(detectKmlVersion).returns.toEqualTypeOf<KmlVersion>();
    expectTypeOf<KmlVersion>().toEqualTypeOf<"2.2" | "2.3">();
  });

  it("reads a document without a version attribute as 2.2", () => {
    expect(detectKmlVersion(KML_22_GX, adapter)).toBe("2.2");
  });

  it("reads version 2.3 and its patch versions as 2.3", () => {
    expect(detectKmlVersion(KML_23, adapter)).toBe("2.3");
    expect(detectKmlVersion(emptyKml('version="2.3.0"'), adapter)).toBe("2.3");
  });

  it("reads any other version as 2.2", () => {
    expect(detectKmlVersion(emptyKml('version="2.2"'), adapter)).toBe("2.2");
    expect(detectKmlVersion(emptyKml('version="2.2.0"'), adapter)).toBe("2.2");
    expect(detectKmlVersion(emptyKml('version="2.30"'), adapter)).toBe("2.2");
  });
});
