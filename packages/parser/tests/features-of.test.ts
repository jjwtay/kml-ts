import type { Kml as Kml22 } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { featuresOf, parseKml, type VisitedFeature } from "../src/index.js";
import * as kml22Gx from "../src/kml22-gx.js";
import * as kml23 from "../src/kml23.js";

const kmlOf = (body: string, attributes = "") =>
  `<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"${attributes}>${body}</kml>`;

const EVERYTHING = `<Document id="d"><Placemark id="p1"/><Folder id="f1"><NetworkLink id="n"/>
  <Folder id="f2"><GroundOverlay id="g"/><Document id="d2"><Placemark id="p2"/></Document></Folder>
  <ScreenOverlay id="s"/></Folder><Folder id="empty"/><PhotoOverlay id="o"/></Document>`;

const PATHS = [
  "d",
  "d/p1",
  "d/f1",
  "d/f1/n",
  "d/f1/f2",
  "d/f1/f2/g",
  "d/f1/f2/d2",
  "d/f1/f2/d2/p2",
  "d/f1/s",
  "d/empty",
  "d/o",
];

interface Visited {
  readonly feature: { readonly id?: string };
  readonly parents: readonly { readonly id?: string }[];
}

function pathsOf(visited: Iterable<Visited>): string[] {
  return [...visited].map(({ feature, parents }) =>
    [...parents, feature].map(({ id }) => id).join("/"),
  );
}

describe("featuresOf", () => {
  it.each(["", ` version="2.3"`])("visits every feature in document order (%j)", (version) => {
    expect(pathsOf(featuresOf(parseKml(kmlOf(EVERYTHING, version), adapter)))).toEqual(PATHS);
  });

  it("visits tours", () => {
    const document = parseKml(kmlOf(`<Folder><gx:Tour id="t"/></Folder>`), adapter);
    expect([...featuresOf(document)].map(({ feature }) => feature.kind)).toEqual([
      "Folder",
      "gx:Tour",
    ]);
  });

  it("gives the objects of the document, not copies", () => {
    const document = parseKml(kmlOf("<Folder><Placemark/></Folder>"), adapter);
    const [root, child] = featuresOf(document);
    expect(root?.feature).toBe(document.kml.AbstractFeatureGroup);
    expect(root?.parents).toEqual([]);
    expect(child?.parents[0]).toBe(root?.feature);
  });

  it("visits nothing in a document without features", () => {
    expect([...featuresOf(parseKml(kmlOf(""), adapter))]).toEqual([]);
  });

  it("can be stopped", () => {
    const seen: (string | undefined)[] = [];
    for (const { feature } of featuresOf(parseKml(kmlOf(EVERYTHING), adapter))) {
      seen.push(feature.id);
      if (feature.kind === "Placemark") {
        break;
      }
    }
    expect(seen).toEqual(["d", "p1"]);
  });

  it("takes the kml of one version from the entry point of that version", () => {
    expect(pathsOf(kml22Gx.featuresOf(kml22Gx.parseKml(kmlOf(EVERYTHING), adapter)))).toEqual(
      PATHS,
    );
    expect(
      pathsOf(kml23.featuresOf(kml23.parseKml(kmlOf(EVERYTHING, ` version="2.3"`), adapter))),
    ).toEqual(PATHS);
  });

  it("has the types of the version", () => {
    type Feature22 = NonNullable<Kml22["AbstractFeatureGroup"]>;
    type Feature23 = NonNullable<Kml23["AbstractFeatureGroup"]>;
    const document = parseKml(kmlOf("<Folder/>"), adapter);
    if (document.version === "2.2") {
      expectTypeOf(featuresOf(document)).toExtend<Iterable<VisitedFeature<Feature22>>>();
    } else {
      expectTypeOf(featuresOf(document)).toExtend<Iterable<VisitedFeature<Feature23>>>();
    }
    expectTypeOf<VisitedFeature<Feature22>["parents"][number]["kind"]>().toEqualTypeOf<
      "Document" | "Folder"
    >();
    for (const { feature } of featuresOf(document)) {
      expectTypeOf(feature).toEqualTypeOf<Feature22 | Feature23>();
    }
  });
});
