/** Shared public types of @kml-ts/parser. */
import type { Kml as Kml22Gx } from "@kml-ts/kml22-gx";
import type { Kml as Kml23 } from "@kml-ts/kml23";
import type { XmlDataError } from "@xmlez/adapter";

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
   * What happens when `<kml>`, the root element, is in a namespace that is not
   * the one of KML and not in `namespaceAliases`, such as `http://opengis.net`,
   * or in none. `"kml"` reads that namespace as the one of KML, in the whole
   * document, as if `namespaceAliases` had it. `"error"` throws.
   *
   * A `<kml>` in the namespace of `gx` throws with either, and so does a root
   * element with another name.
   *
   * @defaultValue `"error"`
   */
  readonly unknownRootNamespace?: "kml" | "error";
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
   * What a whole number that a `number` cannot hold, such as
   * `<drawOrder>9007199254740993</drawOrder>`, is read as. `"error"` throws,
   * and `"round"` reads the nearest one that it can. One that is too large for
   * any `number` throws with either.
   *
   * @defaultValue `"error"`
   */
  readonly inexactIntegers?: "error" | "round";
  /**
   * The elements to keep where KML allows one of several and a document has
   * more than one, such as `<altitudeMode>` and `<gx:altitudeMode>`. Each is
   * written `{namespace}name`: `{http://www.opengis.net/kml/2.2}altitudeMode`.
   *
   * When exactly one of the elements found is listed, it is read. The others
   * are left out and not written by {@link buildKml};
   * {@link ParseKmlTextOptions.onReport} tells which.
   * Otherwise parsing throws, as it does when the listed element is empty and
   * read as absent. The same element twice where one is allowed always throws.
   *
   * With `namespaceAliases`, list the name in the namespace it is read as.
   *
   * @defaultValue `[]`: more than one element throws.
   */
  readonly preferElements?: readonly string[];
  /**
   * What happens with `<gx:CascadingStyle>`, in which Google Earth on the web
   * writes its shared styles. It is in no schema of KML or `gx`. `"style"`
   * reads it as the `<Style>` in it, with its id, so that a `styleUrl` finds
   * it; {@link buildKml} then writes a `<Style>`. `"leaveOut"` leaves it out
   * like any element that KML does not have, and the features that use it have
   * no style.
   *
   * What it has beside the `<Style>`, which is a `<styleUrl>` in some files, is
   * left out with either. KML 2.3 has no `gx`, and there it is always left out.
   *
   * @defaultValue `"leaveOut"`
   */
  readonly cascadingStyles?: "style" | "leaveOut";
  /**
   * What happens with geometries without coordinates in a `<Placemark>` that has
   * several geometries, where KML allows one. The location history of Google has
   * an empty `<Point>` before each `<gx:Track>`. `"leaveOut"` leaves out those
   * without coordinates, or all but the first when none has any. `"keep"` keeps
   * them, so that parsing throws.
   *
   * With either, parsing throws when two of them have coordinates, and a
   * geometry that is the only one is read, empty or not. A `<Model>` counts as
   * one with coordinates.
   *
   * {@link ParseKmlTextOptions.onReport} tells which were left out, with the
   * reason `"unknownElement"` and a `name` that is not in the KML namespace.
   *
   * @defaultValue `"keep"`
   */
  readonly emptyGeometries?: "leaveOut" | "keep";
  /**
   * What happens in KML 2.2 with a `<Track>` or `<MultiTrack>` in the namespace
   * of KML, where only `gx` has them. Some programs write
   * them without the prefix. `"anyNamespace"` reads them as those of `gx`, and
   * so the `<coord>`, `<angles>` and `<interpolate>` directly in them;
   * {@link buildKml} then writes all of these with `gx:`. `"gxOnly"` leaves them
   * out like any element that KML does not have.
   *
   * An element with one of these names but without a `<when>`, `<coord>` or
   * track in it is not taken for a track. KML 2.3 has tracks of its own, and
   * there this option does nothing.
   *
   * @defaultValue `"gxOnly"`
   */
  readonly tracks?: "anyNamespace" | "gxOnly";
  /**
   * What happens when `<kml>` has several features, such as two `<Placemark>`,
   * where KML allows one. `"document"` reads them as the content of one new
   * `<Document>`, in the same order; {@link buildKml} then writes that
   * `<Document>`, and errors and reports have it in their paths. `"error"`
   * makes it an error: with `errors: "throw"` it throws, and else the first is
   * kept.
   *
   * @defaultValue `"error"`
   */
  readonly severalFeatures?: "document" | "error";
  /**
   * What happens when an `<innerBoundaryIs>` has several rings, where KML allows
   * one. City portals write all holes of a polygon like that. `"split"` reads
   * each ring as a hole, as if it had an `<innerBoundaryIs>` of its own;
   * {@link buildKml} then writes them so. `"error"` makes it an error: with
   * `errors: "throw"` it throws, and else the first is kept.
   *
   * An `<outerBoundaryIs>` with several rings is always an error, since that can
   * mean several things.
   *
   * @defaultValue `"error"`
   */
  readonly severalHoles?: "split" | "error";
  /**
   * What happens with an error: content that is not valid KML and that the other
   * options do not forgive. Where they say that something throws, that is with
   * `"throw"`. `"ignore"` leaves it out without a sign, or with a report when
   * there is an {@link ParseKmlTextOptions.onReport}.
   *
   * {@link ParseKmlTextOptions.errors} is used in place of this one, and says
   * what is left out. This one is there so that {@link strictReadOptions} throw.
   *
   * @defaultValue `"throw"`
   */
  readonly errors?: "ignore" | "throw";
}

