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

/**
 * How a document that is not valid KML is read. Files written by hand and by
 * older programs often differ from the schema in a few small ways, and
 * without these options one such difference makes the whole document
 * unreadable.
 *
 * {@link parseKml} reads with {@link defaultReadOptions} unless it is given
 * others in {@link ParseKmlTextOptions.read}; {@link strictReadOptions} reads
 * valid KML only. The options change what is read, not what is written:
 * {@link buildKml} always writes the KML namespace and the values the schema
 * has.
 *
 * @example
 * The defaults with one of them changed:
 * ```ts
 * import { defaultReadOptions, parseKml } from "@kml-ts/parser";
 *
 * const document = parseKml(xml, adapter, {
 *   read: { ...defaultReadOptions, booleans: "exact" },
 * });
 * ```
 */
export interface KmlReadOptions {
  /**
   * Namespaces read as another one: a name in a namespace that is a key is
   * read as the same name in the namespace that is its value. With
   * `{ "http://earth.google.com/kml/2.1": "http://www.opengis.net/kml/2.2" }`
   * a document Google Earth wrote before KML 2.2 is read as KML.
   *
   * The key `""` is a name in no namespace, so that a document with no
   * namespace declaration can be read. A value of `""` is not allowed:
   * parsing then throws a `TypeError`. Aliases are not chained.
   *
   * Elements of other namespaces that are kept as they are, such as those in
   * `<ExtendedData>`, keep the namespaces the document declared.
   *
   * @defaultValue `{}`: no namespace is read as another one.
   */
  readonly namespaceAliases?: Readonly<Record<string, string>>;
  /**
   * `"exact"` reads `true`, `false`, `1` and `0` only, which is what KML
   * allows. `"ignoreCase"` also reads other capitalisations of `true` and
   * `false`, such as `True` and `TRUE`. White space around the value is read
   * with either.
   *
   * @defaultValue `"exact"`
   */
  readonly booleans?: "exact" | "ignoreCase";
  /**
   * What an element or attribute that takes a number, a boolean or one of a
   * list of words is read as when it has no value, such as `<drawOrder/>`.
   * `"error"` throws. `"absent"` reads it as if it were not in the document,
   * so the parsed document has no such property. Elements that take text,
   * such as `<name/>`, are read as `""` with either.
   *
   * @defaultValue `"error"`
   */
  readonly emptyScalars?: "error" | "absent";
  /**
   * The elements to keep where KML allows one of several and a document has
   * more than one, such as `<altitudeMode>` and `<gx:altitudeMode>`. Each is
   * written `{namespace}name`: `{http://www.opengis.net/kml/2.2}altitudeMode`.
   *
   * When exactly one of the elements found is listed, it is read. The others
   * are left out: they are not reported, and not written by {@link buildKml}.
   * Otherwise parsing throws, as it does when the listed element is empty and
   * read as absent. The same element twice where one is allowed always throws.
   *
   * With `namespaceAliases`, list the name in the namespace it is read as.
   *
   * @defaultValue `[]`: more than one element throws.
   */
  readonly preferElements?: readonly string[];
}

/** The options of parsing KML text: those of {@link parseKml} that are not about KMZ archives. */
export interface ParseKmlTextOptions {
  /**
   * How a document that is not valid KML is read. Options given here are used
   * in place of the defaults and not merged with them: spread
   * {@link defaultReadOptions} to change one of them, and pass
   * {@link strictReadOptions} to read valid KML only.
   *
   * @defaultValue {@link defaultReadOptions}
   */
  readonly read?: KmlReadOptions;
}

/** Options of {@link buildKml}: how the XML is written. The KML it contains is the same with each. */
export interface BuildKmlOptions {
  /**
   * The prefix of the KML elements. With `""` they have none, as in
   * `<Placemark>`; with `"kml"` they are written as `<kml:Placemark>`. Both
   * are the same KML, but some programs that read KML, such as
   * `@tmcw/togeojson`, only find elements without a prefix.
   *
   * Elements of other namespaces keep their own prefix, such as
   * `<gx:Track>`. Building throws a `TypeError` when the prefix is that of
   * another namespace, such as `"gx"`, or is not a valid name.
   *
   * @defaultValue `""`
   */
  readonly prefix?: string;
}
