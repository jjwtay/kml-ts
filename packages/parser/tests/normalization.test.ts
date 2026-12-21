import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildKml, parseKml, type KmlVersion } from "../src/index.js";
import { asVersion } from "./fixtures/kml-files.js";
import { kmlTree } from "./helpers/kml-tree.js";

const VERSIONS: readonly KmlVersion[] = ["2.2", "2.3"];

/** A `<Placemark>` with `content`, in a document of `version`. */
function placemark(content: string, version: KmlVersion): string {
  const xml = `<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark>${content}</Placemark></kml>`;
  return asVersion(xml, version);
}

function style(scale: string, heading: string, width: string): string {
  return (
    `<Style><IconStyle><scale>${scale}</scale><heading>${heading}</heading></IconStyle>` +
    `<LineStyle><width>${width}</width></LineStyle></Style>`
  );
}

function point(coordinates: string): string {
  return `<Point><coordinates>${coordinates}</coordinates></Point>`;
}

// What a round trip changes in how a value is written, without changing the value.
describe.each(VERSIONS)("a KML %s round trip", (version) => {
  const rebuilt = (content: string): unknown =>
    kmlTree(buildKml(parseKml(placemark(content, version), adapter), adapter), adapter);
  const written = (content: string): unknown => kmlTree(placemark(content, version), adapter);

  it("writes booleans given as 1 and 0 as true and false", () => {
    expect(rebuilt("<visibility>1</visibility><open>0</open>")).toEqual(
      written("<visibility>true</visibility><open>false</open>"),
    );
  });

  it("writes numbers in their shortest form", () => {
    expect(rebuilt(style("1.50", "045", "+2.0"))).toEqual(written(style("1.5", "45", "2")));
  });

  it("keeps coordinates as written, with one space between tuples", () => {
    expect(rebuilt(point("\n  1.0,2.00,3\n  4,5,6\n"))).toEqual(written(point("1.0,2.00,3 4,5,6")));
  });

  it("writes elements in the order of the schema", () => {
    expect(
      rebuilt(
        "<description>d</description><name>n</name>" +
          "<Point><coordinates>1,2</coordinates><extrude>true</extrude></Point>",
      ),
    ).toEqual(
      written(
        "<name>n</name><description>d</description>" +
          "<Point><extrude>true</extrude><coordinates>1,2</coordinates></Point>",
      ),
    );
  });
});
