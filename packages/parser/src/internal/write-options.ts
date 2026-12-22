import type { XmlWriteOptions } from "@xmlez/adapter";

import type { BuildKmlOptions } from "../types.js";
import { KML_NAMESPACE } from "./namespace.js";

/** The options of the generated builders for those of `buildKml`. */
export function writeOptions(options: BuildKmlOptions | undefined): XmlWriteOptions {
  return { prefixes: { [KML_NAMESPACE]: options?.prefix ?? "" } };
}
