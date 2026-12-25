/** Limits on how much is unpacked from a KMZ, so that a small archive cannot fill the memory. */
import type { ZipEntry } from "../../kmz-types.js";
import { KmzError } from "./error.js";

const DEFAULTS = { maxKmlBytes: 50_000_000, maxFilesBytes: 200_000_000 } as const;

/** One of the options that limit how much is unpacked, with its value. */
export interface Limit {
  readonly option: keyof typeof DEFAULTS;
  readonly value: number;
}

/** The limit that `options` or the defaults set. Throws a `RangeError` for a value that is none. */
export function limitOf(
  option: Limit["option"],
  options: { readonly [option in Limit["option"]]?: number } | undefined,
): Limit {
  const value = options?.[option] ?? DEFAULTS[option];
  if (!(value >= 0)) {
    throw new RangeError(`${option} has to be 0 or more, or Infinity for no limit: ${value}`);
  }
  return { option, value };
}

function limitError(path: string, { option, value }: Limit, options?: ErrorOptions): KmzError {
  return new KmzError(
    `reading ${path} would unpack more than ${option} (${value}) bytes from the KMZ: ` +
      `set ${option} higher if you trust the file`,
    options,
  );
}

/** What to throw for an `error` of a zip adapter that was given `limit`. */
function errorFor(error: unknown, path: string, limit: Limit): unknown {
  return error instanceof RangeError && limit.value !== Infinity
    ? limitError(path, limit, { cause: error })
    : error;
}

/**
 * Reads a file of an archive when it fits in `limit`, of which `used` bytes
 * are gone. A zip adapter stops early with a `RangeError`. One that does not
 * know the limit gives the whole file, so its size is checked here too.
 */
export async function readWithin(entry: ZipEntry, limit: Limit, used = 0): Promise<Uint8Array> {
  const maxBytes = limit.value - used;
  let bytes: Uint8Array;
  try {
    bytes = await entry.bytes({ maxBytes });
  } catch (error) {
    throw errorFor(error, entry.path, limit);
  }
  if (bytes.length > maxBytes) {
    throw limitError(entry.path, limit);
  }
  return bytes;
}

/**
 * Reads a file of an archive in chunks, as far as it fits in `limit`: with the
 * `stream` of the zip adapter, or as one chunk when it has none.
 */
export async function* streamWithin(
  entry: ZipEntry,
  limit: Limit,
): AsyncGenerator<Uint8Array, void, undefined> {
  if (entry.stream === undefined) {
    yield await readWithin(entry, limit);
    return;
  }
  let length = 0;
  try {
    for await (const chunk of entry.stream({ maxBytes: limit.value })) {
      length += chunk.length;
      if (length > limit.value) {
        break;
      }
      yield chunk;
    }
  } catch (error) {
    throw errorFor(error, entry.path, limit);
  }
  if (length > limit.value) {
    throw limitError(entry.path, limit);
  }
}
