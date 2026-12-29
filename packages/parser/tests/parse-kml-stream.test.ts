import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  defaultReadOptions,
  featuresOf,
  parseKml,
  parseKmlStream,
  strictReadOptions,
  styleResolver,
  type KmlDocument,
  type KmlReadReport,
  type ParseKmlStreamOptions,
} from "../src/index.js";
import { KML_CASES, kmlFile } from "./fixtures/kml-files.js";
import { THIRD_PARTY_FILES, thirdPartyFile } from "./fixtures/third-party-files.js";
import { collect } from "./helpers/collect.js";

/** Stops at errors, as the `DOMParser` of a browser does. */
class StrictDOMParser extends DOMParser {
  constructor() {
    super({ onError: onErrorStopParsing });
  }
}

/** Every feature in a piece of its own. */
const SMALL = { pieceLength: 1 };

const kmlOf = (content: string, attributes = ""): string =>
  `<kml xmlns="http://www.opengis.net/kml/2.2" ${attributes}>${content}</kml>`;

const placemark = (name: string, content = ""): string =>
  `<Placemark><name>${name}</name>${content}</Placemark>`;

const sharedStyle = (id: string, width: number): string =>
  `<Style id="${id}"><LineStyle><width>${width}</width></LineStyle></Style>`;

const schema = (name: string): string =>
  `<Schema id="${name}" name="${name}"><SimpleField type="int" name="n"/></Schema>`;

async function piecesOf(
  xml: string,
  options: ParseKmlStreamOptions = SMALL,
): Promise<KmlDocument[]> {
  return collect(parseKmlStream(xml, adapter, options));
}

/** What is in documents, without the documents and folders themselves, and the names of those it is in. */
function contentOf(documents: readonly KmlDocument[]): unknown[] {
  return documents.flatMap((document) =>
    [...featuresOf(document)]
      .filter(({ feature }) => feature.kind !== "Document" && feature.kind !== "Folder")
      .map(({ feature, parents }) => ({
        feature,
        in: parents.flatMap(({ name }) => (name === undefined ? [] : [name])),
      })),
  );
}

/** `Folder / Name` of every feature that is not a document or folder, for each document. */
function namesIn(documents: readonly KmlDocument[]): string[][] {
  return documents.map((document) =>
    [...featuresOf(document)]
      .filter(({ feature }) => feature.kind === "Placemark")
      .map(({ feature, parents }) => [...parents, feature].map(({ name }) => name).join(" / ")),
  );
}

/** The width of the line of each placemark, resolved with the styles of its own piece. */
function widthsIn(documents: readonly KmlDocument[]): (number | undefined)[] {
  return documents.flatMap((document) => {
    const styleOf = styleResolver(document);
    return [...featuresOf(document)]
      .filter(({ feature }) => feature.kind === "Placemark")
      .map(({ feature }) => styleOf(feature).style.LineStyle?.width);
  });
}

describe("the features of parseKmlStream", () => {
  it.each(KML_CASES)("are those of parseKml: $name as $version", async (file) => {
    const xml = kmlFile(file, file.version);
    expect(contentOf(await piecesOf(xml))).toStrictEqual(contentOf([parseKml(xml, adapter)]));
  });

  it.each(THIRD_PARTY_FILES)("are those of parseKml: %s", async (path) => {
    const xml = thirdPartyFile(path);
    expect(contentOf(await piecesOf(xml))).toStrictEqual(contentOf([parseKml(xml, adapter)]));
  });

  it("are the same with a DOMParser", async () => {
    const xml = thirdPartyFile("libkml/kml/kmlsamples.kml");
    const dom = createDomParserAdapter({ DOMParser: StrictDOMParser });
    const pieces = await collect(parseKmlStream(xml, dom, SMALL));
    expect(pieces).toStrictEqual(await piecesOf(xml));
  });

  it("come in one document, that of parseKml, when the file is small", async () => {
    const xml = thirdPartyFile("libkml/kml/kmlsamples.kml");
    expect(await piecesOf(xml, {})).toStrictEqual([parseKml(xml, adapter)]);
  });
});

