import { readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, expectTypeOf, it } from "vitest";

import { API_PACKAGES } from "../scripts/api.ts";
import { ROOT } from "./sample.ts";

describe("API_PACKAGES", () => {
  it("covers every package", () => {
    const directories = readdirSync(path.join(ROOT, "packages"));
    expect(API_PACKAGES.map((entry) => entry.dir).toSorted()).toEqual(
      directories.map((name) => `packages/${name}`).toSorted(),
    );
    expect(API_PACKAGES.map((entry) => entry.name)).toEqual([
      "@kml-ts/parser",
      "@kml-ts/kml23",
      "@kml-ts/kml22-gx",
    ]);
    expectTypeOf(API_PACKAGES).toEqualTypeOf<
      readonly {
        readonly name: string;
        readonly slug: string;
        readonly dir: string;
        readonly categories?: Readonly<Record<string, string>>;
      }[]
    >();
  });
});
