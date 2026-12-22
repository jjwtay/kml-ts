import { buildKml, parseKml } from "@kml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { fromGeoJson, toGeoJson } from "../src/index.js";
import { kml } from "./helpers.js";

const LINKS = `<Document><Folder><name>F</name>
  <NetworkLink id="n"><name>Traffic</name><visibility>0</visibility><Link><href>live.kml</href></Link></NetworkLink></Folder>
  <NetworkLink><Url><href>old.kml</href></Url></NetworkLink><NetworkLink/><Placemark/></Document>`;

const FEATURES = [
  {
    type: "Feature",
    id: "n",
    geometry: null,
    properties: {
      name: "Traffic",
      visibility: false,
      "@geometry-type": "networklink",
      href: "live.kml",
      folders: ["F"],
    },
  },
  {
    type: "Feature",
    geometry: null,
    properties: { "@geometry-type": "networklink", href: "old.kml" },
  },
  { type: "Feature", geometry: null, properties: { "@geometry-type": "networklink" } },
  { type: "Feature", geometry: null, properties: {} },
];

describe.each(["2.2", "2.3"] as const)("network links of KML %s", (version) => {
  it("are left out by default", () => {
    expect(toGeoJson(kml(LINKS, version)).features).toEqual([FEATURES[3]]);
    expect(toGeoJson(kml(LINKS, version), { networkLinks: false }).features).toHaveLength(1);
  });

  it("are features without a geometry", () => {
    expect(toGeoJson(kml(LINKS, version), { networkLinks: true }).features).toEqual(FEATURES);
  });

  it("are the same after fromGeoJson", () => {
    const geojson = toGeoJson(kml(LINKS, version), { networkLinks: true });
    const xml = buildKml(fromGeoJson(geojson, { version }), adapter);
    expect(xml.match(/<NetworkLink\b/g)).toHaveLength(3);
    expect(toGeoJson(parseKml(xml, adapter), { networkLinks: true })).toEqual(geojson);
  });
});

describe("fromGeoJson", () => {
  it("keeps the properties of a link on a feature with a geometry as data", () => {
    const document = fromGeoJson({
      type: "Feature",
      geometry: { type: "Point", coordinates: [1, 2] },
      properties: { "@geometry-type": "networklink", href: "a.kml" },
    });
    expect(document.kml.AbstractFeatureGroup).toMatchObject({
      AbstractFeatureGroup: [
        {
          kind: "Placemark",
          ExtendedData: { Data: [{ name: "@geometry-type" }, { name: "href", value: "a.kml" }] },
        },
      ],
    });
  });
});
