import type { ZipAdapter } from "../../kmz-types.js";
import { KmzError } from "./error.js";

/** The zip adapter of `options`. JavaScript callers can leave it out, which throws. */
export function zipOf(options: { readonly zip?: ZipAdapter } | undefined): ZipAdapter {
  if (options?.zip === undefined) {
    throw new KmzError(
      "a KMZ archive needs a zip adapter to open it: pass one as options.zip, " +
        "such as fflateAdapter from @kml-ts/zip-adapter-fflate",
    );
  }
  return options.zip;
}
