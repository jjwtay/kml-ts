/** Merging one style over another, value by value. */

type Values = Readonly<Record<string, unknown>>;

function isValues(value: unknown): value is Values {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function kindOf(value: unknown): unknown {
  return isValues(value) ? value["kind"] : undefined;
}

/** `over` in place of `under`, but for items whose kind `over` has none of. */
function mergedLists(under: readonly unknown[], over: readonly unknown[]): readonly unknown[] {
  const kinds = new Set(over.map(kindOf));
  return kinds.has(undefined)
    ? over
    : [...under.filter((item) => kindOf(item) !== undefined && !kinds.has(kindOf(item))), ...over];
}

function mergedValues(under: unknown, over: unknown): unknown {
  if (over === undefined) {
    return under;
  }
  if (Array.isArray(under) && Array.isArray(over)) {
    return mergedLists(under, over);
  }
  // Two elements of different kinds are alternatives, of which one is kept.
  if (!isValues(under) || !isValues(over) || kindOf(under) !== kindOf(over)) {
    return over;
  }
  const names = new Set([...Object.keys(under), ...Object.keys(over)]);
  return Object.fromEntries(
    [...names].map((name) => [name, mergedValues(under[name], over[name])]),
  );
}

/**
 * `under` with every value that `over` has replaced by it, at any depth.
 * Neither is changed.
 */
export function mergedStyles<S extends object>(under: S, over: S): S {
  // Each value of the result is one that S has in the same place in `under` or
  // in `over`, which the compiler cannot see through the untyped recursion.
  return mergedValues(under, over) as S;
}
