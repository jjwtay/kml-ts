/** Finding the other files that the styles of a document are in. */
import type { AnyFeatureTree, AnyStyle, AnyStyleMap } from "./resolve.js";

function* urlsOfSelector<S extends AnyStyle>(selector: S | AnyStyleMap<S>): Generator<string> {
  if (selector.kind !== "StyleMap") {
    return;
  }
  for (const { styleUrl, AbstractStyleSelectorGroup: own } of selector.Pair ?? []) {
    yield styleUrl ?? "";
    if (own !== undefined) {
      yield* urlsOfSelector(own);
    }
  }
}

function* styleUrlsOf<S extends AnyStyle>(feature: AnyFeatureTree<S>): Generator<string> {
  yield feature.styleUrl ?? "";
  for (const selector of feature.AbstractStyleSelectorGroup ?? []) {
    yield* urlsOfSelector(selector);
  }
  for (const child of feature.AbstractFeatureGroup ?? []) {
    yield* styleUrlsOf(child);
  }
}

/** The part before `#` of every `styleUrl` in `root` that links to another file, each once. */
export function linkedStyleFiles<S extends AnyStyle>(
  root: AnyFeatureTree<S> | undefined,
): ReadonlySet<string> {
  const files = new Set<string>();
  for (const styleUrl of root === undefined ? [] : styleUrlsOf(root)) {
    const url = styleUrl.trim();
    const hash = url.indexOf("#");
    if (hash > 0) {
      files.add(url.slice(0, hash));
    }
  }
  return files;
}
