import type { ZipAdapter } from "@kml-ts/parser";
import { describeZipAdapter, describeZipStreams } from "@kml-ts/zip-adapter-testing";
import { expect, expectTypeOf, it } from "vitest";

import { unzipitAdapter } from "../src/index.js";

describeZipAdapter("unzipitAdapter", unzipitAdapter);
describeZipStreams("unzipitAdapter", unzipitAdapter);

it("unzipitAdapter is a ZipAdapter", () => {
  expectTypeOf(unzipitAdapter).toEqualTypeOf<ZipAdapter>();
});

it("unzipitAdapter cannot write archives, as unzipit cannot", () => {
  expect(unzipitAdapter.write).toBeUndefined();
});
