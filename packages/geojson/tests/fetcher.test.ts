import { CoordinatesError, parseKml, type KmlDocument } from "@kml-ts/parser";
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { strToU8, zipSync } from "fflate";
import type { FeatureCollection, Geometry } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  toGeoJson,
  type KmlProperties,
  type NetworkLinkFetcher,
  type TogeojsonStyleProperties,
} from "../src/index.js";
import { kml } from "./helpers.js";

const placemark = (name: string, more = "") => `<Placemark><name>${name}</name>${more}</Placemark>`;
const link = (href: string, name = href) =>
  `<NetworkLink><name>${name}</name><Link><href>${href}</href></Link></NetworkLink>`;

/** A fetcher of `files`, by address, and the addresses it was asked for. */
function fetcherOf(files: Readonly<Record<string, string>>) {
  const asked: string[] = [];
  const fetcher: NetworkLinkFetcher = async (url) => {
    asked.push(url);
    const body = files[url];
    return body === undefined ? undefined : kml(body);
  };
  return { asked, fetcher };
}

/** The folders and the name of each feature, as a path. */
function pathsOf({ features }: FeatureCollection<Geometry | null, KmlProperties>): string[] {
  return features.map(({ properties }) =>
    [...(properties.folders ?? []), properties.name].join("/"),
  );
}

/** A document with a shared style, without its end. */
const styled = (color: string) =>
  `<Document><Style id="s"><LineStyle><color>${color}</color></LineStyle></Style>${placemark("p", "<styleUrl>#s</styleUrl>")}`;

const BASE = "https://example.com/maps/main.kml";

