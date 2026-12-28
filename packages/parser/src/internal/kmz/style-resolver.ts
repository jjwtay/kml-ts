import type { AbstractFeatureType as Feature22, Style as Style22 } from "@kml-ts/kml22-gx";
import type { AbstractFeatureType as Feature23, Style as Style23 } from "@kml-ts/kml23";
import type { XmlAdapter } from "@xmlez/adapter";

import type { ParsedKmz, ReadKmzOptions, ZipEntry } from "../../kmz-types.js";
import type { KmlDocument, ParseKmlTextOptions } from "../../types.js";
import { parseKmlText } from "../parse-text.js";
import { linkedStyleFiles } from "../style/links.js";
import { resolverOf, type StyleResolver } from "../style/resolve.js";
import { decodeXml } from "./decode-xml.js";
import { fileLookup } from "./file-lookup.js";
import { limitOf, readWithin } from "./limits.js";
import { linkRebaser, withIconLinks } from "./rebase.js";

/** Gives the style of a feature of a document of either version. */
export type KmlStyleResolver = StyleResolver<Feature22 | Feature23, Style22 | Style23>;

/**
 * Makes a function that gives the style a feature of a KMZ is drawn with. It
 * does what {@link styleResolver} does, and also finds the styles that are in
 * other KML files of the archive, such as for the `styleUrl` `styles.kml#road`.
 *
 * The files that the main one links to are read and parsed, each once, and
 * those that they link to in turn. A link is resolved from the folder of the
 * file it is in. A style in a file that is not in the archive, or that cannot
 * be read as KML, is listed in `missing`. Nothing is fetched.
 *
 * The links to icons in a style of another file, and those in `missing`, are
 * changed to start from the main file: `pin.png` in `styles/s.kml` is given as
 * `styles/pin.png`, which `kmz.file` finds. The text of a `<BalloonStyle>` is
 * given as it is.
 *
 * @param kmz - A parsed KMZ, as {@link parseKml} gives it. Its `file` is not needed.
 * @param adapter - Parses the XML of the linked files.
 * @param options - How the linked files are read. They can have `maxKmlBytes`
 * bytes together.
 * @returns The resolver, for the features of `kmz.document`.
 * @throws {@link KmzError} when the linked files have more than `maxKmlBytes`
 * bytes together, a `RangeError` when that is negative or `NaN`, and what the
 * zip adapter throws when it cannot read one. All reject the promise.
 *
 * @example
 * ```ts
 * const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
 * const styleOf = await kmzStyleResolver(kmz, fastXmlParserAdapter);
 *
 * styleOf(placemark).style.LineStyle?.width;
 * styleOf(placemark, "highlight"); // when it is pointed at
 * ```
 */
export async function kmzStyleResolver(
  kmz: Pick<ParsedKmz, "document" | "path" | "files">,
  adapter: XmlAdapter,
  options?: ParseKmlTextOptions & ReadKmzOptions,
): Promise<KmlStyleResolver> {
  const limit = limitOf("maxKmlBytes", options);
  // A file can link to the main one by its name. That is parsed already, so its bytes are not read.
  const main: ZipEntry = { path: kmz.path, bytes: () => Promise.resolve(new Uint8Array(0)) };
  const files = [main, ...kmz.files];
  const resolvers = new Map<ZipEntry, KmlStyleResolver>();
  const waiting = new Set<ZipEntry>();

  function add(entry: ZipEntry, document: KmlDocument): KmlStyleResolver {
    const root = document.kml.AbstractFeatureGroup;
    const fileOf = fileLookup(entry.path, files);
    const resolverFor = (href: string): KmlStyleResolver | undefined => {
      const file = fileOf(href);
      return file && resolvers.get(file);
    };
    const rebase = linkRebaser(entry.path, kmz.path);
    const resolver = resolverOf<Style22 | Style23>(
      root,
      { kind: "Style" },
      { resolverFor, rebase, rebaseStyle: (style) => withIconLinks(style, rebase) },
    );
    resolvers.set(entry, resolver);
    for (const href of linkedStyleFiles<Style22 | Style23>(root)) {
      const file = fileOf(href);
      if (file !== undefined) {
        waiting.add(file);
      }
    }
    return resolver;
  }

  const styleOf = add(main, kmz.document);
  let used = 0;
  // Files that are added on the way are visited too, and each only once.
  for (const entry of waiting) {
    if (entry !== main) {
      const bytes = await readWithin(entry, limit, used);
      used += bytes.length;
      const document = readable(bytes, adapter, options);
      if (document !== undefined) {
        add(entry, document);
      }
    }
  }
  return styleOf;
}

/** The document in a file, or `undefined` when it is not KML: a style is no reason to lose the rest. */
function readable(
  bytes: Uint8Array,
  adapter: XmlAdapter,
  options: ParseKmlTextOptions | undefined,
): KmlDocument | undefined {
  try {
    return parseKmlText(decodeXml(bytes), adapter, options);
  } catch {
    return undefined;
  }
}