describe("a piece of parseKmlStream", () => {
  it("has the documents and folders that its features are in", async () => {
    const xml = kmlOf(
      `<Document><name>Map</name><Folder><name>A</name>${placemark("1")}${placemark("2")}</Folder>` +
        `<Folder><name>B</name>${placemark("3")}</Folder>${placemark("4")}</Document>`,
    );
    expect(namesIn(await piecesOf(xml)).filter((names) => names.length > 0)).toEqual([
      ["Map / A / 1"],
      ["Map / A / 2"],
      ["Map / B / 3"],
      ["Map / 4"],
    ]);
  });

  it("has all that came before of the document it is in, also after a style", async () => {
    const xml = kmlOf(
      `<Document id="d">${sharedStyle("s", 1)}<name>Map</name><open>1</open>${placemark("1")}${placemark("2")}</Document>`,
    );
    expect((await piecesOf(xml)).at(-1)?.kml.AbstractFeatureGroup).toMatchObject({
      kind: "Document",
      id: "d",
      name: "Map",
      open: true,
      AbstractStyleSelectorGroup: [{ kind: "Style", id: "s" }],
      AbstractFeatureGroup: [{ name: "2" }],
    });
  });

  it("has the version and the attributes of the file", async () => {
    const xml = kmlOf(
      `<Document>${placemark("1")}${placemark("2")}</Document>`,
      'version="2.3" hint="target=sky"',
    );
    const pieces = await piecesOf(xml);
    expect(pieces.length).toBeGreaterThan(1);
    for (const piece of pieces) {
      expect(piece).toMatchObject({ version: "2.3", kml: { version: "2.3", hint: "target=sky" } });
    }
  });

  it("has the shared styles and style maps read so far", async () => {
    const map = '<StyleMap id="m"><Pair><key>normal</key><styleUrl>#s</styleUrl></Pair></StyleMap>';
    const xml = kmlOf(
      `<Document>${sharedStyle("s", 7)}${map}<Folder>${placemark("1", "<styleUrl>#m</styleUrl>")}</Folder>` +
        `${placemark("2", "<styleUrl>#s</styleUrl>")}</Document>`,
    );
    expect(widthsIn(await piecesOf(xml))).toEqual([7, 7]);
  });

  it("has the shared styles of documents and folders that have ended", async () => {
    const xml = kmlOf(
      `<Document><Document>${sharedStyle("a", 1)}${placemark("0")}</Document>` +
        `<Folder>${sharedStyle("b", 2)}</Folder>` +
        `${placemark("1", "<styleUrl>#a</styleUrl>")}${placemark("2", "<styleUrl>#b</styleUrl>")}</Document>`,
    );
    expect(widthsIn(await piecesOf(xml))).toEqual([undefined, 1, 2]);
  });

  it("does not have styles that come later, but the last piece has all", async () => {
    const link = "<styleUrl>#s</styleUrl>";
    const xml = kmlOf(
      `<Document>${placemark("1", link)}${placemark("2", link)}${sharedStyle("s", 3)}</Document>`,
    );
    const pieces = await piecesOf(xml);
    expect(widthsIn(pieces)).toEqual([undefined, undefined]);

    const last = pieces.at(-1);
    const styleOf = last === undefined ? undefined : styleResolver(last);
    const features = pieces.flatMap((piece) => [...featuresOf(piece)]);
    expect(
      features
        .filter(({ feature }) => feature.kind === "Placemark")
        .map(({ feature }) => styleOf?.(feature).style.LineStyle?.width),
    ).toEqual([3, 3]);
  });

  it("has the schemas read so far", async () => {
    const xml = kmlOf(
      `<Document>${schema("a")}<Document>${schema("b")}${placemark("0")}</Document>${placemark("1")}</Document>`,
    );
    expect((await piecesOf(xml)).at(-1)?.kml.AbstractFeatureGroup).toMatchObject({
      Schema: [{ name: "a" }, { name: "b" }],
    });
  });

  it("does not repeat features", async () => {
    const xml = kmlOf(
      `<Document><Folder>${placemark("1")}</Folder><Folder/>${placemark("2")}<Folder><Folder>${placemark("3")}</Folder></Folder></Document>`,
    );
    expect(contentOf(await piecesOf(xml))).toHaveLength(3);
  });
});

describe("several features in <kml>", () => {
  const xml = kmlOf(
    `<Document>${sharedStyle("s", 5)}${placemark("1")}${placemark("2")}</Document>` +
      placemark("3", "<styleUrl>#s</styleUrl>"),
  );

  it("are read, with the styles of those before", async () => {
    expect(widthsIn(await piecesOf(xml))).toEqual([undefined, undefined, 5]);
  });

  it("are an error with severalFeatures: error, as for parseKml", async () => {
    const options = { ...SMALL, read: strictReadOptions };
    await expect(piecesOf(xml, options)).rejects.toThrow(/^\/kml: expected at most one/);
  });

  it("are left out but for the first with severalFeatures: error and errors: ignore", async () => {
    const read = { ...defaultReadOptions, severalFeatures: "error" } as const;
    expect(namesIn(await piecesOf(xml, { ...SMALL, read })).flat()).toEqual([" / 1", " / 2"]);
  });

  it("are left out but for the first and reported with errors: report", async () => {
    const reports: KmlReadReport[] = [];
    const more = xml.replace("</kml>", `<Folder>${placemark("4")}${placemark("5")}</Folder></kml>`);
    const pieces = await piecesOf(more, {
      ...SMALL,
      read: strictReadOptions,
      errors: "report",
      onReport: (report) => reports.push(report),
    });
    expect(namesIn(pieces).flat()).toEqual([" / 1", " / 2"]);
    expect(reports.map(({ reason }) => reason)).toEqual(["tooMany", "tooMany"]);
  });
});

