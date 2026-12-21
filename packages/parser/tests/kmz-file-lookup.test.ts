import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseKml, readKmz, type KmzArchive, type ParsedKmz, type ZipEntry } from "../src/index.js";
import { KML_22_GX } from "./fixtures/documents.js";
import { fakeZip } from "./helpers/fake-zip.js";

const ANY = new Uint8Array([1, 2, 3]);

/** An archive with `main` as its KML file and `others` beside it. */
function archive(main: string, others: readonly string[]): Promise<KmzArchive> {
  return readKmz(ANY, fakeZip([[main, "<kml/>"], ...others.map((path) => [path, path] as const)]));
}

/** The archive path of the file `href` leads to, or `undefined`. */
async function found(
  href: string,
  others: readonly string[],
  main = "doc.kml",
): Promise<string | undefined> {
  return (await archive(main, others)).file(href)?.path;
}

const FILES = ["files/icon.png", "files/my icon.png", "top.png", "level00/0.kml"];

describe("looking a file of a KMZ up by the link written in the KML", () => {
  it("finds a file by its relative link", async () => {
    expect(await found("files/icon.png", FILES)).toBe("files/icon.png");
    expect(await found("top.png", FILES)).toBe("top.png");
    expect(await found("level00/0.kml", FILES)).toBe("level00/0.kml");
  });

  it("gives the entry itself, so that its bytes can be read", async () => {
    const kmz = await archive("doc.kml", FILES);
    expect(kmz.file("top.png")).toBe(kmz.files.find((file) => file.path === "top.png"));
    expect(await kmz.file("top.png")?.bytes()).toEqual(new TextEncoder().encode("top.png"));
  });

  it("gives undefined for a file that is not in the archive", async () => {
    expect(await found("files/missing.png", FILES)).toBeUndefined();
    expect(await found("", FILES)).toBeUndefined();
  });

  it("gives undefined for a link that leaves the archive", async () => {
    expect(await found("http://example.com/files/icon.png", FILES)).toBeUndefined();
    expect(await found("https://example.com/top.png", FILES)).toBeUndefined();
    expect(await found("//example.com/top.png", FILES)).toBeUndefined();
    expect(await found("file:///top.png", FILES)).toBeUndefined();
    expect(await found("data:image/png;base64,AAAA", FILES)).toBeUndefined();
    expect(await found("../top.png", FILES)).toBeUndefined();
    expect(await found("files/../../top.png", FILES)).toBeUndefined();
  });

  it("resolves . and .. in the link", async () => {
    expect(await found("./files/icon.png", FILES)).toBe("files/icon.png");
    expect(await found("files/../top.png", FILES)).toBe("top.png");
    expect(await found("files/./icon.png", FILES)).toBe("files/icon.png");
    expect(await found("files//icon.png", FILES)).toBe("files/icon.png");
  });

  it("decodes percent-escapes, and takes a link written without them", async () => {
    expect(await found("files/my%20icon.png", FILES)).toBe("files/my icon.png");
    expect(await found("files/my icon.png", FILES)).toBe("files/my icon.png");
    expect(await found("files/caf%C3%A9.png", ["files/café.png"])).toBe("files/café.png");
    expect(await found("files/café.png", ["files/café.png"])).toBe("files/café.png");
  });

  it("finds a file whose name really has a percent sign in it", async () => {
    expect(await found("100%.png", ["100%.png"])).toBe("100%.png");
    expect(await found("a%20b.png", ["a%20b.png"])).toBe("a%20b.png");
    expect(await found("a%20b.png", ["a%20b.png", "a b.png"])).toBe("a b.png");
  });

  it("leaves out the fragment and the query of a link", async () => {
    expect(await found("level00/0.kml#style", FILES)).toBe("level00/0.kml");
    expect(await found("files/icon.png?v=2", FILES)).toBe("files/icon.png");
    expect(await found("#style", FILES)).toBeUndefined();
  });

  it("takes backslashes as folder separators, as Windows tools write them", async () => {
    expect(await found(String.raw`files\icon.png`, FILES)).toBe("files/icon.png");
    expect(await found("files/icon.png", [String.raw`files\icon.png`])).toBe(
      String.raw`files\icon.png`,
    );
  });

  it("starts from the folder of the main KML file", async () => {
    const others = ["trip/files/icon.png", "shared/logo.png", "files/icon.png"];
    expect(await found("files/icon.png", others, "trip/doc.kml")).toBe("trip/files/icon.png");
    expect(await found("../shared/logo.png", others, "trip/doc.kml")).toBe("shared/logo.png");
    expect(await found("../../shared/logo.png", others, "trip/doc.kml")).toBeUndefined();
  });

  it("takes a link that starts with / from the top of the archive", async () => {
    const others = ["trip/files/icon.png", "files/icon.png"];
    expect(await found("/files/icon.png", others, "trip/doc.kml")).toBe("files/icon.png");
  });

  it("prefers the exact name, and else ignores the case of letters", async () => {
    expect(await found("Files/Icon.PNG", FILES)).toBe("files/icon.png");
    expect(await found("a.png", ["A.png", "a.png"])).toBe("a.png");
    expect(await found("A.png", ["A.png", "a.png"])).toBe("A.png");
  });

  it("takes the first of two files with the same path", async () => {
    const kmz = await archive("doc.kml", ["a.png", "a.png"]);
    expect(kmz.file("a.png")).toBe(kmz.files[0]);
  });

  it("does not find the main KML file, which is not among the files", async () => {
    expect(await found("doc.kml", FILES)).toBeUndefined();
  });

  it("is not confused by names that objects have of their own", async () => {
    expect(await found("constructor", FILES)).toBeUndefined();
    expect(await found("__proto__", ["__proto__"])).toBe("__proto__");
  });
});

describe("parseKml with a KMZ archive", () => {
  it("gives the same lookup with the parsed document", async () => {
    const zip = fakeZip([
      ["doc.kml", KML_22_GX],
      ["files/icon.png", new Uint8Array([1, 2])],
    ]);
    const kmz = await parseKml(ANY, adapter, { zip });
    expect(kmz.file("./files/icon.png")).toBe(kmz.files[0]);
    expect(kmz.file("nothing.png")).toBeUndefined();
    expectTypeOf<ParsedKmz["file"]>().toEqualTypeOf<(href: string) => ZipEntry | undefined>();
    expectTypeOf<KmzArchive["file"]>().toEqualTypeOf<(href: string) => ZipEntry | undefined>();
  });
});
