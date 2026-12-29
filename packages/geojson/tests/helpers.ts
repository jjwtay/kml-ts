import { readFileSync } from "node:fs";

import { parseKml, type KmlDocument } from "@kml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";

/** Parses `body` as the content of a `<kml>` of a version. */
export function kml(body: string, version: "2.2" | "2.3" = "2.2"): KmlDocument {
  const attributes = version === "2.3" ? ` version="2.3"` : "";
  return parseKml(
    `<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"${attributes}>${body}</kml>`,
    adapter,
    { errors: "throw" },
  );
}

/** Parses one of the parser's third-party fixtures. */
export function thirdParty(path: string): KmlDocument {
  const file = new URL(`../../parser/tests/fixtures/third-party/${path}`, import.meta.url);
  return parseKml(readFileSync(file, "utf8"), adapter, { errors: "throw" });
}
