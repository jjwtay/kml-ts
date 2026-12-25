/** The adapters that our packages are measured with. */
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { saxAdapter } from "@xmlez/adapter-sax";

/** By the name that the results have for our packages with it. */
export const adapters = {
  "kml-ts, fast-xml-parser": fastXmlParserAdapter,
  "kml-ts, sax": saxAdapter,
};
