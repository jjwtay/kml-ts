/** The `<ExtendedData>` of a feature as properties. */
import type { KmlDocument } from "@kml-ts/parser";

import type { KmlFeature } from "../types.js";

/** The type of each field, by its name. */
type FieldTypes = ReadonlyMap<string, string>;

/** The schemas of a document, by their ids. */
export type Schemas = ReadonlyMap<string, FieldTypes>;

const NUMBERS: ReadonlySet<string> = new Set(["int", "uint", "short", "ushort", "float", "double"]);

const BOOLEANS: ReadonlyMap<string, boolean> = new Map([
  ["1", true],
  ["true", true],
  ["0", false],
  ["false", false],
]);

function addSchemas(feature: KmlFeature, schemas: Map<string, FieldTypes>): void {
  if (feature.kind === "Document") {
    for (const { id, SimpleField } of feature.Schema ?? []) {
      if (id !== undefined) {
        schemas.set(
          id,
          new Map((SimpleField ?? []).map(({ name = "", type = "" }) => [name, type])),
        );
      }
    }
  }
  if (feature.kind === "Document" || feature.kind === "Folder") {
    for (const child of feature.AbstractFeatureGroup ?? []) {
      addSchemas(child, schemas);
    }
  }
}

/** The schemas of `document`. */
export function schemasOf(document: KmlDocument): Schemas {
  const schemas = new Map<string, FieldTypes>();
  const root = document.kml.AbstractFeatureGroup;
  if (root !== undefined) {
    addSchemas(root, schemas);
  }
  return schemas;
}

/** `text` as a value of a field type, or as it is when it is not one. */
function typed(text: string, type: string | undefined): string | number | boolean | null {
  const value = text.trim();
  if (type === "bool") {
    return BOOLEANS.get(value.toLowerCase()) ?? text;
  }
  if (type === undefined || !NUMBERS.has(type)) {
    return text;
  }
  if (value === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : text;
}

function extendedDataOf(feature: KmlFeature) {
  if ("AbstractExtendedDataGroup" in feature) {
    const data = feature.AbstractExtendedDataGroup;
    return data?.kind === "ExtendedData" ? data : undefined;
  }
  return "ExtendedData" in feature ? feature.ExtendedData : undefined;
}

/** The name and value of everything in the `<ExtendedData>` of `feature`. */
export function dataEntries(feature: KmlFeature, schemas: Schemas): [string, unknown][] {
  const data = extendedDataOf(feature);
  return [
    ...(data?.Data ?? []).map(({ name = "", value }): [string, unknown] => [name, value]),
    ...(data?.SchemaData ?? []).flatMap(({ schemaUrl = "", SimpleData, SimpleArrayData }) => {
      const types = schemas.get(schemaUrl.trim().replace(/^#/, ""));
      return [
        ...(SimpleData ?? []).map(({ name, value }): [string, unknown] => [
          name,
          typed(value, types?.get(name)),
        ]),
        ...(SimpleArrayData ?? []).map(({ name = "", value }): [string, unknown] => [
          name,
          [...(value ?? [])],
        ]),
      ];
    }),
  ];
}
