/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages the site documents, in sidebar order. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@kml-ts/parser", slug: "parser", dir: "packages/parser" },
  { name: "@kml-ts/kml23", slug: "kml23", dir: "packages/kml23" },
  { name: "@kml-ts/kml22-gx", slug: "kml22-gx", dir: "packages/kml22-gx" },
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/kml-ts";
