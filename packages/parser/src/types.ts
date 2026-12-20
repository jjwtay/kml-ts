/** Shared public types of @kml-ts/parser. */
import type { Kml as Kml22Gx } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";

/**
 * The KML versions a document is read as. `"2.2"` is OGC KML 2.2 with the
 * Google `gx` extension, typed by `@kml-ts/kml22-gx`; `"2.3"` is OGC KML 2.3,
 * typed by `@kml-ts/kml23`.
 */
export type KmlVersion = "2.2" | "2.3";

/** A KML 2.2 document, which may use the Google `gx` extension. */
export interface Kml22GxDocument {
  readonly version: "2.2";
  /** The `<kml>` root element. */
  readonly kml: Kml22Gx;
}

/** A KML 2.3 document. */
export interface Kml23Document {
  readonly version: "2.3";
  /** The `<kml>` root element. */
  readonly kml: Kml23;
}

/**
 * A parsed KML document with the version it was read as. Compare
 * `version` to narrow `kml` to the types of that version.
 *
 * @example
 * ```ts
 * function describe(document: KmlDocument): string {
 *   return document.version === "2.3"
 *     ? `KML ${document.kml.version ?? "2.3"}` // typed by @kml-ts/kml23
 *     : "KML 2.2"; // typed by @kml-ts/kml22-gx
 * }
 * ```
 */
export type KmlDocument = Kml22GxDocument | Kml23Document;
