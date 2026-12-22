/** Folders made from the names that features have of them. */
import type { Reader } from "./taker.js";

interface Placed<Feature> {
  /** The names of the folders it is in, from the outermost. */
  readonly folders: readonly string[];
  readonly feature: Feature;
}

/** The names of folders: a list of at least one text. */
export const folderNames: Reader<readonly string[]> = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((name): name is string => typeof name === "string")
    ? value
    : undefined;

/**
 * Puts features in their folders. Those with the same names are in one folder,
 * which is where the first of them is.
 *
 * @param folder - Makes a folder of a version. A name of `""` is that of a folder without one.
 */
export function inFolders<Feature>(
  placed: readonly Placed<Feature>[],
  folder: (name: { readonly name?: string }, features: readonly Feature[]) => Feature,
  depth = 0,
): Feature[] {
  const inside = new Map<string, Placed<Feature>[]>();
  const makers: (() => Feature)[] = [];
  for (const one of placed) {
    const name = one.folders[depth];
    const known = name === undefined ? undefined : inside.get(name);
    if (name === undefined) {
      makers.push(() => one.feature);
    } else if (known === undefined) {
      const first = [one];
      inside.set(name, first);
      makers.push(() => folder(name === "" ? {} : { name }, inFolders(first, folder, depth + 1)));
    } else {
      known.push(one);
    }
  }
  return makers.map((make) => make());
}
