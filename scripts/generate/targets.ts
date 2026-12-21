/** What is generated: one types package and one parser module per KML version. */

/** A KML version to generate types and a parser for. */
export interface GenerateTarget {
  /** The directory under `packages/`, and the name of the generated modules. */
  readonly name: string;
  /** The npm name of the types package. */
  readonly packageName: string;
  /** The URL of the schema to generate from; it and its imports are read from `schemas/`, or downloaded. */
  readonly schema: string;
  /**
   * Prefixes for the kinds of elements, by namespace URI, for namespaces whose
   * elements share names with elements of another namespace of the schema.
   */
  readonly kindPrefixes?: Readonly<Record<string, string>>;
}

/** The generated modules of a target, relative to the repository root. */
export interface TargetFiles {
  readonly types: string;
  readonly parser: string;
}

export const TARGETS: readonly GenerateTarget[] = [
  {
    name: "kml22-gx",
    packageName: "@kml-ts/kml22-gx",
    schema: "https://developers.google.com/kml/schema/kml22gx.xsd",
    // gx has an altitudeMode, a TimeSpan and a TimeStamp of its own beside those of KML.
    kindPrefixes: { "http://www.google.com/kml/ext/2.2": "gx" },
  },
  {
    name: "kml23",
    packageName: "@kml-ts/kml23",
    schema: "http://schemas.opengis.net/kml/2.3/ogckml23.xsd",
  },
];

/** Where the modules of `target` are written. */
export function targetFiles(target: GenerateTarget): TargetFiles {
  return {
    types: `packages/${target.name}/src/generated/${target.name}.ts`,
    parser: `packages/parser/src/generated/${target.name}.xml.ts`,
  };
}
