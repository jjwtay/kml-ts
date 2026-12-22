/** Features as KML 2.2 with `gx`. */
import type { Kml22GxDocument } from "@kml-ts/parser";

import type { FeatureOf, KmlStyle } from "../../types.js";
import type { Draft, Drafts } from "./draft.js";
import { inFolders } from "./folders.js";
import type { Samples, TrackMaker } from "./geometry.js";
import type { Extent } from "./overlay.js";

type Track =
  | ({ readonly kind: "gx:Track" } & Samples)
  | { readonly kind: "gx:MultiTrack"; readonly Track: readonly Samples[] };

export const tracks22: TrackMaker<Track> = {
  track: (samples) => ({ kind: "gx:Track", ...samples }),
  multiTrack: (tracks) => ({ kind: "gx:MultiTrack", Track: tracks }),
};

function placeOf(extent: Extent) {
  if (extent.kind === "LatLonBox") {
    const { north, south, east, west } = extent;
    return { LatLonBox: { north, south, east, west } };
  }
  return { LatLonQuad: [{ coordinates: extent.coordinates }] };
}

function featureOf({
  common,
  shape,
  overlay,
  link,
  data,
}: Draft<KmlStyle<"2.2">, Track>): FeatureOf<"2.2"> {
  const feature = { ...common, ...(data === undefined ? {} : { ExtendedData: data }) };
  if (link !== undefined) {
    const { href } = link;
    return {
      kind: "NetworkLink",
      ...feature,
      ...(href === undefined ? {} : { Link: { href } }),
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
    ...placeOf(extent),
  };
}

function folderOf(
  name: { readonly name?: string },
  features: readonly FeatureOf<"2.2">[],
): FeatureOf<"2.2"> {
  return { kind: "Folder", ...name, AbstractFeatureGroup: features };
}

export function document22({ schema, drafts }: Drafts<KmlStyle<"2.2">, Track>): Kml22GxDocument {
  return {
    version: "2.2",
    kml: {
      kind: "kml",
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
