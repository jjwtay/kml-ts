import type { WritableZipAdapter } from "@kml-ts/parser";
import {
  describeRealKmzFiles,
  describeZipAdapter,
  describeZipStreams,
  describeZipWriter,
} from "@kml-ts/zip-adapter-testing";
import { expectTypeOf, it } from "vitest";

import { fflateAdapter } from "../src/index.js";

describeZipAdapter("fflateAdapter", fflateAdapter);
describeZipStreams("fflateAdapter", fflateAdapter);
describeZipWriter("fflateAdapter", fflateAdapter);
describeRealKmzFiles("fflateAdapter", fflateAdapter);

it("fflateAdapter is a ZipAdapter that can write", () => {
  expectTypeOf(fflateAdapter).toEqualTypeOf<WritableZipAdapter>();
});
