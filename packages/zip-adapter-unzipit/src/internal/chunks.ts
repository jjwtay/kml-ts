/** Uncompresses a file of an archive in chunks. */
import type { ZipEntry } from "unzipit";

/** Gives the content of a file in chunks, and no more than `maxBytes` bytes. */
export async function* chunksOf(
  entry: ZipEntry,
  maxBytes: number,
): AsyncGenerator<Uint8Array, void, undefined> {
  const tooLarge = new RangeError(`${entry.name} has more than ${maxBytes} bytes`);
  if (entry.size > maxBytes) {
    throw tooLarge;
  }
  // Not every browser can iterate over a stream.
  const reader = (await entry.stream()).getReader();
  let length = 0;
  let isDone = false;
  try {
    for (;;) {
      const result = await reader.read();
      if (result.done) {
        isDone = true;
        return;
      }
      length += result.value.length;
      if (length > maxBytes) {
        throw tooLarge;
      }
      yield result.value;
    }
  } finally {
    if (!isDone) {
      // What stopped the reading must not be replaced by an error of this.
      await reader.cancel().catch(() => undefined);
    }
  }
}
