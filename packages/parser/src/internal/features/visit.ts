/** Going through the features of a document, of either version. */

/** The features that have others in them. */
type ContainerOf<Feature> = Extract<Feature, { readonly kind: "Document" | "Folder" }>;

/** A feature of a document, and where it is. */
export interface VisitedFeature<Feature extends { readonly kind: string }> {
  readonly feature: Feature;
  /** The `<Document>` and `<Folder>` elements it is in, from the outermost. */
  readonly parents: readonly ContainerOf<Feature>[];
}

function isContainer<Feature extends { readonly kind: string }>(
  feature: Feature,
): feature is ContainerOf<Feature> {
  return feature.kind === "Document" || feature.kind === "Folder";
}

/**
 * Visits `feature` and every feature in it, in document order.
 *
 * @param childrenOf - The features directly in a container of the version.
 */
export function* visit<Feature extends { readonly kind: string }>(
  feature: Feature | undefined,
  childrenOf: (container: ContainerOf<Feature>) => readonly Feature[] | undefined,
  parents: readonly ContainerOf<Feature>[] = [],
): Generator<VisitedFeature<Feature>, void, undefined> {
  if (feature === undefined) {
    return;
  }
  yield { feature, parents };
  if (isContainer(feature)) {
    const inside = [...parents, feature];
    for (const child of childrenOf(feature) ?? []) {
      yield* visit(child, childrenOf, inside);
    }
  }
}
