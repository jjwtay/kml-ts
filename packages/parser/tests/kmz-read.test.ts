import { describe, expect, it } from "vitest";

import { KmzError, readKmz } from "../src/index.js";
import { fakeZip, utf8 } from "./helpers/fake-zip.js";

const ANY = new Uint8Array([1, 2, 3]);
const paths = (files: readonly { readonly path: string }[]): string[] =>
  files.map((file) => file.path);

/** The text `readKmz` gives for a main KML file of these bytes. */
async function read(bytes: Uint8Array): Promise<string> {
  return (await readKmz(ANY, fakeZip([["doc.kml", bytes]]))).xml;
}

describe("readKmz", () => {
  it("gives the text of the KML file, its path and the other files", async () => {
    const zip = fakeZip([
      ["doc.kml", "<kml/>"],
      ["files/icon.png", new Uint8Array([9, 8, 7])],
    ]);
    const archive = await readKmz(ANY, zip);
    expect(archive.path).toBe("doc.kml");
    expect(archive.xml).toBe("<kml/>");
    expect(paths(archive.files)).toEqual(["files/icon.png"]);
    expect(await archive.files[0]?.bytes()).toEqual(new Uint8Array([9, 8, 7]));
  });

  it("takes the first .kml file of the archive as the main one, whatever its name or folder", async () => {
    const zip = fakeZip([
      ["readme.txt", "hello"],
      ["z/c.kml", "<kml><!--c--></kml>"],
      ["doc.kml", "<kml><!--doc--></kml>"],
    ]);
    const archive = await readKmz(ANY, zip);
    expect(archive.path).toBe("z/c.kml");
    expect(archive.xml).toBe("<kml><!--c--></kml>");
  });

  it("keeps the other files in archive order, further .kml files among them", async () => {
    const zip = fakeZip([
      ["a.txt", ""],
      ["doc.kml", "<kml/>"],
      ["other.kml", "<kml/>"],
      ["files/b.png", ""],
    ]);
    expect(paths((await readKmz(ANY, zip)).files)).toEqual(["a.txt", "other.kml", "files/b.png"]);
  });

  it("knows a .kml file whatever the case of its extension", async () => {
    expect((await readKmz(ANY, fakeZip([["Doc.KML", "<kml/>"]]))).path).toBe("Doc.KML");
  });

  it("does not take a name that only contains .kml", async () => {
    const zip = fakeZip([
      ["doc.kml.bak", "no"],
      ["real.kml", "<kml/>"],
    ]);
    expect((await readKmz(ANY, zip)).path).toBe("real.kml");
  });

  it("reads the bytes of the main file only", async () => {
    const zip = fakeZip([
      ["big.png", "x"],
      ["doc.kml", "<kml/>"],
      ["other.kml", "<kml/>"],
    ]);
    await readKmz(ANY, zip);
    expect(zip.opened).toEqual(["doc.kml"]);
  });

  it("hands the archive to the adapter as bytes, also when given an ArrayBuffer", async () => {
    const zip = fakeZip([["doc.kml", "<kml/>"]]);
    const bytes = new Uint8Array([80, 75, 3, 4]);
    await readKmz(bytes, zip);
    await readKmz(bytes.buffer, zip);
    expect(zip.received[0]).toBe(bytes);
    expect(zip.received[1]).toBeInstanceOf(Uint8Array);
    expect(zip.received[1]).toEqual(bytes);
  });

  it("rejects an archive without a .kml file", async () => {
    const zip = fakeZip([["hi.txt", "hi"]]);
    await expect(readKmz(ANY, zip)).rejects.toThrow(KmzError);
    await expect(readKmz(ANY, zip)).rejects.toThrow(/no \.kml file/);
  });

  it("passes on what the adapter throws for data that is not a zip archive", async () => {
    const zip = { read: (): Promise<never> => Promise.reject(new Error("not a zip")) };
    await expect(readKmz(ANY, zip)).rejects.toThrow("not a zip");
  });
});

describe("readKmz decoding the main file", () => {
  it("reads UTF-8 when nothing says otherwise", async () => {
    expect(await read(utf8("<kml><name>Zürich 山</name></kml>"))).toBe(
      "<kml><name>Zürich 山</name></kml>",
    );
  });

  it("leaves out a UTF-8 byte order mark", async () => {
    expect(await read(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8("<kml/>")]))).toBe("<kml/>");
  });

  it("reads the encoding the XML declaration names", async () => {
    const head = '<?xml version="1.0" encoding="ISO-8859-1"?><kml><name>Z';
    const bytes = new Uint8Array([...utf8(head), 0xfc, ...utf8("rich</name></kml>")]);
    expect(await read(bytes)).toBe(`${head}ürich</name></kml>`);
  });

  it("reads UTF-16 with a byte order mark", async () => {
    const text = "<kml><name>Zürich</name></kml>";
    const littleEndian = [0xff, 0xfe];
    const bigEndian = [0xfe, 0xff];
    for (const unit of text) {
      const code = unit.charCodeAt(0);
      littleEndian.push(code & 0xff, code >> 8);
      bigEndian.push(code >> 8, code & 0xff);
    }
    expect(await read(new Uint8Array(littleEndian))).toBe(text);
    expect(await read(new Uint8Array(bigEndian))).toBe(text);
  });

  it("reads UTF-8 when the declared encoding is not one it knows", async () => {
    const xml = '<?xml version="1.0" encoding="x-nonsense"?><kml><name>Zürich</name></kml>';
    expect(await read(utf8(xml))).toBe(xml);
  });
});
