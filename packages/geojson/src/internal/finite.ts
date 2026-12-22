/** Numbers that are not finite, which JSON does not have: it writes them as `null`. */
import { CoordinatesError } from "@kml-ts/parser";

/** `value`, or `undefined` when it is not finite: a style is better without it. */
export function finite(value: number | undefined): number | undefined {
  return Number.isFinite(value) ? value : undefined;
}

/** Throws a `CoordinatesError` when one of `values`, by the name of its element, is not finite. */
export function checkFinite(values: Readonly<Record<string, number | undefined>>): void {
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined && !Number.isFinite(value)) {
      throw new CoordinatesError(`expected a finite number for <${name}>, got ${value}`);
    }
  }
}
