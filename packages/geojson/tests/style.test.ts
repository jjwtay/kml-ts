import { describe, expect, expectTypeOf, it } from "vitest";

import {
  simplestyle,
  toGeoJson,
  togeojsonStyle,
  type KmlStyle,
  type SimplestyleProperties,
  type TogeojsonStyleProperties,
} from "../src/index.js";
import { kml, thirdParty } from "./helpers.js";

const LINE = "<LineString><coordinates>1,2 3,4</coordinates></LineString>";
const POLYGON =
  "<Polygon><outerBoundaryIs><LinearRing><coordinates>0,0 4,0 4,4 0,0</coordinates></LinearRing></outerBoundaryIs></Polygon>";

const styled = (style: string, geometry = LINE) =>
  kml(`<Placemark><Style>${style}</Style>${geometry}</Placemark>`);

const FULL = `<IconStyle><color>7f0000ff</color><scale>1.1</scale><heading>90</heading>
    <Icon><href>files/a.png</href></Icon><hotSpot x="20" y="2" xunits="pixels" yunits="fraction"/></IconStyle>
  <LabelStyle><color>ff00ff00</color><scale>2</scale></LabelStyle>
  <LineStyle><color>ffff0000</color><width>3</width></LineStyle>
  <PolyStyle><color>00112233</color></PolyStyle>`;

describe("the togeojson style, which is the default", () => {
  it("has the names that @tmcw/togeojson gives", () => {
    const expected = {
      stroke: "#0000ff",
      "stroke-opacity": 1,
      "stroke-width": 3,
      fill: "#332211",
      "fill-opacity": 0,
      "label-color": "#00ff00",
      "label-opacity": 1,
      "label-scale": 2,
      "icon-color": "#ff0000",
      "icon-opacity": 127 / 255,
      "icon-scale": 1.1,
      "icon-heading": 90,
      "icon-offset": [20, 2],
      "icon-offset-units": ["pixels", "fraction"],
      icon: "files/a.png",
    };
    expect(toGeoJson(styled(FULL)).features[0]?.properties).toEqual(expected);
    expect(toGeoJson(styled(FULL), { style: "togeojson" }).features[0]?.properties).toEqual(
      expected,
    );
  });

  it("has only what the KML has", () => {
    expect(toGeoJson(styled("<LineStyle/>")).features[0]?.properties).toEqual({});
  });

  it("has the link to the shared style, and the values found through it", () => {
    const document = kml(`<Document><Style id="s"><LineStyle><width>5</width></LineStyle></Style>
      <StyleMap id="m"><Pair><key>normal</key><styleUrl>#s</styleUrl></Pair></StyleMap>
      <Placemark><styleUrl>#m</styleUrl><Style><LineStyle><color>ff0000ff</color></LineStyle></Style></Placemark></Document>`);
    expect(toGeoJson(document).features[0]?.properties).toEqual({
      styleUrl: "#m",
      stroke: "#ff0000",
      "stroke-opacity": 1,
      "stroke-width": 5,
    });
  });

  it("hides the fill, and the outline of a polygon but not a line", () => {
    const style = `<LineStyle><color>ff0000ff</color></LineStyle>
      <PolyStyle><color>ff0000ff</color><fill>0</fill><outline>0</outline></PolyStyle>`;
    expect(toGeoJson(styled(style, POLYGON)).features[0]?.properties).toMatchObject({
      "fill-opacity": 0,
      "stroke-opacity": 0,
    });
    const both = `<MultiGeometry>${LINE}${POLYGON}</MultiGeometry>`;
    for (const geometry of [LINE, both]) {
      expect(toGeoJson(styled(style, geometry)).features[0]?.properties).toMatchObject({
        "fill-opacity": 0,
        "stroke-opacity": 1,
      });
    }
  });

  it("leaves out a color that is not one", () => {
    const { features } = toGeoJson(
      styled("<LineStyle><color>red</color><width>2</width></LineStyle>"),
    );
    expect(features[0]?.properties).toEqual({ "stroke-width": 2 });
  });
});

const simplestyleOf = (style: string) =>
  toGeoJson(kml(`<Placemark><name>n</name><Style>${style}</Style>${LINE}</Placemark>`), {
    style: "simplestyle",
  }).features[0]?.properties;

