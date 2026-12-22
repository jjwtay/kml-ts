/** The style a feature is drawn with, from its own style and the shared ones. */
import { mergedStyles } from "./merge.js";

/**
 * Which of the two styles of a `<StyleMap>` to use: `"normal"`, or
 * `"highlight"` for a feature that is pointed at.
 */
export type StyleState = "normal" | "highlight";

/** What a feature is drawn with. */
export interface ResolvedStyle<Style> {
  /**
   * The shared style with the feature's own style merged over it. It has only
   * the values that the document has: one that is not there has the default of
   * KML, such as white for a color.
   */
  readonly style: Style;
  /**
   * Every `styleUrl` that led to no style: the document has no
   * shared style with that id, or the style is in another file. Files are not
   * fetched.
   */
  readonly missing: readonly string[];
}

/**
 * Gives the style of a feature.
 *
 * @param feature - A placemark, folder, overlay or other feature of the document.
 * @param state - Which style of a `<StyleMap>` to use. `"normal"` when left out.
 */
export type StyleResolver<Feature, Style> = (
  feature: Feature,
  state?: StyleState,
) => ResolvedStyle<Style>;

/** A `<StyleMap>` of either version. */
interface AnyStyleMap<S> {
  readonly kind: "StyleMap";
  readonly id?: string;
  readonly Pair?: readonly AnyPair<S>[];
}

interface AnyPair<S> {
  readonly key?: StyleState;
  readonly styleUrl?: string;
  readonly AbstractStyleSelectorGroup?: S | AnyStyleMap<S>;
}

/** A `<Style>` of either version. */
export interface AnyStyle {
  readonly kind: "Style";
  readonly id?: string;
}

/** What a feature of either version has of styles. */
export interface AnyFeature<S> {
  readonly styleUrl?: string;
  readonly AbstractStyleSelectorGroup?: readonly (S | AnyStyleMap<S>)[];
}

/** A feature of either version, with the features in it. */
export interface AnyFeatureTree<S> extends AnyFeature<S> {
  readonly kind: string;
  readonly AbstractFeatureGroup?: readonly AnyFeatureTree<S>[];
}

/**
 * Adds the shared styles in `feature` to `styles`, by id: those that are
 * children of a `<Document>`. Of two with one id the last is kept, as Google
 * Earth does.
 */
function addSharedStyles<S extends AnyStyle>(
  feature: AnyFeatureTree<S>,
  styles: Map<string, S | AnyStyleMap<S>>,
): void {
  if (feature.kind === "Document") {
    for (const selector of feature.AbstractStyleSelectorGroup ?? []) {
      if (selector.id !== undefined) {
        styles.set(selector.id, selector);
      }
    }
  }
  for (const child of feature.AbstractFeatureGroup ?? []) {
    addSharedStyles(child, styles);
  }
}

/** Makes the resolver of the document whose root feature is `root`. `empty` is a style with no values. */
export function resolverOf<S extends AnyStyle>(
  root: AnyFeatureTree<S> | undefined,
  empty: S,
): StyleResolver<AnyFeature<S>, S> {
  const nothing: ResolvedStyle<S> = { style: empty, missing: [] };
  let shared: ReadonlyMap<string, S | AnyStyleMap<S>> | undefined;
  /** What each shared style resolves to, so that each is resolved once. */
  const resolved = {
    normal: new Map<string, ResolvedStyle<S>>(),
    highlight: new Map<string, ResolvedStyle<S>>(),
  };

  function sharedStyles(): ReadonlyMap<string, S | AnyStyleMap<S>> {
    if (shared === undefined) {
      const styles = new Map<string, S | AnyStyleMap<S>>();
      if (root !== undefined) {
        addSharedStyles(root, styles);
      }
      shared = styles;
    }
    return shared;
  }

  /** The results `parts` merged, each over the ones before it. */
  function merged(parts: readonly ResolvedStyle<S>[]): ResolvedStyle<S> {
    return {
      style: parts.reduce((under, { style }) => mergedStyles(under, style), empty),
      missing: [...new Set(parts.flatMap(({ missing }) => missing))],
    };
  }

  function ofSelector(selector: S | AnyStyleMap<S>, state: StyleState): ResolvedStyle<S> {
    if (selector.kind === "Style") {
      return { style: selector, missing: [] };
    }
    const pairs = (selector.Pair ?? []).filter(({ key }) => (key ?? "normal") === state);
    return merged(
      pairs.map(({ styleUrl, AbstractStyleSelectorGroup: own }) =>
        ofParts(styleUrl, own === undefined ? [] : [own], state),
      ),
    );
  }

  function ofUrl(styleUrl: string, state: StyleState): ResolvedStyle<S> {
    const url = styleUrl.trim();
    if (url === "") {
      return nothing;
    }
    const id = url.slice(1);
    const selector = url.startsWith("#") ? sharedStyles().get(id) : undefined;
    if (selector === undefined) {
      return { style: empty, missing: [url] };
    }
    const known = resolved[state].get(id);
    if (known !== undefined) {
      return known;
    }
    // Until it is resolved it counts as empty, which ends a loop of style maps.
    resolved[state].set(id, nothing);
    const result = ofSelector(selector, state);
    resolved[state].set(id, result);
    return result;
  }

  /** A shared style with a feature's or a pair's own styles merged over it. */
  function ofParts(
    styleUrl: string | undefined,
    own: readonly (S | AnyStyleMap<S>)[],
    state: StyleState,
  ): ResolvedStyle<S> {
    return merged([
      ofUrl(styleUrl ?? "", state),
      ...own.map((selector) => ofSelector(selector, state)),
    ]);
  }

  return (feature, state = "normal") =>
    ofParts(feature.styleUrl, feature.AbstractStyleSelectorGroup ?? [], state);
}
