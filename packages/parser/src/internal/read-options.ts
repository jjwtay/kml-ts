import type { XmlReadOptions } from "@xmlez/adapter";

import type { KmlReadOptions, ParseKmlTextOptions } from "../types.js";
import { KML_NAMESPACE } from "./namespace.js";

/**
 * How {@link parseKml} reads a document unless told otherwise: as programs
 * that show KML do, forgiving the ways real files differ from the schema.
 *
 * - **Old namespaces.** A document in `http://earth.google.com/kml/2.0`,
 *   `2.1` or `2.2`, the namespaces KML had before it became an OGC standard,
 *   and a document in no namespace, is read as KML 2.2.
 * - **Unknown namespaces.** A `<kml>` in any other namespace, such as
 *   `http://opengis.net`, is read as if that were the one of KML.
 * - **Booleans in any case.** `TRUE` and `False` are read as `true` and `false`.
 * - **Empty values.** An element that takes a number, a boolean or one of a
 *   list of words and has no value, such as `<drawOrder/>`, is left out.
 * - **Two altitude modes.** Of an `<altitudeMode>` and a `<gx:altitudeMode>`
 *   in the same place, where KML allows one, the `<altitudeMode>` is read and
 *   the other is left out.
 * - **Very large whole numbers.** One that a `number` cannot hold, such as
 *   `9007199254740993`, is read as the nearest one that it can.
 * - **Styles of Google Earth on the web.** A `<gx:CascadingStyle>` is read as
 *   the `<Style>` in it.
 * - **Empty geometries.** Where a placemark has several geometries and KML
 *   allows one, those without coordinates are left out.
 * - **Tracks without `gx`.** In KML 2.2, a `<Track>` or `<MultiTrack>` in the
 *   namespace of KML is read as the one of `gx`.
 * - **Several features.** Where `<kml>` has more than one feature, they are read
 *   as those of one `<Document>`.
 * - **Several holes.** Where an `<innerBoundaryIs>` has more than one ring, each is
 *   read as a hole.
 *
 * What is still not valid KML then is left out: an element that KML does not
 * have, and a value such as `<visibility>yes</visibility>`. With an
 * {@link ParseKmlTextOptions.onReport} you are told about it, and with
 * {@link ParseKmlTextOptions.errors} set to `"throw"` such a value throws.
 *
 * The object is frozen. Spread it to read with one of the options changed.
 *
 * @example
 * ```ts
 * import { defaultReadOptions, parseKml } from "@kml-ts/parser";
 *
 * parseKml(xml, adapter); // reads with defaultReadOptions
 * parseKml(xml, adapter, { read: { ...defaultReadOptions, emptyScalars: "error" } });
 * ```
 */
export const defaultReadOptions: Readonly<Required<KmlReadOptions>> = Object.freeze({
  namespaceAliases: Object.freeze({
    "": KML_NAMESPACE,
    "http://earth.google.com/kml/2.0": KML_NAMESPACE,
    "http://earth.google.com/kml/2.1": KML_NAMESPACE,
    "http://earth.google.com/kml/2.2": KML_NAMESPACE,
  }),
  unknownRootNamespace: "kml",
  booleans: "ignoreCase",
  emptyScalars: "absent",
  inexactIntegers: "round",
  preferElements: Object.freeze([`{${KML_NAMESPACE}}altitudeMode`]),
  cascadingStyles: "style",
  emptyGeometries: "leaveOut",
  tracks: "anyNamespace",
  severalFeatures: "document",
  severalHoles: "split",
  errors: "ignore",
});

/**
 * Reads valid KML only: the root element has to be in the KML namespace,
 * booleans are `true`, `false`, `1` or `0`, and an element that takes a
 * number, a boolean or one of a list of words has to have a value, and only
 * one element may be there where KML allows one of several. Anything else
 * throws an `XmlDataError` that says where in the document it is, unless
 * {@link ParseKmlTextOptions.errors} is given and says otherwise.
 *
 * Elements that KML does not have are still left out without an error;
 * {@link ParseKmlTextOptions.onReport} tells which.
 *
 * The object is frozen.
 *
 * @example
 * ```ts
 * import { parseKml, strictReadOptions } from "@kml-ts/parser";
 *
 * const document = parseKml(xml, adapter, { read: strictReadOptions });
 * ```
 */
export const strictReadOptions: Readonly<Required<KmlReadOptions>> = Object.freeze({
  namespaceAliases: Object.freeze({}),
  unknownRootNamespace: "error",
  booleans: "exact",
  emptyScalars: "error",
  inexactIntegers: "error",
  preferElements: Object.freeze([]),
  cascadingStyles: "leaveOut",
  emptyGeometries: "keep",
  tracks: "gxOnly",
  severalFeatures: "error",
  severalHoles: "error",
  errors: "throw",
});

/**
 * What happens with errors: what `errors` says, and else what `read` says,
 * where an `onReport` makes `"report"` of `"ignore"`.
 */
export function errorsOf({
  read = defaultReadOptions,
  errors,
  onReport,
}: ParseKmlTextOptions = {}): "ignore" | "report" | "throw" {
  if (errors === "ignore" && onReport !== undefined) {
    throw new TypeError('errors: "ignore" does not call onReport: leave out one of the two');
  }
  const { errors: otherwise = "throw" } = read;
  return errors ?? (otherwise === "ignore" && onReport !== undefined ? "report" : otherwise);
}

/** The options for a generated parser, from those of `parseKml`. */
export function xmlReadOptions(options: ParseKmlTextOptions = {}): XmlReadOptions {
  const { read = defaultReadOptions, onReport } = options;
  // For this package and not for the generated parsers: see root-namespace.ts and known-content.ts.
  const {
    unknownRootNamespace: _namespace,
    cascadingStyles: _styles,
    emptyGeometries: _geometries,
    tracks: _tracks,
    severalFeatures: _features,
    severalHoles: _holes,
    errors: _errors,
    ...forGenerated
  } = read;
  return {
    ...forGenerated,
    errors: errorsOf(options),
    ...(onReport === undefined ? {} : { onReport }),
  };
}
