import type { AbstractFeatureType as Feature22, Style as Style22 } from "@kml-ts/kml22-gx";
import type { Style as Style23 } from "@kml-ts/kml23";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseKml, styleResolver, type Kml22GxDocument, type ResolvedStyle } from "../src/index.js";
import * as kml22Gx from "../src/kml22-gx.js";
import * as kml23 from "../src/kml23.js";
import { thirdPartyFile } from "./fixtures/third-party-files.js";

const NAMESPACES = `xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"`;

function document22(xml: string): Kml22GxDocument {
  const document = parseKml(
    xml.includes("<kml") ? xml : `<kml ${NAMESPACES}>${xml}</kml>`,
    adapter,
  );
  if (document.version !== "2.2") {
    throw new Error("expected KML 2.2");
  }
  return document;
}

interface FeatureNode extends Feature22 {
  readonly kind: string;
  readonly AbstractFeatureGroup?: readonly FeatureNode[];
}

/** `feature` and every feature in it, in document order. */
function withDescendants(feature: FeatureNode): FeatureNode[] {
  return [feature, ...(feature.AbstractFeatureGroup ?? []).flatMap(withDescendants)];
}

function featuresOf(document: Kml22GxDocument): FeatureNode[] {
  const root = document.kml.AbstractFeatureGroup;
  return root === undefined ? [] : withDescendants(root);
}

function featureOf(document: Kml22GxDocument, id: string): FeatureNode {
  const found = featuresOf(document).find((feature) => feature.id === id);
  if (found === undefined) {
    throw new Error(`no feature ${id}`);
  }
  return found;
}

/** The one `<Style>` of a file that has a style as its root. */
function expectedStyle(path: string): unknown {
  const xml = thirdPartyFile(path);
  const { kml } = document22(`<Placemark>${xml}</Placemark>`);
  return kml.AbstractFeatureGroup?.AbstractStyleSelectorGroup?.[0];
}

/** What the placemark with the id `p` in `xml` resolves to. */
function resolve(xml: string, state?: "normal" | "highlight"): ResolvedStyle<Style22> {
  const document = document22(xml);
  return styleResolver(document)(featureOf(document, "p"), state);
}

describe("styleResolver, against the results of libkml", () => {
  it.each([
    ["simple", "pm0", "normal", "simple-pm0-check"],
    ["inline-style", "f0", "normal", "inline-style-f0-check"],
    ["inline-stylemap", "pm0", "highlight", "inline-stylemap-pm0-highlight-check"],
    ["inline-stylemap", "pm0", "normal", "inline-stylemap-pm0-normal-check"],
    ["shared-stylemap", "pm0", "highlight", "shared-stylemap-pm0-highlight-check"],
    ["shared-stylemap", "pm0", "normal", "shared-stylemap-pm0-normal-check"],
    ["allstyles", "f0", "normal", "allstyles-f0-normal-check"],
    ["dup-id", "line", "normal", "dup-id-normal-check"],
    ["dup-id", "point", "normal", "dup-id-normal-check"],
  ] as const)("resolves %s.kml, %s, %s", (file, id, state, check) => {
    const document = document22(thirdPartyFile(`libkml/style/${file}.kml`));
    expect(styleResolver(document)(featureOf(document, id), state)).toEqual({
      style: expectedStyle(`libkml/style/${check}.kml`),
      missing: [],
    });
  });

  it.each(["p0", "p1"])("gives an empty style for style maps in a loop, %s", (id) => {
    const document = document22(thirdPartyFile("libkml/style/nesting.kml"));
    const resolved = styleResolver(document);
    for (const state of ["normal", "highlight"] as const) {
      expect(resolved(featureOf(document, id), state)).toEqual({
        style: { kind: "Style" },
        missing: [],
      });
    }
  });

  it("resolves every feature of Google's KML samples, in both states", () => {
    const document = document22(thirdPartyFile("libkml/kml/kmlsamples.kml"));
    const features = featuresOf(document);
    const checks = featuresOf(
      document22(thirdPartyFile("libkml/style/kmlsamples-inline-style-check.kml")),
    );
    const resolved = styleResolver(document);
    let styled = 0;
    expect(features.map(({ name }) => name)).toEqual(checks.map(({ name }) => name));
    for (const [index, feature] of features.entries()) {
      const map = checks[index]?.AbstractStyleSelectorGroup?.[0];
      if (feature.styleUrl !== undefined) {
        expect(map?.kind).toBe("StyleMap");
      }
      for (const pair of map?.kind === "StyleMap" ? (map.Pair ?? []) : []) {
        const { style } = resolved(feature, pair.key);
        expect(withoutIds(style), feature.name).toEqual(
          withoutIds(pair.AbstractStyleSelectorGroup ?? { kind: "Style" }),
        );
        styled += 1;
      }
    }
    expect(styled).toBeGreaterThan(30);
  });
});