describe("errors and reports", () => {
  const xml = kmlOf(
    `<Document>${placemark("1")}${placemark("2", "<visibility>yes</visibility>")}</Document>`,
  );

  it("leaves out a value that is not valid by default, as parseKml does", async () => {
    expect(namesIn(await piecesOf(xml, SMALL)).flat()).toEqual([" / 1", " / 2"]);
  });

  it('is a TypeError with errors: "ignore" and onReport', async () => {
    const options = { ...SMALL, errors: "ignore", onReport: () => {} } as const;
    await expect(piecesOf(xml, options)).rejects.toThrow(TypeError);
  });

  it("throws for a value that is not valid with errors: throw, after the pieces before it", async () => {
    const read: KmlDocument[] = [];
    const reading = (async () => {
      for await (const piece of parseKmlStream(xml, adapter, { ...SMALL, errors: "throw" })) {
        read.push(piece);
      }
    })();
    await expect(reading).rejects.toThrow(/visibility: expected a boolean/);
    expect(namesIn(read).flat()).toEqual([" / 1"]);
  });

  it("reports each thing once, also of a document that goes on", async () => {
    const reports: string[] = [];
    const goesOn = kmlOf(
      `<Document bar="1"><visibility>yes</visibility><unknown/><Folder baz="1">${placemark("1")}${placemark("2", "<other/>")}</Folder>${placemark("3")}</Document>`,
      'foo="1"',
    );
    await piecesOf(goesOn, {
      ...SMALL,
      errors: "report",
      onReport: ({ reason, name }) => reports.push(`${reason} ${name}`),
    });
    const kml = "{http://www.opengis.net/kml/2.2}";
    expect(reports.toSorted()).toEqual(
      [
        `invalid ${kml}visibility`,
        "unknownAttribute bar",
        "unknownAttribute baz",
        "unknownAttribute foo",
        `unknownElement ${kml}other`,
        `unknownElement ${kml}unknown`,
      ].toSorted(),
    );
  });

  it("throws for a file that is cut off", async () => {
    await expect(piecesOf(kmlOf("<Document>").replace("</kml>", ""))).rejects.toThrow(/cut off/);
  });

  it("throws for a root that is not <kml>", async () => {
    await expect(piecesOf("<gpx/>")).rejects.toThrow(/expected root/);
  });

  it("throws for a piece longer than maxPieceLength", async () => {
    const long = kmlOf(placemark("x".repeat(2000)));
    await expect(piecesOf(long, { maxPieceLength: 1000 })).rejects.toThrow();
    await expect(piecesOf(long, { maxPieceLength: Infinity })).resolves.toHaveLength(1);
  });

  it.each([
    { pieceLength: 0 },
    { pieceLength: Number.NaN },
    { maxPieceLength: -1 },
    { maxPieceLength: Number.NaN },
  ])("throws a RangeError for %o", async (options) => {
    await expect(piecesOf(kmlOf(""), options)).rejects.toThrow(RangeError);
  });
});

describe("the input of parseKmlStream", () => {
  const xml = kmlOf(`<Document><name>é</name>${placemark("1")}${placemark("2")}</Document>`);
  const bytes = new TextEncoder().encode(xml);
  const chunks = Array.from(bytes, (_, index) => bytes.subarray(index, index + 1));

  it("is a stream of bytes, which is read no further than needed", async () => {
    let cancelled = false;
    let given = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        const chunk = chunks[given++];
        return chunk === undefined ? controller.close() : controller.enqueue(chunk);
      },
      cancel() {
        cancelled = true;
      },
    });
    for await (const piece of parseKmlStream(stream, adapter, SMALL)) {
      expect(piece.version).toBe("2.2");
      break;
    }
    expect(cancelled).toBe(true);
    expect(given).toBeLessThan(chunks.length);
  });

  it("is chunks of bytes or text, cut anywhere", async () => {
    const whole = await piecesOf(xml);
    expect(await collect(parseKmlStream(chunks, adapter, SMALL))).toStrictEqual(whole);
    expect(await collect(parseKmlStream([...xml], adapter, SMALL))).toStrictEqual(whole);
  });

  it("gives documents of either version", () => {
    const pieces = parseKmlStream(xml, adapter);
    expectTypeOf(pieces).toEqualTypeOf<AsyncGenerator<KmlDocument, void, undefined>>();
  });
});
