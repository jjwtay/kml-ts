/** The features of a document and of the files that its network links link to. */
import type { KmlDocument } from "@kml-ts/parser";
import type { Feature, Geometry } from "geojson";

import type { FetchingToGeoJsonOptions, KmlProperties } from "../types.js";
import { convertedFeatures, type Converted } from "./converted.js";

type GeoJsonFeature = Feature<Geometry | null, KmlProperties>;

/** What is used of the global `URL`, which browsers and Node.js have. */
declare const URL: new (url: string, base?: string) => { hash: string; readonly href: string };

const DEFAULT_DEPTH = 3;

/**
 * The address of `href` in the file at `base`, without the part of the file it
 * points at. Throws a `TypeError` when that is none.
 */
function addressOf(href: string, base?: string): string {
  const url = new URL(href, base);
  url.hash = "";
  return url.href;
}

/** The address of a link, which in a file can be anything, or `undefined` when it is none. */
function resolved(href: string, base?: string): string | undefined {
  try {
    return addressOf(href, base);
  } catch {
    return undefined;
  }
}

/**
 * Converts `document`, with the features of each linked file after its link.
 * The files of a document are loaded at the same time, and each file once.
 */
export async function linkedFeatures(
  document: KmlDocument,
  options: FetchingToGeoJsonOptions,
): Promise<GeoJsonFeature[]> {
  const { fetcher, baseUrl, maxLinkDepth = DEFAULT_DEPTH } = options;
  const start = baseUrl === undefined ? [] : [addressOf(baseUrl)];
  const loaded = new Map<string, Promise<KmlDocument | undefined>>();

  const load = (url: string): Promise<KmlDocument | undefined> => {
    const loading = loaded.get(url) ?? fetcher(url);
    loaded.set(url, loading);
    return loading;
  };

  /** @param chain - The addresses of the file that `converted` is of, and of those that led to it. */
  const withLinked = async (
    converted: readonly Converted[],
    chain: readonly string[],
  ): Promise<GeoJsonFeature[]> => {
    const depth = chain.length - start.length;
    const features = await Promise.all(
      converted.map(async ({ feature, link }) => {
        if (link === undefined || depth >= maxLinkDepth) {
          return [feature];
        }
        const url = resolved(link.href, chain.at(-1)) ?? resolved(link.href) ?? link.href;
        const linked = chain.includes(url) ? undefined : await load(url);
        return linked === undefined
          ? [feature]
          : [
              feature,
              ...(await withLinked(convertedFeatures(linked, options, link.folders), [
                ...chain,
                url,
              ])),
            ];
      }),
    );
    return features.flat();
  };

  return withLinked(convertedFeatures(document, options), start);
}
