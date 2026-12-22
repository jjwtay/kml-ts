/** Features as KML 2.3. */
import type { Kml23Document } from "@kml-ts/parser";

import type { FeatureOf, KmlStyle } from "../../types.js";
import type { Draft, Drafts } from "./draft.js";
import { inFolders } from "./folders.js";
import type { Samples, TrackMaker } from "./geometry.js";

type Track =
  | ({ readonly kind: "Track" } & Samples)
  | { readonly kind: "MultiTrack"; readonly Track: readonly Samples[] };

export const tracks23: TrackMaker<Track> = {
  track: (samples) => ({ kind: "Track", ...samples }),
  multiTrack: (tracks) => ({ kind: "MultiTrack", Track: tracks }),
};

function featureOf({
  common,
  shape,
  overlay,
  link,
  data,
}: Draft<KmlStyle<"2.3">, Track>): FeatureOf<"2.3"> {
  const feature = {
    ...common,
    ...(data === undefined
      ? {}
      : { AbstractExtendedDataGroup: { kind: "ExtendedData", ...data } as const }),
  };
  if (link !== undefined) {
    const { href } = link;
    return {
      kind: "NetworkLink",
      ...feature,
      ...(href === undefined ? {} : { AbstractLinkGroup: { kind: "Link", href } }),
    };
  }
  if (overlay === undefined) {
    return {
      kind: "Placemark",
      ...feature,
      ...(shape === undefined ? {} : { AbstractGeometryGroup: shape }),
    };
  }
  const { extent, href } = overlay;
  return {
    kind: "GroundOverlay",
    ...feature,
    ...(href === undefined ? {} : { Icon: { href } }),
    AbstractExtentGroup: extent,
  };
}

function folderOf(
  name: { readonly name?: string },
  features: readonly FeatureOf<"2.3">[],
): FeatureOf<"2.3"> {
  return { kind: "Folder", ...name, AbstractFeatureGroup: features };
}

export function document23({ schema, drafts }: Drafts<KmlStyle<"2.3">, Track>): Kml23Document {
  return {
    version: "2.3",
    kml: {
      kind: "kml",
      version: "2.3",
      AbstractFeatureGroup: {
        kind: "Document",
        ...(schema === undefined ? {} : { Schema: [schema] }),
        AbstractFeatureGroup: inFolders(
          drafts.map((draft) => ({ folders: draft.folders, feature: featureOf(draft) })),
          folderOf,
        ),
      },
    },
  };
}
