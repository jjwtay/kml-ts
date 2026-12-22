/** Features as KML 2.2 with `gx`. */
import type { Kml22GxDocument } from "@kml-ts/parser";

import type { FeatureOf, KmlStyle } from "../../types.js";
import type { Draft, Drafts } from "./draft.js";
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
  data,
}: Draft<KmlStyle<"2.2">, Track>): FeatureOf<"2.2"> {
  const feature = { ...common, ...(data === undefined ? {} : { ExtendedData: data }) };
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

export function document22({ schema, drafts }: Drafts<KmlStyle<"2.2">, Track>): Kml22GxDocument {
  return {
    version: "2.2",
    kml: {
      kind: "kml",
      AbstractFeatureGroup: {
        kind: "Document",
        ...(schema === undefined ? {} : { Schema: [schema] }),
        AbstractFeatureGroup: drafts.map(featureOf),
      },
    },
  };
}
