/** What is compared, and the files that it is compared with. */

/** Packages of ours that a comparison installs. */
export const OURS = [
  "@kml-ts/kml22-gx",
  "@kml-ts/kml23",
  "@kml-ts/parser",
  "@kml-ts/geojson",
  "@kml-ts/zip-adapter-fflate",
];

/** Packages of others, installed in their latest version. */
export const RIVALS = [
  "@ac-kit/kml-format",
  "@ac-kit/kmz-format",
  "@tmcw/togeojson",
  "@placemarkio/tokml",
  "@rodeo.build/kml",
  "@loaders.gl/kml",
  "@loaders.gl/core",
  "ol",
];

/** What the measurements need besides. ac-kit needs `Temporal`, which Node.js 24 does not have. */
export const TOOLS = ["@xmldom/xmldom", "linkedom", "fflate", "esbuild", "temporal-polyfill"];

/** What to search npm for, to find libraries that are new. */
export const SEARCHES = [
  "kml",
  "kmz",
  "kml parser",
  "kml geojson",
  "togeojson",
  "kml typescript",
  "geojson to kml",
];

/**
 * Repositories with public KML files. The commits are fixed, so that the
 * numbers of two runs can be compared: change them only on purpose.
 */
export const REPOSITORIES = [
  {
    name: "libkml",
    url: "https://github.com/libkml/libkml.git",
    commit: "916a801ed3143ab82c07ec108bad271aa441da16",
  },
  {
    name: "togeojson",
    url: "https://github.com/placemark/togeojson.git",
    commit: "d53a4e153be30cdfcb79b6fa28f7bffff31caff7",
  },
];
