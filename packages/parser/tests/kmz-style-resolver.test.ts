import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import {
  featuresOf,
  kmzStyleResolver,
  KmzError,
  parseKml,
  type KmlStyleResolver,
  type ParsedKmz,
  type ParseKmzOptions,
} from "../src/index.js";
import { fakeZip } from "./helpers/fake-zip.js";

const kml = (content: string, attributes = ""): string =>
  `<kml xmlns="http://www.opengis.net/kml/2.2" ${attributes}><Document>${content}</Document></kml>`;
const style = (id: string, content: string): string =>
  `<Style id="${id}"><LineStyle>${content}</LineStyle></Style>`;
const placemark = (styleUrl: string, own = ""): string =>
  `<Placemark><styleUrl>${styleUrl}</styleUrl>${own}</Placemark>`;

/** A style map with the id `m`, whose normal style is at `url`. */
const map = (url: string): string =>
  `<StyleMap id="m"><Pair><key>normal</key><styleUrl>${url}</styleUrl></Pair></StyleMap>`;

type Files = Parameters<typeof fakeZip>[0];

function open(files: Files, options?: Omit<ParseKmzOptions, "zip">): Promise<ParsedKmz> {
  const zip = fakeZip(files);
  return parseKml(new Uint8Array([80, 75, 3, 4]), adapter, { ...options, zip, dataUrls: false });
}

/** What the first placemark of the main file resolves to. */
async function resolveFirst(files: Files, state?: "normal" | "highlight") {
  const kmz = await open(files);
  const styleOf: KmlStyleResolver = await kmzStyleResolver(kmz, adapter);
  const found = [...featuresOf(kmz.document)].find(({ feature }) => feature.kind === "Placemark");
  return styleOf(found?.feature ?? {}, state);
}

/** The icon of the first placemark, whose style is in `styles/s.kml` with the link `href`. */
async function iconOf(href: string, main = "doc.kml", folder = "styles") {
  const from = "../".repeat(main.split("/").length - 1);
  const icons = `<IconStyle><Icon><href>${href}</href></Icon></IconStyle>
    <ListStyle><ItemIcon><href>${href}</href></ItemIcon></ListStyle>`;
  const kmz = await open([
    [main, kml(placemark(`${from}${encodeURIComponent(folder)}/s.kml#a`))],
    [`${folder}/s.kml`, kml(`<Style id="a">${icons}</Style>`)],
    [`${folder}/pin.png`, "right"],
    ["pin.png", "top"],
  ]);
  const styleOf = await kmzStyleResolver(kmz, adapter);
  const [placed] = [...featuresOf(kmz.document)].filter(
    ({ feature }) => feature.kind === "Placemark",
  );
  const { style: found } = styleOf(placed?.feature ?? {});
  const link = found.IconStyle?.Icon?.href ?? "";
  expect(found.ListStyle?.ItemIcon?.[0]?.href).toBe(link);
  return { link, path: kmz.file(link)?.path };
}

