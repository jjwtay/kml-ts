import type { WritableZipAdapter } from "@kml-ts/parser";
import { describeZipAdapter, describeZipWriter } from "@kml-ts/zip-adapter-testing";
import { expectTypeOf, it } from "vitest";

import { jszipAdapter } from "../src/index.js";

describeZipAdapter("jszipAdapter", jszipAdapter);
describeZipWriter("jszipAdapter", jszipAdapter);

it("jszipAdapter is a ZipAdapter that can write", () => {
  expectTypeOf(jszipAdapter).toEqualTypeOf<WritableZipAdapter>();
});
