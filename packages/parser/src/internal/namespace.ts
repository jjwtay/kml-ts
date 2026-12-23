/** The namespace of KML 2.2 and 2.3. */
export const KML_NAMESPACE = "http://www.opengis.net/kml/2.2";

/** The namespace of Google's `gx` extension of KML 2.2. */
export const GX_NAMESPACE = "http://www.google.com/kml/ext/2.2";

/**
 * `name` in each namespace that is read as KML, as `{namespace}name`, or as
 * `name` when that is none.
 */
export function kmlNames(
  name: string,
  aliases: Readonly<Record<string, string>> = {},
): readonly string[] {
  const old = Object.keys(aliases).filter((namespace) => aliases[namespace] === KML_NAMESPACE);
  return [KML_NAMESPACE, ...old].map((namespace) =>
    namespace === "" ? name : `{${namespace}}${name}`,
  );
}
