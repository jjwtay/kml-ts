import { describe, expect, it } from "vitest";

import { withSourceCondition } from "../source-condition.ts";

const published = {
  name: "@kml-ts/parser",
  exports: {
    ".": { types: "./dist/index.d.ts", import: "./dist/index.js" },
    "./kml23": { types: "./dist/kml23.d.ts", import: "./dist/kml23.js" },
  },
};

const development = {
  name: "@kml-ts/parser",
  exports: {
    ".": {
      "@kml-ts/source": "./src/index.ts",
      types: "./dist/index.d.ts",
      import: "./dist/index.js",
    },
    "./kml23": {
      "@kml-ts/source": "./src/kml23.ts",
      types: "./dist/kml23.d.ts",
      import: "./dist/kml23.js",
    },
  },
};

describe("withSourceCondition", () => {
  it("strips the condition from every entry point", () => {
    expect(withSourceCondition(development, "strip")).toEqual(published);
  });

  it("restores the condition first in every entry point, from its import path", () => {
    const restored = withSourceCondition(published, "restore");
    expect(restored).toEqual(development);
    expect(JSON.stringify(restored)).toBe(JSON.stringify(development));
  });

  it("is idempotent", () => {
    expect(withSourceCondition(development, "restore")).toEqual(development);
    expect(withSourceCondition(published, "strip")).toEqual(published);
  });

  it("throws when an entry point has no conditions", () => {
    expect(() => withSourceCondition({ exports: { ".": "./dist/index.js" } }, "strip")).toThrow(
      /export "\." has no conditions/,
    );
  });

  it("throws when an entry point is not built from src", () => {
    const manifest = { exports: { ".": { import: "./lib/index.js" } } };
    expect(() => withSourceCondition(manifest, "restore")).toThrow(/not under \.\/dist/);
  });
});
