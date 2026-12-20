import path from "node:path";

import { describe, expect, it } from "vitest";

import { vendoredSchemaPath } from "../generate/vendored-schemas.ts";

describe("vendoredSchemaPath", () => {
  it("maps a schema URL to the file of the same host and path", () => {
    expect(
      vendoredSchemaPath("http://schemas.opengis.net/kml/2.3/ogckml23.xsd", "/repo/schemas"),
    ).toBe(path.join("/repo/schemas", "schemas.opengis.net/kml/2.3/ogckml23.xsd"));
  });

  it("treats http and https alike", () => {
    expect(vendoredSchemaPath("https://docs.oasis-open.org/election/external/xAL.xsd", "/s")).toBe(
      vendoredSchemaPath("http://docs.oasis-open.org/election/external/xAL.xsd", "/s"),
    );
  });

  it("rejects a location that is not an http(s) URL", () => {
    expect(() => vendoredSchemaPath("schemas/local.xsd", "/s")).toThrow(/not an http\(s\) URL/);
  });
});
