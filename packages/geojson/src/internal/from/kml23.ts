/** Features as KML 2.3. */
import type { Kml23Document } from "@kml-ts/parser";

import type { FeatureOf, KmlStyle } from "../../types.js";
import type { Draft, Drafts } from "./draft.js";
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
  data,
}: Draft<KmlStyle<"2.3">, Track>): FeatureOf<"2.3"> {
  const feature = {
    ...common,
    ...(data === undefined
      ? {}
      : { AbstractExtendedDataGroup: { kind: "ExtendedData", ...data } as const }),
  };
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

export function document23({ schema, drafts }: Drafts<KmlStyle<"2.3">, Track>): Kml23Document {
  return {
    version: "2.3",
    kml: {
      kind: "kml",
      version: "2.3",
      AbstractFeatureGroup: {
        kind: "Document",
        ...(schema === undefined ? {} : { Schema: [schema] }),
        AbstractFeatureGroup: drafts.map(featureOf),
      },
    },
  };
}
