import { describe, expect, expectTypeOf, it } from "vitest";

import { filesFromDataUrls, filesToDataUrls, KmzError, type ZipEntry } from "../src/index.js";
import { utf8 } from "./helpers/fake-zip.js";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 255]);

const entry = (path: string, bytes: Uint8Array): ZipEntry => ({
  path,
  bytes: () => Promise.resolve(bytes),
});

/** `[path, content]` of each of `files`. */
async function contents(files: readonly ZipEntry[]): Promise<[string, number[]][]> {
  const all = await Promise.all(files.map((file) => file.bytes()));
  return files.map((file, index) => [file.path, [...(all[index] ?? [])]]);
}

describe("filesToDataUrls", () => {
  it("gives an object of data URLs by path, in base64", async () => {
    const urls = await filesToDataUrls([entry("files/icon.png", PNG), entry("a.txt", utf8("hi"))]);
    expect(urls).toEqual({
      "files/icon.png": "data:image/png;base64,iVBORw0KGgoA/w==",
      "a.txt": "data:text/plain;base64,aGk=",
    });
    expectTypeOf(urls).toEqualTypeOf<Record<string, string>>();
  });

  it("gives each file the media type of its extension, whatever its case", async () => {
    const paths = [
      "a.PNG",
      "a.jpg",
      "a.jpeg",
      "a.gif",
      "a.svg",
      "a.webp",
      "a.bmp",
      "a.tif",
      "a.ico",
      "a.kml",
      "a.kmz",
      "a.dae",
      "a.mp3",
      "a.wav",
      "a.ogg",
      "a.m4a",
      "a.mp4",
      "a.html",
      "a.xml",
      "a.json",
      "a.css",
      "a.unknown",
      "noextension",
      "folder.png/file",
    ];
    const urls = await filesToDataUrls(paths.map((path) => entry(path, new Uint8Array(0))));
    const type = (path: string): string | undefined =>
      /^data:([^;]*);base64,$/.exec(urls[path] ?? "")?.[1];
    expect(paths.map((path) => type(path))).toEqual([
      "image/png",
      "image/jpeg",
      "image/jpeg",
      "image/gif",
      "image/svg+xml",
      "image/webp",
      "image/bmp",
      "image/tiff",
      "image/x-icon",
      "application/vnd.google-earth.kml+xml",
      "application/vnd.google-earth.kmz",
      "model/vnd.collada+xml",
      "audio/mpeg",
      "audio/wav",
      "audio/ogg",
      "audio/mp4",
      "video/mp4",
      "text/html",
      "application/xml",
      "application/json",
      "text/css",
      "application/octet-stream",
      "application/octet-stream",
      "application/octet-stream",
    ]);
  });

  it("converts a large file", async () => {
    const large = new Uint8Array(300_000).map((_, index) => (index * 31) % 256);
    const urls = await filesToDataUrls([entry("big.bin", large)]);
    const [back] = filesFromDataUrls(urls);
    expect(await back?.bytes()).toEqual(large);
  });

  it("keeps a file whose path is a name objects have", async () => {
    const urls = await filesToDataUrls([
      entry("__proto__", utf8("x")),
      entry("toString", utf8("y")),
    ]);
    expect(Object.keys(urls).toSorted()).toEqual(["__proto__", "toString"]);
    expect(await contents(filesFromDataUrls(urls))).toEqual(
      await contents([entry("__proto__", utf8("x")), entry("toString", utf8("y"))]),
    );
  });

  it("gives an object that is the same after JSON", async () => {
    const urls = await filesToDataUrls([entry("files/icon.png", PNG), entry("__proto__", PNG)]);
    const stored: unknown = JSON.parse(JSON.stringify(urls));
    expect(stored).toEqual(urls);
  });
});

describe("filesFromDataUrls", () => {
  it("gives the files back: the same paths and bytes", async () => {
    const files = [entry("files/icon.png", PNG), entry("empty.txt", new Uint8Array(0))];
    const back = filesFromDataUrls(await filesToDataUrls(files));
    expectTypeOf(back).toEqualTypeOf<ZipEntry[]>();
    expect(await contents(back)).toEqual(await contents(files));
    expect(await back[0]?.bytes()).toBeInstanceOf(Uint8Array);
  });

  it("reads a data URL that is not in base64", async () => {
    const [file] = filesFromDataUrls({
      "a.txt": "data:text/plain;charset=utf-8,Z%C3%BCrich%20a,b",
    });
    expect(new TextDecoder().decode(await file?.bytes())).toBe("Zürich a,b");
    const [bare] = filesFromDataUrls({ "b.txt": "data:,hi" });
    expect(new TextDecoder().decode(await bare?.bytes())).toBe("hi");
  });

  it("throws for a value that is not a data URL, naming the file", () => {
    expect(() => filesFromDataUrls({ "a.png": "http://example.com/a.png" })).toThrow(KmzError);
    expect(() => filesFromDataUrls({ "a.png": "http://example.com/a.png" })).toThrow(/a\.png/);
    expect(() => filesFromDataUrls({ "a.png": "data:image/png;base64" })).toThrow(KmzError);
    expect(() => filesFromDataUrls({ "a.png": "data:image/png;base64,***" })).toThrow(KmzError);
  });
});
