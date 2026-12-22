/** What happens with a geometry whose coordinates cannot be read. */
import { CoordinatesError } from "@kml-ts/parser";

import type { KmlFeature, ToGeoJsonOptions } from "../types.js";

/** Is called for each geometry that is left out. It can throw to stop. */
export type OnCoordinatesError = (error: CoordinatesError) => void;

/** Gives what `convert` does, or `otherwise` when it throws a `CoordinatesError`. */
export function unlessBad<T>(convert: () => T, otherwise: T, onError: OnCoordinatesError): T {
  try {
    return convert();
  } catch (error) {
    if (!(error instanceof CoordinatesError)) {
      throw error;
    }
    onError(error);
    return otherwise;
  }
}

/** What to do with the errors of a feature, by the options `errors` and `onReport`. */
export function errorHandler({
  errors,
  onReport,
}: ToGeoJsonOptions): (feature: KmlFeature) => OnCoordinatesError {
  if (errors !== "report") {
    return () => (error) => {
      throw error;
    };
  }
  if (onReport === undefined) {
    throw new TypeError('errors: "report" needs the option onReport');
  }
  return (feature) => (error) => onReport({ feature, error });
}