/** libkml leaves out the ids of the styles it writes into features. */
function withoutIds(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (key, child) => (key === "id" ? undefined : child)));
}

/** A style with the id `s` and a line of this width. */
const lineWidth = (value: number): string =>
  `<Style id="s"><LineStyle><width>${value}</width></LineStyle></Style>`;

describe("styleResolver, merging", () => {
  const merging = document22(thirdPartyFile("giscore/style-merging.kml"));
  const byName = (name: string) => {
    const feature = featuresOf(merging).find((candidate) => candidate.name === name);
    return styleResolver(merging)(feature ?? {}).style;
  };

  it("takes each value from the inline style, and the others from the shared one", () => {
    expect(byName("runway").LineStyle).toMatchObject({ color: "7f0000ff", width: 10 });
    expect(byName("apron").LineStyle).toMatchObject({ color: "ff00ff00", width: 16 });
    expect(byName("apron").PolyStyle).toMatchObject({ color: "ff0000cc", fill: true });
    expect(byName("Airport").BalloonStyle).toMatchObject({
      bgColor: "ff000000",
      textColor: "ffffffff",
      text: expect.stringContaining("$[name]"),
    });
  });

  it("does not change the document", () => {
    const before = structuredClone(merging);
    byName("runway");
    expect(merging).toEqual(before);
  });

  it("merges inside a pair of a style map: its style over the one it links to", () => {
    const { style } = resolve(`<Document>
      <Style id="s"><LineStyle><color>ff000000</color><width>2</width></LineStyle></Style>
      <StyleMap id="m"><Pair><styleUrl>#s</styleUrl>
        <Style><LineStyle><width>5</width></LineStyle></Style></Pair></StyleMap>
      <Placemark id="p"><styleUrl> #m </styleUrl></Placemark></Document>`);
    expect(style.LineStyle).toEqual({ color: "ff000000", width: 5 });
  });

  it("keeps gx elements of the shared style that the inline style does not have", () => {
    const { style } = resolve(`<Document>
      <Style id="s"><LineStyle><gx:outerColor>ff000000</gx:outerColor><gx:outerWidth>0.5</gx:outerWidth></LineStyle></Style>
      <Placemark id="p"><styleUrl>#s</styleUrl>
        <Style><LineStyle><gx:outerWidth>0.25</gx:outerWidth></LineStyle></Style></Placemark></Document>`);
    expect(style.LineStyle?.LineStyleSimpleExtensionGroup).toEqual([
      { kind: "gx:outerColor", value: "ff000000" },
      { kind: "gx:outerWidth", value: 0.25 },
    ]);
  });

  it("finds the shared styles of a document in a document", () => {
    const { style } = resolve(`<Document><Document>
      <Style id="s"><PolyStyle><fill>0</fill></PolyStyle></Style></Document>
      <Placemark id="p"><styleUrl>#s</styleUrl></Placemark></Document>`);
    expect(style.PolyStyle).toEqual({ fill: false });
  });

  it("finds a shared style in a folder, as Google's seven wonders have it", () => {
    const document = document22(thirdPartyFile("giscore/sevenWonders-atom-link.kml"));
    const placemarks = featuresOf(document).filter(({ kind }) => kind === "Placemark");
    const resolved = placemarks.map((placemark) => styleResolver(document)(placemark));
    expect(resolved).toHaveLength(7);
    for (const { style, missing } of resolved) {
      expect(missing).toEqual([]);
      expect(style.IconStyle?.Icon?.href).toMatch(/blu-circle\.png$/);
    }
  });

  it("takes the style of a document before one with the same id elsewhere", () => {
    const { style } = resolve(`<Document>${lineWidth(1)}<Folder>${lineWidth(2)}</Folder>
      <Placemark id="p"><styleUrl>#s</styleUrl></Placemark></Document>`);
    expect(style.LineStyle?.width).toBe(1);
  });

  it("is fast for style maps that each link to the next one twice", () => {
    const maps = Array.from({ length: 60 }, (_, index) => {
      const pair = `<Pair><key>normal</key><styleUrl>#m${index + 1}</styleUrl></Pair>`;
      return `<StyleMap id="m${index}">${pair}${pair}</StyleMap>`;
    });
    const { style } = resolve(`<Document>${maps.join("")}
      <Style id="m60"><LineStyle><width>3</width></LineStyle></Style>
      <Placemark id="p"><styleUrl>#m0</styleUrl></Placemark></Document>`);
    expect(style.LineStyle?.width).toBe(3);
  });
});

