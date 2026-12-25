import type { WritableZipAdapter } from "@kml-ts/parser";
import {
  describeZipAdapter,
  describeZipStreams,
  describeZipWriter,
} from "@kml-ts/zip-adapter-testing";
import { expectTypeOf, it } from "vitest";

import { zipJsAdapter } from "../src/index.js";

describeZipAdapter("zipJsAdapter", zipJsAdapter);
describeZipStreams("zipJsAdapter", zipJsAdapter);
describeZipWriter("zipJsAdapter", zipJsAdapter);

it("zipJsAdapter is a ZipAdapter that can write", () => {
  expectTypeOf(zipJsAdapter).toEqualTypeOf<WritableZipAdapter>();
});
