import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { kmlTree } from "./kml-tree.js";

const tree = (xml: string): unknown => kmlTree(xml, adapter);

describe("kmlTree", () => {
  it("names elements by namespace, whatever prefix they are written with", () => {
    expect(tree('<kml xmlns="urn:k"><name>a</name></kml>')).toEqual(
      tree('<k:kml xmlns:k="urn:k"><k:name>a</k:name></k:kml>'),
    );
    expect(tree('<kml xmlns="urn:k"/>')).toEqual({
      name: "{urn:k}kml",
      attributes: {},
      children: [],
    });
  });

  it("tells same-named elements of different namespaces apart", () => {
    expect(tree('<a xmlns="urn:k"><t/></a>')).not.toEqual(
      tree('<a xmlns="urn:k"><t xmlns="urn:g"/></a>'),
    );
  });

  it("uses declarations made on an ancestor or on the element itself", () => {
    expect(tree('<a xmlns:g="urn:g"><b><g:c/></b></a>')).toEqual(
      tree('<a><b><c xmlns="urn:g"/></b></a>'),
    );
  });

  it("leaves out namespace declarations, wherever they are made", () => {
    expect(tree('<a xmlns="urn:k" xmlns:unused="urn:u" id="1"><b/></a>')).toEqual(
      tree('<a xmlns="urn:k" id="1"><b xmlns:other="urn:o"/></a>'),
    );
  });

  it("keeps attributes, with prefixed ones named by namespace", () => {
    expect(tree('<a xmlns:x="urn:x" id="1" x:by="me"/>')).toEqual({
      name: "a",
      attributes: { id: "1", "{urn:x}by": "me" },
      children: [],
    });
    expect(tree('<a id="1"/>')).not.toEqual(tree('<a id="2"/>'));
  });

  it("keeps text, with whitespace collapsed, and ignores whitespace between elements", () => {
    expect(tree("<a>\n  <b>1,2\n    3,4</b>\n</a>")).toEqual(tree("<a><b>1,2 3,4</b></a>"));
    expect(tree("<a><b>1</b></a>")).not.toEqual(tree("<a><b>2</b></a>"));
  });

  it("keeps the order of elements", () => {
    expect(tree("<a><b/><c/></a>")).not.toEqual(tree("<a><c/><b/></a>"));
  });

  it("throws on a prefix that is not declared", () => {
    expect(() => tree("<a><my:b/></a>")).toThrow(/prefix "my" is not declared/);
  });
});