describe("styleResolver, links it does not follow", () => {
  it("lists a style that is not there, and one in another file, and still gives the rest", () => {
    const document = document22(thirdPartyFile("libkml/style/remote-styleurl.kml"));
    const resolved = styleResolver(document);
    expect(resolved(featureOf(document, "placemark-nofile"))).toEqual({
      style: { kind: "Style" },
      missing: ["no-such-file.kml#no-such-id"],
    });
    const both = resolved(featureOf(document, "placemark-style-both"));
    expect(both.missing).toEqual(["shared-stylemap.kml#sn_ylw-pushpin"]);
    expect(Object.keys(both.style).length).toBeGreaterThan(1);
  });

  it("lists a missing style that a style map links to, for its state only", () => {
    const xml = `<Document><StyleMap id="m">
      <Pair><key>normal</key><Style/></Pair>
      <Pair><key>highlight</key><styleUrl>#gone</styleUrl></Pair></StyleMap>
      <Placemark id="p"><styleUrl>#m</styleUrl></Placemark></Document>`;
    expect(resolve(xml).missing).toEqual([]);
    expect(resolve(xml, "highlight").missing).toEqual(["#gone"]);
  });

  it("gives an empty style for a feature without one, and for an empty link", () => {
    expect(resolve(`<Placemark id="p"><styleUrl></styleUrl></Placemark>`)).toEqual({
      style: { kind: "Style" },
      missing: [],
    });
  });
});

/** A document with one shared style, whose `<kml>` has `attributes`. */
function sharedWidth(attributes = ""): string {
  return `<kml ${NAMESPACES} ${attributes}><Document>
    <Style id="s"><LineStyle><width>4</width></LineStyle></Style>
    <Placemark><styleUrl>#s</styleUrl></Placemark></Document></kml>`;
}

describe("styleResolver of each version", () => {
  it("takes the kml element in the entry points of one version", () => {
    const one = kml22Gx.parseKml(sharedWidth(), adapter);
    const other = kml23.parseKml(sharedWidth(`version="2.3"`), adapter);
    const feature = { styleUrl: "#s" };
    expect(kml22Gx.styleResolver(one)(feature).style.LineStyle?.width).toBe(4);
    expect(kml23.styleResolver(other)(feature).style.LineStyle?.width).toBe(4);
  });

  it.each(["", `version="2.3"`])("takes a document of either version, <kml %s>", (attributes) => {
    const document = parseKml(sharedWidth(attributes), adapter);
    const root = document.kml.AbstractFeatureGroup;
    const placemark = root?.kind === "Document" ? root.AbstractFeatureGroup?.[0] : undefined;
    const { style } = styleResolver(document)(placemark ?? {});
    expectTypeOf(style).toEqualTypeOf<Style22 | Style23>();
    expect(style.LineStyle?.width).toBe(4);
  });

  it("is typed by the version of the document", () => {
    expectTypeOf(styleResolver).toBeCallableWith({ version: "2.3", kml: { kind: "kml" } });
    const style22 = styleResolver({ version: "2.2", kml: { kind: "kml" } })({}).style;
    const style23 = styleResolver({ version: "2.3", kml: { kind: "kml" } })({}).style;
    expectTypeOf(style22).toEqualTypeOf<Style22>();
    expectTypeOf(style23).toEqualTypeOf<Style23>();
    expect([style22, style23]).toEqual([{ kind: "Style" }, { kind: "Style" }]);
  });
});