/**
 * Something that a KML document has and the parsed document does not, or that
 * is wrong with it, as {@link ParseKmlTextOptions.onReport} gets it.
 */
export interface KmlReadReport {
  /**
   * Why there is a report. Without `errors: "report"`:
   *
   * - `"unknownElement"`, `"unknownAttribute"`, `"unknownText"`: KML does not
   *   have it, or not in this place. There is one report for an element, and
   *   none for what is in it.
   * - `"emptyValue"`: it has no value, and `emptyScalars` is `"absent"`.
   * - `"notPreferred"`: `preferElements` has another element of the same place.
   *
   * With `errors: "report"` also:
   *
   * - `"invalid"`: it cannot be read, or misses something that it needs.
   * - `"tooMany"`: KML allows one, and one before it was read.
   * - `"defaultUsed"`: it is required and cannot be read, and has the default
   *   of the schema.
   *
   * Later versions can add reasons, so handle one that you do not know as well.
   */
  readonly reason:
    | "unknownElement"
    | "unknownAttribute"
    | "unknownText"
    | "emptyValue"
    | "notPreferred"
    | "invalid"
    | "tooMany"
    | "defaultUsed"
    | (string & {});
  /**
   * Where it is: `/kml/Placemark/LookAt/roll` for an element and
   * `/kml/Placemark/@foo` for an attribute, with an index such as
   * `/kml/Placemark/name[1]` when there can be several. It starts at 0 and counts
   * the elements with the same name: `/kml/Document/Folder[0]` is the first
   * folder, also when it comes after a placemark.
   */
  readonly path: string;
  /**
   * The name of the element or attribute, as `{namespace}name`, or as it is
   * written when the document does not declare its prefix. Text has none.
   */
  readonly name?: string;
  /** What happened, for people: `expected a boolean, got "yes"`. */
  readonly message: string;
  /** The error that was not thrown, with `errors: "report"`. */
  readonly error?: XmlDataError;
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
  /**
   * What happens with content that is not valid KML and that `read` does not
   * forgive. `"throw"` throws an `XmlDataError`, and nothing is read.
   * `"ignore"` leaves it out without a sign, and `"report"` leaves it out and
   * calls `onReport`. With both, the rest is read:
   *
   * - A value that cannot be read is left out, and so is an object without
   *   something that it needs, such as a `<Data>` without a `<value>`.
   * - Where KML allows one element and there are more, the first that can be
   *   read is kept.
   *
   * What is read is always valid for the types. A document that is not XML, or
   * not a `<kml>` element, throws with each of them.
   *
   * Do not use `"ignore"` for a file that you change and write back: what was
   * left out is then lost, and nobody knows.
   *
   * @defaultValue What the `errors` of `read` say, which is `"ignore"` in
   * {@link defaultReadOptions} and `"throw"` in {@link strictReadOptions}. An
   * `onReport` makes `"report"` of that `"ignore"`, and does not change `"throw"`.
   */
  readonly errors?: "ignore" | "report" | "throw";
  /**
   * Is called for all that the document has and the result does not, such as
   * an element that KML does not have. `errors: "report"` needs it, and with
   * `errors: "ignore"` it is a `TypeError`, since it would not be called. It does
   * not change what is read, except that errors are reported where they were
   * ignored, and an error that it throws stops the parsing. The
   * reports are not in the order of the document, and most come at the end.
   *
   * @defaultValue None: such content is left out without a sign.
   */
  readonly onReport?: (report: KmlReadReport) => void;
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
