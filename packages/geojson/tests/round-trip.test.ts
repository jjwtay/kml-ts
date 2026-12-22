import { buildKml, parseKml } from "@kml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { THIRD_PARTY_FILES } from "../../parser/tests/fixtures/third-party-files.js";
import { fromGeoJson, toGeoJson } from "../src/index.js";
import { thirdParty } from "./helpers.js";

describe.each(["2.2", "2.3"] as const)("real files to GeoJSON, KML %s and back", (version) => {
  it.each(THIRD_PARTY_FILES)("%s has the same features", (file) => {
    const geojson = toGeoJson(thirdParty(file), { networkLinks: true });
    const xml = buildKml(fromGeoJson(geojson, { version }), adapter);
    // Each feature has its style itself, so links to shared styles are gone. Lists in data are JSON.
    const expected = geojson.features.map((feature) => ({
      ...feature,
      properties: Object.fromEntries(
        Object.entries(feature.properties)
          .filter(([name, value]) => name !== "styleUrl" || !String(value).startsWith("#"))
          .map(([name, value]) => [
            name,
            Array.isArray(value) && !name.startsWith("icon-") && name !== "folders"
              ? JSON.stringify(value)
              : value,
          ]),
      ),
    }));
    expect(toGeoJson(parseKml(xml, adapter), { networkLinks: true }).features).toEqual(expected);
  });
});
