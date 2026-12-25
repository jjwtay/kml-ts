import type { XmlAdapter } from "@xmlez/adapter";

import type { ParsedKmz, ParseKmlOptions, StoredKmz } from "../../kmz-types.js";
import { parseKmlText } from "../parse-text.js";
import { limitOf } from "./limits.js";
import { readKmz } from "./read.js";
import { toStoredKmz } from "./stored.js";
import { zipOf } from "./zip-of.js";

/**
 * Parses the main KML file of a KMZ archive. Rejects when there is no zip
 * adapter to open it. With `dataUrls` the files are read and given as
 * `data:` URLs.
 */
export async function parseKmz(
  kmz: Uint8Array | ArrayBuffer,
  adapter: XmlAdapter,
  options: ParseKmlOptions | undefined,
): Promise<ParsedKmz | StoredKmz> {
  const zip = zipOf(options);
  // Checked before anything is read, and not after the KML is parsed.
  limitOf("maxFilesBytes", options);
  const { path, xml, files, file } = await readKmz(kmz, zip, options);
  const parsed: ParsedKmz = {
    document: parseKmlText(xml, adapter, options),
    path,
    files,
    file,
  };
  return options?.dataUrls === true ? toStoredKmz(parsed, options) : parsed;
}
