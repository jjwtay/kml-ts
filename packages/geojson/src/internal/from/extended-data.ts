/** The properties that KML has no element for, as `<ExtendedData>`. */

/** A `<Schema>`, which has the types of the values that are not text. */
export interface Schema {
  readonly name: string;
  readonly id: string;
  readonly SimpleField: readonly { readonly type: "double" | "bool"; readonly name: string }[];
}

export interface ExtendedData {
  readonly Data?: readonly { readonly name: string; readonly value: string }[];
  readonly SchemaData?: readonly {
    readonly schemaUrl: string;
    readonly SimpleData: readonly { readonly name: string; readonly value: string }[];
  }[];
}

function typeOf(value: unknown): "double" | "bool" | "text" {
  if (typeof value === "boolean") {
    return "bool";
  }
  return typeof value === "number" && Number.isFinite(value) ? "double" : "text";
}

function textOf(value: unknown): string {
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

/** The values of `data` that there are. */
function valuesOf(data: ReadonlyMap<string, unknown>): [string, unknown][] {
  return [...data].filter(([, value]) => value !== null && value !== undefined);
}

/**
 * The schema for the data of all features. A name whose values are all
 * numbers or all booleans has that type; any other is text. `undefined` when
 * all are text.
 *
 * @param taken - Ids that the schema cannot have.
 */
export function schemaFor(
  data: readonly ReadonlyMap<string, unknown>[],
  taken: ReadonlySet<string>,
): Schema | undefined {
  const types = new Map<string, "double" | "bool" | "text">();
  for (const [name, value] of data.flatMap(valuesOf)) {
    const type = typeOf(value);
    types.set(name, (types.get(name) ?? type) === type ? type : "text");
  }
  const SimpleField = [...types].flatMap(([name, type]) =>
    type === "text" ? [] : [{ type, name }],
  );
  if (SimpleField.length === 0) {
    return undefined;
  }
  let id = "properties";
  while (taken.has(id)) {
    id += "_";
  }
  return { name: "properties", id, SimpleField };
}

/** `data` with the types in `schema`, or `undefined` when there is none. */
export function extendedDataOf(
  data: ReadonlyMap<string, unknown>,
  fields: ReadonlySet<string>,
  schema: Schema | undefined,
): ExtendedData | undefined {
  const all = valuesOf(data).map(([name, value]) => ({ name, value: textOf(value) }));
  const Data = all.filter(({ name }) => !fields.has(name));
  const SimpleData = all.filter(({ name }) => fields.has(name));
  if (all.length === 0) {
    return undefined;
  }
  return {
    ...(Data.length === 0 ? {} : { Data }),
    ...(schema === undefined || SimpleData.length === 0
      ? {}
      : { SchemaData: [{ schemaUrl: `#${schema.id}`, SimpleData }] }),
  };
}
