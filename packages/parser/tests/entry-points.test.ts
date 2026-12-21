import type { Kml as Kml22Gx } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";
import * as kml22Gx from "@kml-ts/parser/kml22-gx";
import * as kml23 from "@kml-ts/parser/kml23";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { KML_22_GX, KML_23 } from "./fixtures/documents.js";
import { withoutNamespaceDeclarations } from "./helpers/declarations.js";

describe("@kml-ts/parser/kml22-gx", () => {
  it("parses and builds KML 2.2 without detecting the version", () => {
    const kml = kml22Gx.parseKml(KML_22_GX, adapter);
    expectTypeOf(kml).toEqualTypeOf<Kml22Gx>();
    expect(kml22Gx.parseKml(kml22Gx.buildKml(kml, adapter), adapter)).toEqual(kml);
  });

  it("exports nothing else", () => {
    expect(Object.keys(kml22Gx).toSorted()).toEqual(["buildKml", "parseKml"]);
  });
});

describe("@kml-ts/parser/kml23", () => {
  it("parses and builds KML 2.3 without detecting the version", () => {
    const kml = kml23.parseKml(KML_23, adapter);
    expectTypeOf(kml).toEqualTypeOf<Kml23>();
    const again = kml23.parseKml(kml23.buildKml(kml, adapter), adapter);
    expect(withoutNamespaceDeclarations(again)).toEqual(withoutNamespaceDeclarations(kml));
  });

  it("exports nothing else", () => {
    expect(Object.keys(kml23).toSorted()).toEqual(["buildKml", "parseKml"]);
  });
});
