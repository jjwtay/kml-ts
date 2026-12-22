import type { KmlReadOptions } from "../types.js";

/** The namespace of KML 2.2 and 2.3. */
const KML_NAMESPACE = "http://www.opengis.net/kml/2.2";

/**
 * How {@link parseKml} reads a document unless told otherwise: as programs
 * that show KML do, forgiving the ways real files differ from the schema.
 *
 * - **Old namespaces.** A document in `http://earth.google.com/kml/2.0`,
 *   `2.1` or `2.2`, the namespaces KML had before it became an OGC standard,
 *   and a document in no namespace, is read as KML 2.2.
 * - **Booleans in any case.** `TRUE` and `False` are read as `true` and `false`.
 * - **Empty values.** An element that takes a number, a boolean or one of a
 *   list of words and has no value, such as `<drawOrder/>`, is left out.
 * - **Two altitude modes.** Of an `<altitudeMode>` and a `<gx:altitudeMode>`
 *   in the same place, where KML allows one, the `<altitudeMode>` is read and
 *   the other is left out.
 *
 * Elements and values that KML 2.2 does not have are not read: an element is
 * left out, and a value such as `<visibility>yes</visibility>` throws.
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
  booleans: "ignoreCase",
  emptyScalars: "absent",
  preferElements: Object.freeze([`{${KML_NAMESPACE}}altitudeMode`]),
});

/**
 * Reads valid KML only: the root element has to be in the KML namespace,
 * booleans are `true`, `false`, `1` or `0`, and an element that takes a
 * number, a boolean or one of a list of words has to have a value, and only
 * one element may be there where KML allows one of several. Anything else
 * throws an `XmlDataError` that says where in the document it is.
 *
 * Elements that KML does not have are still left out without an error.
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
  booleans: "exact",
  emptyScalars: "error",
  preferElements: Object.freeze([]),
});
