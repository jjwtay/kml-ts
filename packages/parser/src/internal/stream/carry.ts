/** Adds to each piece what the pieces before had of its documents and folders, and the shared styles. */
import type { Slice } from "./slices.js";

interface Selector {
  readonly id?: string;
}

/** A feature of either version, with what is carried to later pieces. */
interface AnyFeature {
  readonly kind: string;
  readonly AbstractFeatureGroup?: readonly AnyFeature[];
  readonly AbstractStyleSelectorGroup?: readonly Selector[];
  readonly Schema?: readonly unknown[];
}

/** A `<kml>` of either version. */
interface AnyKml {
  readonly AbstractFeatureGroup?: AnyFeature;
}

function isContainer({ kind }: AnyFeature): boolean {
  return kind === "Document" || kind === "Folder";
}

function entriesOf(value: object): [string, unknown][] {
  return Object.entries(value);
}

/** `later` with all that `earlier`, the part of the same element before it, had. */
function joined<T extends object>(earlier: object, later: T): T {
  const before = new Map(entriesOf(earlier));
  const lists = entriesOf(later).flatMap(([name, value]) => {
    const list = before.get(name);
    return Array.isArray(value) && Array.isArray(list) ? [[name, [...list, ...value]]] : [];
  });
  return { ...later, ...earlier, ...Object.fromEntries(lists) };
}

/** `feature`, and the first features in each other in it, joined with those of `open`. */
function restored<F extends AnyFeature>(feature: F, open: readonly AnyFeature[]): F {
  const [earlier, ...inner] = open;
  if (earlier === undefined) {
    return feature;
  }
  const [first, ...others] = feature.AbstractFeatureGroup ?? [];
  return joined(
    earlier,
    first === undefined
      ? feature
      : { ...feature, AbstractFeatureGroup: [restored(first, inner), ...others] },
  );
}

/** The documents and folders at the end of `feature`, from the outermost: the next piece can go on in them. */
function lastContainers(feature: AnyFeature | undefined): readonly AnyFeature[] {
  return feature === undefined || !isContainer(feature)
    ? []
    : [feature, ...lastContainers(feature.AbstractFeatureGroup?.at(-1))];
}

function withoutFeatures<T extends AnyFeature | AnyKml>({
  AbstractFeatureGroup: _features,
  ...own
}: T): Omit<T, "AbstractFeatureGroup"> {
  return own;
}

/** Remembers what later pieces need of the pieces before. */
export class Carry {
  #kml: object = {};
  /** The documents and folders that may go on, from the outermost, without their features. */
  #open: readonly AnyFeature[] = [];
  /** What documents and folders that have ended had, for features that come later. */
  readonly #stylesOfDocuments: Selector[] = [];
  readonly #stylesOfFolders: Selector[] = [];
  readonly #schemas: unknown[] = [];

  /** The `<kml>` of a piece with what it needs of those before. */
  add<K extends AnyKml>(kml: K, { depth, featuresBefore, hasSeveral }: Slice): K {
    for (const ended of this.#open.slice(depth)) {
      this.#end(ended);
    }
    const root = kml.AbstractFeatureGroup;
    // Several features were read as those of one <Document>, which is not in the file.
    const [first, ...others] = hasSeveral ? (root?.AbstractFeatureGroup ?? []) : root ? [root] : [];
    const features =
      first === undefined ? [] : [restored(first, this.#open.slice(0, depth)), ...others];

    const isOne = features.length === 1 && featuresBefore === 0;
    const [only] = isOne ? features : [];
    const whole: AnyFeature | undefined =
      features.length === 0
        ? root
        : this.#withEnded(only ?? { kind: "Document", AbstractFeatureGroup: features });
    const result = joined(this.#kml, kml);

    this.#kml = withoutFeatures(result);
    const last = lastContainers(features.at(-1));
    for (const feature of features) {
      this.#endAllBut(new Set(last), feature);
    }
    this.#open = last.map(withoutFeatures);
    return whole === undefined ? result : { ...result, AbstractFeatureGroup: whole };
  }

  /** `feature`, the outermost of a piece, with the styles and schemas of what has ended. */
  #withEnded(feature: AnyFeature): AnyFeature {
    // The last style with an id counts, and those of documents come before others.
    const styles = [
      ...this.#stylesOfFolders,
      ...(feature.AbstractStyleSelectorGroup ?? []),
      ...this.#stylesOfDocuments,
    ];
    const schemas = [...(feature.Schema ?? []), ...this.#schemas];
    return !isContainer(feature)
      ? feature
      : {
          ...feature,
          ...(styles.length === 0 ? {} : { AbstractStyleSelectorGroup: styles }),
          ...(schemas.length === 0 || feature.kind !== "Document" ? {} : { Schema: schemas }),
        };
  }

  #end({ kind, AbstractStyleSelectorGroup: styles = [], Schema: schemas = [] }: AnyFeature): void {
    const ended = kind === "Document" ? this.#stylesOfDocuments : this.#stylesOfFolders;
    ended.push(...styles.filter(({ id }) => id !== undefined));
    this.#schemas.push(...schemas);
  }

  /** Ends `feature` and all documents and folders in it, but those that may go on. */
  #endAllBut(open: ReadonlySet<AnyFeature>, feature: AnyFeature): void {
    if (!isContainer(feature)) {
      return;
    }
    for (const child of feature.AbstractFeatureGroup ?? []) {
      this.#endAllBut(open, child);
    }
    if (!open.has(feature)) {
      this.#end(feature);
    }
  }
}
