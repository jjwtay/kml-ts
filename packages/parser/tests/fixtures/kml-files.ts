/** The KML files under `fixtures/kml/`, each readable as either version. */
import { readFileSync } from "node:fs";

import type { KmlVersion } from "../../src/index.js";

/** A fixture: its file name without `.kml`, and what it covers. */
export interface KmlFile {
  readonly name: string;
  readonly covers: string;
}

export const KML_FILES: readonly KmlFile[] = [
  { name: "containers", covers: "documents and folders, nested" },
  {
    name: "geometries",
    covers: "points, polylines, polygons with holes, rings and multi-geometries",
  },
  { name: "styles", covers: "styles, style maps and style references" },
  {
    name: "features",
    covers: "views, times, regions, extended data, network links and overlays",
  },
];

/** `xml`, a KML 2.2 document, as a document of `version`: as 2.3 its `<kml>` element says so. */
export function asVersion(xml: string, version: KmlVersion): string {
  return version === "2.3" ? xml.replace("<kml ", '<kml version="2.3" ') : xml;
}

/**
 * A fixture as a document of `version`. The files are written as KML 2.2 and
 * use only what both versions have.
 */
export function kmlFile(name: string, version: KmlVersion): string {
  return asVersion(readFileSync(new URL(`./kml/${name}.kml`, import.meta.url), "utf8"), version);
}
