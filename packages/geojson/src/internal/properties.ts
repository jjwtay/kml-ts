/** The properties of a GeoJSON feature, styles aside. */
import type { KmlFeature } from "../types.js";
import type { Part } from "./geometry.js";

/** `object` without the properties that are `undefined`. */
export function defined<T extends object>(object: T): { [K in keyof T]?: Exclude<T[K], undefined> };
export function defined(object: object): object {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));
}

function timeOf({ AbstractTimePrimitiveGroup: time }: KmlFeature): object {
  switch (time?.kind) {
    case "TimeStamp":
      return { timestamp: time.when };
    case "TimeSpan":
      return { timespan: defined({ begin: time.begin, end: time.end }) };
    default:
      return {};
  }
}

/** The times of the positions of `parts`, when any of them is a track. */
export function timesOf(parts: readonly Part[]): object {
  if (parts.every(({ times }) => times === undefined)) {
    return {};
  }
  const times = parts.map((part) => part.times ?? []);
  return { coordinateProperties: { times: times.length === 1 ? times[0] : times } };
}

/** The link of a `<NetworkLink>` of either version. */
export function linkOf(
  link: Extract<KmlFeature, { readonly kind: "NetworkLink" }>,
): string | undefined {
  if ("AbstractLinkGroup" in link) {
    return link.AbstractLinkGroup?.href;
  }
  return "Link" in link || "Url" in link ? (link.Link ?? link.Url)?.href : undefined;
}

/** What `feature` itself says of it. */
export function ownProperties(feature: KmlFeature): object {
  const { name, description, address, phoneNumber, visibility, open } = feature;
  return defined({
    name,
    description,
    address,
    phoneNumber,
    visibility,
    open,
    ...timeOf(feature),
    ...(feature.kind === "GroundOverlay"
      ? { "@geometry-type": "groundoverlay", href: feature.Icon?.href }
      : {}),
    ...(feature.kind === "NetworkLink"
      ? { "@geometry-type": "networklink", href: linkOf(feature) }
      : {}),
  });
}