describe("toGeoJson with a fetcher", () => {
  it("puts the features of a linked file after its link, in a folder with its name", async () => {
    const { asked, fetcher } = fetcherOf({
      "https://a.test/live.kml": `<Document><Folder><name>Roads</name>${placemark("A1")}</Folder>${placemark("B")}</Document>`,
    });
    const document = kml(
      `<Document><Folder><name>Trip</name>${link("https://a.test/live.kml", "Traffic")}${placemark("Hotel")}</Folder></Document>`,
    );
    const geojson = await toGeoJson(document, { networkLinks: true, fetcher });
    expect(asked).toEqual(["https://a.test/live.kml"]);
    expect(pathsOf(geojson)).toEqual([
      "Trip/Traffic",
      "Trip/Traffic/Roads/A1",
      "Trip/Traffic/B",
      "Trip/Hotel",
    ]);
    expect(geojson.features[0]?.properties["@geometry-type"]).toBe("networklink");
  });

  it("gives what it gives without one when there are no links", async () => {
    const document = kml(`<Folder><name>F</name>${placemark("a")}</Folder>`);
    const { fetcher } = fetcherOf({});
    expect(await toGeoJson(document, { networkLinks: true, fetcher })).toEqual(toGeoJson(document));
  });

  it("uses the shared styles of each file, and the options for all", async () => {
    const { fetcher } = fetcherOf({ "https://a.test/b.kml": `${styled("ff0000ff")}</Document>` });
    const document = kml(`${styled("ffff0000")}${link("https://a.test/b.kml")}</Document>`);
    const { features } = await toGeoJson(document, { networkLinks: true, fetcher });
    expect(features.map(({ properties }) => properties.stroke)).toEqual([
      "#0000ff",
      undefined,
      "#ff0000",
    ]);
    const own = await toGeoJson(document, {
      networkLinks: true,
      fetcher,
      folders: "path",
      style: (style) => ({ line: style.LineStyle?.color }),
    });
    expect(own.features[2]?.properties).toEqual({
      name: "p",
      line: "ff0000ff",
      path: ["https://a.test/b.kml"],
    });
  });

  it("resolves links from the file they are in", async () => {
    const { asked, fetcher } = fetcherOf({
      "https://example.com/maps/days/1.kml": link(" 2.kml#part "),
      "https://example.com/maps/days/2.kml": placemark("end"),
    });
    const geojson = await toGeoJson(kml(link("days/1.kml")), {
      networkLinks: true,
      fetcher,
      baseUrl: BASE,
    });
    expect(asked).toEqual([
      "https://example.com/maps/days/1.kml",
      "https://example.com/maps/days/2.kml",
    ]);
    expect(pathsOf(geojson).at(-1)).toBe("days/1.kml/ 2.kml#part /end");
  });

  it("asks for a relative link as it is without a base", async () => {
    const { asked, fetcher } = fetcherOf({});
    await toGeoJson(kml(link("a.kml")), { networkLinks: true, fetcher });
    expect(asked).toEqual(["a.kml"]);
  });

  it("resolves an absolute link in a file that has no full address", async () => {
    const { asked, fetcher } = fetcherOf({ "a.kml": link("https://a.test/b.kml#part") });
    await toGeoJson(kml(link("a.kml")), { networkLinks: true, fetcher });
    expect(asked).toEqual(["a.kml", "https://a.test/b.kml"]);
  });

  it("fetches nothing when networkLinks is left out, as JavaScript callers can", async () => {
    const { asked, fetcher } = fetcherOf({});
    const document = kml(`<Document>${link("https://a.test/a")}${placemark("p")}</Document>`);
    // @ts-expect-error The types require `networkLinks: true` with a fetcher.
    expect(await toGeoJson(document, { fetcher })).toEqual(toGeoJson(document));
    expect(asked).toEqual([]);
  });

  it("does not ask for a link without an address", async () => {
    const { asked, fetcher } = fetcherOf({});
    const document = kml(`<Document><NetworkLink/>${link(" ")}</Document>`);
    const geojson = await toGeoJson(document, { networkLinks: true, fetcher, baseUrl: BASE });
    expect(geojson.features).toHaveLength(2);
    expect(asked).toEqual([]);
  });

  it("does not load a file again inside itself", async () => {
    const { asked, fetcher } = fetcherOf({
      "https://example.com/maps/a.kml": `<Document>${link("b.kml")}${link("a.kml")}</Document>`,
      "https://example.com/maps/b.kml": `<Document>${link("a.kml")}${link("main.kml")}${placemark("b")}</Document>`,
    });
    const geojson = await toGeoJson(kml(link("a.kml")), {
      networkLinks: true,
      fetcher,
      baseUrl: `${BASE}#top`,
      maxLinkDepth: 100,
    });
    expect(asked).toHaveLength(2);
    expect(pathsOf(geojson)).toEqual([
      "a.kml",
      "a.kml/b.kml",
      "a.kml/b.kml/a.kml",
      "a.kml/b.kml/main.kml",
      "a.kml/b.kml/b",
      "a.kml/a.kml",
    ]);
  });

  it("loads a file that is linked twice once, and has its features twice", async () => {
    const { asked, fetcher } = fetcherOf({ "https://a.test/a.kml": placemark("p") });
    const url = "https://a.test/a.kml";
    const document = kml(`<Document>${link(url, "x")}${link(url, "y")}</Document>`);
    const geojson = await toGeoJson(document, { networkLinks: true, fetcher });
    expect(asked).toEqual([url]);
    expect(pathsOf(geojson)).toEqual(["x", "x/p", "y", "y/p"]);
  });

  it.each([
    [undefined, 3],
    [1, 1],
    [0, 0],
    [5, 5],
  ])("follows links to a depth of %s", async (maxLinkDepth, expected) => {
    const files = Object.fromEntries(
      Array.from({ length: 9 }, (_, i) => [`https://a.test/${i}`, link(`https://a.test/${i + 1}`)]),
    );
    const { asked, fetcher } = fetcherOf(files);
    await toGeoJson(kml(link("https://a.test/0")), {
      networkLinks: true,
      fetcher,
      ...(maxLinkDepth === undefined ? {} : { maxLinkDepth }),
    });
    expect(asked).toHaveLength(expected);
  });

  it("skips a link when the fetcher gives nothing, and goes on", async () => {
    const { fetcher } = fetcherOf({ "https://a.test/b": placemark("p") });
    const document = kml(
      `<Document>${link("https://a.test/a", "a")}${link("https://a.test/b", "b")}</Document>`,
    );
    const geojson = await toGeoJson(document, { networkLinks: true, fetcher });
    expect(pathsOf(geojson)).toEqual(["a", "b", "b/p"]);
  });

  it("is rejected with the error of the fetcher", async () => {
    const error = new Error("offline");
    const options = { networkLinks: true, fetcher: () => Promise.reject(error) } as const;
    await expect(toGeoJson(kml(link("https://a.test/a")), options)).rejects.toBe(error);
  });

  it("is rejected for a document it cannot convert, and for a base that is no address", async () => {
    const { fetcher } = fetcherOf({});
    const bad = kml(placemark("p", "<Point><coordinates>x,y</coordinates></Point>"));
    await expect(toGeoJson(bad, { networkLinks: true, fetcher, errors: "throw" })).rejects.toThrow(
      CoordinatesError,
    );
    await expect(
      toGeoJson(kml(""), { networkLinks: true, fetcher, baseUrl: "maps/" }),
    ).rejects.toThrow(TypeError);
  });

  it("takes files of the other version, and the document of a KMZ", async () => {
    const kmz = zipSync({
      "doc.kml": strToU8(
        `<kml xmlns="http://www.opengis.net/kml/2.2" version="2.3">${placemark("zipped")}</kml>`,
      ),
    });
    const geojson = await toGeoJson(kml(link("https://a.test/a.kmz", "z")), {
      networkLinks: true,
      fetcher: async () => (await parseKml(kmz, adapter, { zip: fflateAdapter })).document,
    });
    expect(pathsOf(geojson)).toEqual(["z", "z/zipped"]);
  });

  it("returns a promise only with a fetcher", () => {
    const document = kml("");
    const { fetcher } = fetcherOf({});
    type Togeojson = FeatureCollection<Geometry | null, KmlProperties & TogeojsonStyleProperties>;
    expectTypeOf(toGeoJson(document, { networkLinks: true })).toEqualTypeOf<Togeojson>();
    expectTypeOf(toGeoJson(document, { networkLinks: true, fetcher })).toEqualTypeOf<
      Promise<Togeojson>
    >();
    expectTypeOf<NetworkLinkFetcher>().toEqualTypeOf<
      (url: string) => Promise<KmlDocument | undefined>
    >();
  });
});
