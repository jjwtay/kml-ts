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
   * style with that id, or the style is in another file. Files are not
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
export interface AnyStyleMap<S> {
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

/** What a resolver needs to work with those of other files. */
export interface LinkedStyles<S> {
  /**
   * Gives the resolver of another file, by the part of a `styleUrl` before
   * `#`, or `undefined` when it does not have that file.
   */
  readonly resolverFor: (file: string) => StyleResolver<AnyFeature<S>, S> | undefined;
  /** Turns a link in this file into one that starts from the main file. */
  readonly rebase: (link: string) => string;
  /** Does the same with the links in a style of this file. */
  readonly rebaseStyle: (style: S) => S;
}

/** The styles of a document that have an id. */
interface StylesById<S> {
  /** Those that are children of a `<Document>`, which is where shared styles belong. */
  readonly shared: Map<string, S | AnyStyleMap<S>>;
  /** Those of other features. Real files link to such styles too. */
  readonly others: Map<string, S | AnyStyleMap<S>>;
}

/**
 * Adds the styles in `feature` to `styles`. Of two with one id in the same
 * place the last is kept, as Google Earth does.
 */
function addStyles<S extends AnyStyle>(feature: AnyFeatureTree<S>, styles: StylesById<S>): void {
  const byId = feature.kind === "Document" ? styles.shared : styles.others;
  for (const selector of feature.AbstractStyleSelectorGroup ?? []) {
    if (selector.id !== undefined) {
      byId.set(selector.id, selector);
    }
  }
  for (const child of feature.AbstractFeatureGroup ?? []) {
    addStyles(child, styles);
  }
}

/**
 * Makes the resolver of the document whose root feature is `root`. `empty` is a style with no
 * values. Without `linked`, styles in other files are missing.
 */
export function resolverOf<S extends AnyStyle>(
  root: AnyFeatureTree<S> | undefined,
  empty: S,
  linked?: LinkedStyles<S>,
): StyleResolver<AnyFeature<S>, S> {
  const nothing: ResolvedStyle<S> = { style: empty, missing: [] };
  let styles: StylesById<S> | undefined;
  /** What each `styleUrl` resolves to, so that each is resolved once. */
  const resolved = {
    normal: new Map<string, ResolvedStyle<S>>(),
    highlight: new Map<string, ResolvedStyle<S>>(),
  };

  function styleWithId(id: string): S | AnyStyleMap<S> | undefined {
    if (styles === undefined) {
      styles = { shared: new Map(), others: new Map() };
      if (root !== undefined) {
        addStyles(root, styles);
      }
    }
    return styles.shared.get(id) ?? styles.others.get(id);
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
      return { style: linked?.rebaseStyle(selector) ?? selector, missing: [] };
    }
    const pairs = (selector.Pair ?? []).filter(({ key }) => (key ?? "normal") === state);
    return merged(
      pairs.map(({ styleUrl, AbstractStyleSelectorGroup: own }) =>
        ofParts(styleUrl, own === undefined ? [] : [own], state),
      ),
    );
  }

  /** A style of another file. A link in `missing` that starts with `#` is of that file. */
  function ofLinked(url: string, state: StyleState): ResolvedStyle<S> | undefined {
    const hash = url.indexOf("#");
    if (hash < 1) {
      return undefined;
    }
    const file = url.slice(0, hash);
    const found = linked?.resolverFor(file)?.({ styleUrl: url.slice(hash) }, state);
    return (
      found && {
        style: found.style,
        missing: found.missing.map((link) =>
          link.startsWith("#") ? (linked?.rebase(`${file}${link}`) ?? link) : link,
        ),
      }
    );
  }

  function ofUrl(styleUrl: string, state: StyleState): ResolvedStyle<S> {
    const url = styleUrl.trim();
    if (url === "") {
      return nothing;
    }
    const known = resolved[state].get(url);
    if (known !== undefined) {
      return known;
    }
    // Until it is resolved it counts as empty, which ends a loop of style maps.
    resolved[state].set(url, nothing);
    const selector = url.startsWith("#") ? styleWithId(url.slice(1)) : undefined;
    const found = selector === undefined ? ofLinked(url, state) : ofSelector(selector, state);
    const result = found ?? { style: empty, missing: [linked?.rebase(url) ?? url] };
    resolved[state].set(url, result);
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
