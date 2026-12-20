import { describe, expect, it } from "vitest";

import { type ApiExport, type ApiPackage, renderApiPage } from "../scripts/api.ts";
import { plainText } from "../scripts/api/plain-text.ts";
import { REPOSITORY } from "./sample.ts";

function page(entry: ApiExport): string {
  const pkg: ApiPackage = {
    name: "@kml-ts/kml23",
    slug: "kml23",
    description: "",
    exports: [entry],
  };
  return renderApiPage(pkg, [pkg], { repository: REPOSITORY });
}

describe("plainText", () => {
  it("escapes what Markdown and Vue would read as markup", () => {
    expect(plainText("<kml> is the root element.")).toBe("&lt;kml> is the root element.");
    expect(plainText("a {{ b }} c")).toBe("a &#123;&#123; b }} c");
    expect(plainText("Tom & Jerry")).toBe("Tom &amp; Jerry");
  });
});

describe("renderApiPage", () => {
  const kml: ApiExport = {
    name: "Kml",
    kind: "interface",
    signature: "interface Kml {}",
    doc: { summary: "<kml> is the root element.", tags: [] },
    members: [
      {
        name: "hint",
        signature: "readonly hint?: string",
        doc: { summary: "A <hint>.", tags: [] },
      },
    ],
    source: { file: "packages/kml23/src/generated/kml23.ts", line: 1 },
  };
  it("writes the documentation of generated exports, which comes from a schema, as text", () => {
    expect(page(kml)).toContain("\n&lt;kml> is the root element.\n");
    expect(page(kml)).toContain("- `readonly hint?: string`: A &lt;hint>.");
  });

  it("writes the documentation of hand-written exports as the Markdown it is", () => {
    const written = { ...kml, source: { file: "packages/kml23/src/types.ts", line: 1 } };
    expect(page(written)).toContain("\n<kml> is the root element.\n");
  });
});