describe("kmzStyleResolver", () => {
  it("finds a style in another file, under the feature's own style", async () => {
    const own = "<Style><LineStyle><width>9</width></LineStyle></Style>";
    const { style: found, missing } = await resolveFirst([
      ["doc.kml", kml(placemark("styles.kml#road", own))],
      ["styles.kml", kml(style("road", "<color>ff0000ff</color><width>2</width>"))],
    ]);
    expect(found.LineStyle).toEqual({ color: "ff0000ff", width: 9 });
    expect(missing).toEqual([]);
  });

  it("goes through a style map of this file to the other, for each state", async () => {
    const files: Files = [
      [
        "doc.kml",
        kml(`<StyleMap id="m"><Pair><key>normal</key><styleUrl>s.kml#a</styleUrl></Pair>
          <Pair><key>highlight</key><styleUrl>s.kml#b</styleUrl></Pair></StyleMap>${placemark("#m")}`),
      ],
      ["s.kml", kml(style("a", "<width>1</width>") + style("b", "<width>2</width>"))],
    ];
    expect((await resolveFirst(files)).style.LineStyle?.width).toBe(1);
    expect((await resolveFirst(files, "highlight")).style.LineStyle?.width).toBe(2);
  });

  it("resolves the links of another file from its own folder", async () => {
    const pair = "<Pair><key>normal</key><styleUrl>more.kml#c</styleUrl></Pair>";
    const { style: found } = await resolveFirst([
      ["doc.kml", kml(placemark("styles/s.kml#m"))],
      ["styles/s.kml", kml(`<StyleMap id="m">${pair}</StyleMap>`)],
      ["styles/more.kml", kml(style("c", "<width>3</width>"))],
      ["more.kml", kml(style("c", "<width>4</width>"))],
    ]);
    expect(found.LineStyle?.width).toBe(3);
  });

  it("finds a style by the name of the main file, and one of another KML version", async () => {
    const main = kml(style("a", "<width>5</width>") + placemark("doc.kml#a"));
    expect((await resolveFirst([["doc.kml", main]])).style.LineStyle?.width).toBe(5);
    const { style: found } = await resolveFirst([
      ["doc.kml", kml(placemark("s.kml#a"))],
      ["s.kml", kml(style("a", "<width>6</width>"), 'version="2.3"')],
    ]);
    expect(found.LineStyle?.width).toBe(6);
  });

  it("ends a loop of style maps through two files", async () => {
    const resolved = await resolveFirst([
      ["doc.kml", kml(map("s.kml#m") + placemark("#m"))],
      ["s.kml", kml(map("doc.kml#m"))],
    ]);
    expect(resolved).toEqual({ style: { kind: "Style" }, missing: [] });
  });

  it.each([
    ["no-such-file.kml#a", "no-such-file.kml#a"],
    ["http://example.com/s.kml#a", "http://example.com/s.kml#a"],
    ["s.kml#gone", "s.kml#gone"],
    ["broken.kml#a", "broken.kml#a"],
    ["#gone", "#gone"],
  ])("lists %s as missing", async (url, missing) => {
    const resolved = await resolveFirst([
      ["doc.kml", kml(placemark(url))],
      ["s.kml", kml("")],
      ["broken.kml", "<html/>"],
    ]);
    expect(resolved).toEqual({ style: { kind: "Style" }, missing: [missing] });
  });

  describe("the links to icons of a style in another folder", () => {
    it("start from the main file, so that kmz.file finds them", async () => {
      expect(await iconOf("pin.png")).toEqual({ link: "styles/pin.png", path: "styles/pin.png" });
      expect((await iconOf("../pin.png")).path).toBe("pin.png");
      expect((await iconOf("pin.png", "a/b/doc.kml")).path).toBe("styles/pin.png");
      expect((await iconOf("pin.png", "doc.kml", "my 50%#1")).path).toBe("my 50%#1/pin.png");
    });

    it.each(["http://example.com/pin.png", "/pin.png", "data:image/png;base64,AA=="])(
      "stay as they are when they do not start from a folder: %s",
      async (href) => {
        expect((await iconOf(href)).link).toBe(href);
      },
    );

    it("start from the main file through a chain of files", async () => {
      const icon = "<IconStyle><Icon><href>pin.png</href></Icon></IconStyle>";
      const { style: found } = await resolveFirst([
        ["doc.kml", kml(placemark("one/s.kml#m"))],
        ["one/s.kml", kml(map("../two/t.kml#a"))],
        ["two/t.kml", kml(`<Style id="a">${icon}</Style>`)],
      ]);
      expect(found.IconStyle?.Icon?.href).toBe("two/pin.png");
    });
  });

  it.each([
    ["a file that is not there", "more.kml#c", "styles/more.kml#c"],
    ["a file without the style", "there.kml#c", "styles/there.kml#c"],
    ["the file itself", "#c", "styles/s.kml#c"],
    ["the web", "http://example.com/s.kml#c", "http://example.com/s.kml#c"],
  ])("names what is missing from the main file: a link to %s", async (_, url, expected) => {
    const { missing } = await resolveFirst([
      ["doc.kml", kml(placemark("styles/s.kml#m"))],
      ["styles/s.kml", kml(map(url))],
      ["styles/there.kml", kml("")],
    ]);
    expect(missing).toEqual([expected]);
  });

  it("does not need the lookup of the KMZ", async () => {
    const { document, path, files } = await open([["doc.kml", kml("")]]);
    await expect(kmzStyleResolver({ document, path, files }, adapter)).resolves.toBeTypeOf(
      "function",
    );
  });

  it("reads each linked file once, and no other file", async () => {
    const kmz = await open([
      ["doc.kml", kml(placemark("s.kml#a") + placemark("./s.kml#b"))],
      ["s.kml", kml("")],
      ["other.kml", kml("")],
    ]);
    const read: string[] = [];
    const files = kmz.files.map((file) => ({
      path: file.path,
      bytes: () => {
        read.push(file.path);
        return file.bytes();
      },
    }));
    await kmzStyleResolver({ ...kmz, files }, adapter);
    expect(read).toEqual(["s.kml"]);
  });

  it("rejects when the linked files are together above maxKmlBytes", async () => {
    const other = kml(style("a", "<width>1</width>"));
    const kmz = await open([
      ["doc.kml", kml(placemark("a.kml#a") + placemark("b.kml#a"))],
      ["a.kml", other],
      ["b.kml", other],
    ]);
    const maxKmlBytes = other.length * 1.5;
    await expect(kmzStyleResolver(kmz, adapter, { maxKmlBytes })).rejects.toThrow(KmzError);
    await expect(
      kmzStyleResolver(kmz, adapter, { maxKmlBytes: other.length * 2 }),
    ).resolves.toBeTypeOf("function");
  });
});
