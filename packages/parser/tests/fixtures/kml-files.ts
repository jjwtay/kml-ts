/** The KML files under `fixtures/kml/`, written the way the builder writes KML. */
import { readFileSync } from "node:fs";

import type { KmlVersion } from "../../src/index.js";

/** A fixture: its file name without `.kml`, what it covers, and the versions it is read as. */
export interface KmlFile {
  readonly name: string;
  readonly covers: string;
  /**
   * A file for both versions is written as KML 2.2, uses only what both have,
   * and is read as 2.3 with `version="2.3"` added. A file for one version is
   * read as it is.
   */
  readonly versions: readonly KmlVersion[];
}

const BOTH: readonly KmlVersion[] = ["2.2", "2.3"];

export const KML_FILES: readonly KmlFile[] = [
  { name: "containers", covers: "documents and folders, nested", versions: BOTH },
  {
    name: "geometries",
    covers: "points, polylines, polygons with holes, rings and multi-geometries",
    versions: BOTH,
  },
  { name: "styles", covers: "styles, style maps and style references", versions: BOTH },
  {
    name: "features",
    covers: "views, times, regions, extended data, network links and overlays",
    versions: BOTH,
  },
  {
    name: "gx",
    covers: "gx tracks, tours, sea-floor altitudes, times in views and quads",
    versions: ["2.2"],
  },
  {
    name: "kml23",
    covers: "the tracks, tours, sea-floor altitudes and quads that KML 2.3 added",
    versions: ["2.3"],
  },
];

/** A fixture with one of the versions it is read as. */
export interface KmlCase extends KmlFile {
  readonly version: KmlVersion;
}

/** Every fixture, once for each of its versions. */
export const KML_CASES: readonly KmlCase[] = KML_FILES.flatMap((file) =>
  file.versions.map((version) => ({ ...file, version })),
);

/** `xml`, a KML 2.2 document, as a document of `version`: as 2.3 its `<kml>` element says so. */
export function asVersion(xml: string, version: KmlVersion): string {
  return version === "2.3" ? xml.replace("<kml ", '<kml version="2.3" ') : xml;
}

/** The text of a fixture, as a document of `version`. */
export function kmlFile(file: KmlFile, version: KmlVersion): string {
  const xml = readFileSync(new URL(`./kml/${file.name}.kml`, import.meta.url), "utf8");
  return file.versions.length === 1 ? xml : asVersion(xml, version);
}
