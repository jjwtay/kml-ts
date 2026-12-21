import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { canonicalValue, elementPaths, values } from "./kml-content.js";
import { kmlTree } from "./kml-tree.js";

const tree = (xml: string): ReturnType<typeof kmlTree> => kmlTree(xml, adapter);

describe("elementPaths", () => {
  it("lists every element by its path, with the names of its attributes", () => {
    expect(elementPaths(tree('<a xmlns="urn:k"><b id="1" x="2"/><c><b/></c></a>'))).toEqual([
      "/{urn:k}a",
      "/{urn:k}a/{urn:k}b[id,x]",
      "/{urn:k}a/{urn:k}c",
      "/{urn:k}a/{urn:k}c/{urn:k}b",
    ]);
  });

  it("does not depend on the order of elements, but counts each one", () => {
    expect(elementPaths(tree("<a><b/><c/><b/></a>"))).toEqual(
      elementPaths(tree("<a><c/><b/><b/></a>")),
    );
    expect(elementPaths(tree("<a><b/><b/></a>"))).not.toEqual(elementPaths(tree("<a><b/></a>")));
  });
});

describe("canonicalValue", () => {
  it("writes booleans and numbers one way", () => {
    expect(canonicalValue("true")).toBe(canonicalValue("1"));
    expect(canonicalValue("false")).toBe(canonicalValue("0"));
    expect(canonicalValue("1.50")).toBe(canonicalValue("1.5"));
    expect(canonicalValue("+2.0")).toBe(canonicalValue("2"));
    expect(canonicalValue("-0.50")).toBe(canonicalValue("-.5"));
    expect(canonicalValue("1e3")).toBe(canonicalValue("1000"));
  });

  it("leaves other text as it is", () => {
    expect(canonicalValue("ff0000ff")).toBe("ff0000ff");
    expect(canonicalValue("1.0,2.00,3 4,5,6")).toBe("1.0,2.00,3 4,5,6");
    expect(canonicalValue("2020-01-01")).toBe("2020-01-01");
    expect(canonicalValue("1.5")).not.toBe(canonicalValue("1.6"));
  });
});

describe("values", () => {
  it("lists every text and attribute value with the path of its element", () => {
    expect(values(tree('<a><b unit="m">1.50</b><c>x</c></a>'))).toEqual([
      "/a/b = 1.5",
      "/a/b/@unit = m",
      "/a/c = x",
    ]);
  });

  it("is the same for values written differently, and differs for different values", () => {
    expect(values(tree("<a><b>1</b><c>2.0</c></a>"))).toEqual(
      values(tree("<a><c>2</c><b>true</b></a>")),
    );
    expect(values(tree("<a><b>1</b></a>"))).not.toEqual(values(tree("<a><b>2</b></a>")));
  });
});
