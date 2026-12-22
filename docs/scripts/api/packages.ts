/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages the site documents, in sidebar order: every package that is published. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@kml-ts/parser", slug: "parser", dir: "packages/parser" },
  { name: "@kml-ts/geojson", slug: "geojson", dir: "packages/geojson" },
  { name: "@kml-ts/kml23", slug: "kml23", dir: "packages/kml23" },
  { name: "@kml-ts/kml22-gx", slug: "kml22-gx", dir: "packages/kml22-gx" },
  {
    name: "@kml-ts/zip-adapter-fflate",
    slug: "zip-adapter-fflate",
    dir: "packages/zip-adapter-fflate",
  },
  {
    name: "@kml-ts/zip-adapter-jszip",
    slug: "zip-adapter-jszip",
    dir: "packages/zip-adapter-jszip",
  },
  {
    name: "@kml-ts/zip-adapter-unzipit",
    slug: "zip-adapter-unzipit",
    dir: "packages/zip-adapter-unzipit",
  },
  {
    name: "@kml-ts/zip-adapter-zip-js",
    slug: "zip-adapter-zip-js",
    dir: "packages/zip-adapter-zip-js",
  },
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/kml-ts";
