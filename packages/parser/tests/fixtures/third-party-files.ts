/** KML files written by others, under `fixtures/third-party/`. */
import { readFileSync } from "node:fs";

/** Paths under `fixtures/third-party/`; see the README beside each source's files. */
export const THIRD_PARTY_FILES: readonly string[] = [
  "libkml/kml/kmlsamples.kml",
  "libkml/kml/model-macky.kml",
  "libkml/kml/photooverlay-zermatt.kml",
  "libkml/kml/schemadata.kml",
  "libkml/kml/all-altitudemodes.kml",
  "libkml/gx/all-gx.kml",
  "libkml/balloon/all-balloons.kml",
  "libkml/style/allstyles.kml",
  "libkml/links/alllinks.kml",
  "libkml/xal/gaddr.kml",
  "fastkml/kml22_coverage.kml",
  "ion-ux/rsn_cable_layouts_v1.5.3.kml",
  "giscore/style-merging.kml",
  "giscore/sevenWonders-atom-link.kml",
  "bimcraft/osp-zone51n.kml",
  "android-maps-utils/amu_poly_style_boolean_alpha.kml",
];

/**
 * Files that are not valid KML, with the error of reading each with the
 * strict read options. The default read options read them.
 */
export const SLOPPY_THIRD_PARTY_FILES: readonly (readonly [string, RegExp])[] = [
  ["libkml/kml/outline_space.kml", /expected root/],
  ["libkml/kml/all-arrays.kml", /maxSnippetLines: expected a number, got ""/],
  ["libkml/kmz/outside.kml", /expected root/],
];

/**
 * Files with elements that KML does not have in that place, and the names of
 * those elements. They are left out, and the rest of the file is read.
 */
export const THIRD_PARTY_FILES_WITH_UNKNOWN_ELEMENTS: readonly (readonly [string, string])[] = [
  ["horus/FOV-WIDE.kml", "roll"],
  ["horus/FOV-NARROW.kml", "roll"],
  ["horus/FOV-MEDIUM.kml", "roll"],
  ["tinygs/Enxaneta.kml", "fovy"],
];

/** The text of a third-party file. */
export function thirdPartyFile(path: string): string {
  return readFileSync(new URL(`./third-party/${path}`, import.meta.url), "utf8");
}
