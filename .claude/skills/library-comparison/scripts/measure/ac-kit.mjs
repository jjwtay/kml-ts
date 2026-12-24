/** `@ac-kit/format-kml`, or `undefined` where it is not installed. */
import "temporal-polyfill/global";
import { isInstalled } from "./installed.mjs";

export const acKit = isInstalled("@ac-kit/format-kml")
  ? await import("@ac-kit/format-kml")
  : undefined;
