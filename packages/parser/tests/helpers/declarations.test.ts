import { describe, expect, it } from "vitest";

import { withoutNamespaceDeclarations } from "./declarations.js";

describe("withoutNamespaceDeclarations", () => {
  it("removes namespace declarations from otherAttributes, at any depth", () => {
    const value = {
      kind: "kml",
      otherAttributes: { xmlns: "urn:k", "xmlns:x": "urn:x", "x:by": "me" },
      AbstractFeatureGroup: [
        { kind: "Placemark", otherAttributes: { "xmlns:y": "urn:y", id2: "a" } },
      ],
    };
    expect(withoutNamespaceDeclarations(value)).toEqual({
      kind: "kml",
      otherAttributes: { "x:by": "me" },
      AbstractFeatureGroup: [{ kind: "Placemark", otherAttributes: { id2: "a" } }],
    });
  });

  it("removes otherAttributes that held nothing else", () => {
    expect(
      withoutNamespaceDeclarations({ kind: "kml", otherAttributes: { xmlns: "urn:k" } }),
    ).toEqual({ kind: "kml" });
  });

  it("leaves everything else as it is, and does not change its argument", () => {
    const value = {
      kind: "kml",
      name: "xmlns",
      list: [1, "a", null],
      otherAttributes: { xmlns: "u" },
    };
    const copy = structuredClone(value);
    expect(
      withoutNamespaceDeclarations({ kind: "kml", name: "xmlns", list: [1, "a", null] }),
    ).toEqual({
      kind: "kml",
      name: "xmlns",
      list: [1, "a", null],
    });
    withoutNamespaceDeclarations(value);
    expect(value).toEqual(copy);
  });
});
