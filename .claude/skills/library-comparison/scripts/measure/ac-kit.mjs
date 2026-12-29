/** `@ac-kit/kml-format`, or `undefined` where it is not installed. */
import "temporal-polyfill/global";
import { isInstalled } from "./installed.mjs";

export const acKit = isInstalled("@ac-kit/kml-format")
  ? await import("@ac-kit/kml-format")
  : undefined;