describe("simplestyle", () => {
  it("has the names of its specification", () => {
    expect(simplestyleOf(FULL)).toEqual({
      name: "n",
      title: "n",
      stroke: "#0000ff",
      "stroke-opacity": 1,
      "stroke-width": 3,
      fill: "#332211",
      "fill-opacity": 0,
      "marker-color": "#ff0000",
      "marker-size": "medium",
    });
  });

  it.each([
    [0.5, "small"],
    [1, "medium"],
    [1.3, "medium"],
    [2, "large"],
  ])("gives an icon with the scale %d the size %s", (scale, size) => {
    const properties = simplestyleOf(`<IconStyle><scale>${scale}</scale></IconStyle>`);
    expect(properties?.["marker-size"]).toBe(size);
  });

  it("has no marker color for white, which leaves an icon of KML as it is", () => {
    expect(simplestyleOf("<IconStyle><color>ffffffff</color></IconStyle>")).toEqual({
      name: "n",
      title: "n",
    });
  });
});

describe("a style of your own", () => {
  it("is what the function gives for the resolved style and the feature", () => {
    const { features } = toGeoJson(styled(FULL), {
      style: (style, feature) => ({ weight: style.LineStyle?.width, kind: feature.kind }),
    });
    expect(features[0]?.properties).toEqual({ weight: 3, kind: "Placemark" });
    expectTypeOf(features[0]?.properties.weight).toEqualTypeOf<number | undefined>();
  });

  it("can add to one of the others", () => {
    const { features } = toGeoJson(styled("<LineStyle><width>3</width></LineStyle>"), {
      style: (style, feature) => ({ ...togeojsonStyle(style, feature), extra: true }),
    });
    expect(features[0]?.properties).toEqual({ "stroke-width": 3, extra: true });
    const style: KmlStyle = { kind: "Style", LineStyle: { width: 1 } };
    expect(simplestyle(style, { kind: "Placemark" })).toEqual({ "stroke-width": 1 });
  });

  it("can leave a feature without a style", () => {
    const { features } = toGeoJson(styled(FULL), { style: () => undefined });
    expect(features[0]?.properties).toEqual({});
  });
});

it("has the shared styles of Google Earth on the web", () => {
  const document = kml(`<Document>
    <gx:CascadingStyle xmlns:kml="http://www.opengis.net/kml/2.2" kml:id="a"><Style>
      <LineStyle><color>ff0000ff</color><width>5</width></LineStyle></Style></gx:CascadingStyle>
    <StyleMap id="m"><Pair><key>normal</key><styleUrl>#a</styleUrl></Pair></StyleMap>
    <Placemark><styleUrl>#m</styleUrl>${LINE}</Placemark></Document>`);
  expect(toGeoJson(document).features[0]?.properties).toMatchObject({
    stroke: "#ff0000",
    "stroke-width": 5,
  });
});

it("gives no style with false", () => {
  expect(toGeoJson(styled(FULL), { style: false }).features[0]?.properties).toEqual({});
});

it("types the properties by the style", () => {
  const document = styled(FULL);
  const byDefault = toGeoJson(document).features[0]?.properties;
  const simple = toGeoJson(document, { style: "simplestyle" }).features[0]?.properties;
  expectTypeOf(byDefault).toExtend<TogeojsonStyleProperties | undefined>();
  expectTypeOf(simple).toExtend<SimplestyleProperties | undefined>();
  expectTypeOf(simple?.["marker-size"]).toEqualTypeOf<"small" | "medium" | "large" | undefined>();
  expectTypeOf(simple?.name).toEqualTypeOf<string | undefined>();
});

it("style values win over data with the same names", () => {
  const document = kml(`<Placemark><Style><LineStyle><color>ff0000ff</color></LineStyle></Style>
    <ExtendedData><Data name="stroke"><value>no</value></Data></ExtendedData>${LINE}</Placemark>`);
  expect(toGeoJson(document).features[0]?.properties.stroke).toBe("#ff0000");
});

it("converts Google's KML samples, as plain JSON", () => {
  const geojson = toGeoJson(thirdParty("libkml/kml/kmlsamples.kml"));
  expect(geojson.features).toHaveLength(21);
  expect(JSON.parse(JSON.stringify(geojson))).toEqual(geojson);
  const pentagon = geojson.features.find(({ properties }) => properties.name === "The Pentagon");
  expect(pentagon?.geometry).toMatchObject({ type: "Polygon", coordinates: { length: 2 } });
});
