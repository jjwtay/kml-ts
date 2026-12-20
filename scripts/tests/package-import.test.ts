import { describe, expect, it } from "vitest";

import { usePackageImport } from "../generate/package-import.ts";

describe("usePackageImport", () => {
  it("replaces the relative import of the types module with the package name", () => {
    const code =
      'import type * as $kml23 from "../../../kml23/src/generated/kml23.js";\nexport {};\n';
    expect(usePackageImport(code, "../../../kml23/src/generated/kml23.js", "@kml-ts/kml23")).toBe(
      'import type * as $kml23 from "@kml-ts/kml23";\nexport {};\n',
    );
  });

  it("throws when the import is missing", () => {
    expect(() => usePackageImport("export {};\n", "./types.js", "@kml-ts/kml23")).toThrow(
      /expected exactly one import of "\.\/types\.js", found 0/,
    );
  });

  it("throws when the import appears more than once", () => {
    const line = 'import type * as $a from "./types.js";\n';
    expect(() => usePackageImport(line + line, "./types.js", "@kml-ts/kml23")).toThrow(/found 2/);
  });
});
