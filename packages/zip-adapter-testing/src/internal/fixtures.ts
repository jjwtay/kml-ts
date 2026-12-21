/** The KMZ files under `fixtures/`. */
import { readFileSync } from "node:fs";

/** The bytes of a fixture, by its path under `fixtures/`. */
export function fixture(path: string): Uint8Array {
  return new Uint8Array(readFileSync(new URL(`../../fixtures/${path}`, import.meta.url)));
}
