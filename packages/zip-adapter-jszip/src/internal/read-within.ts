import type { JSZipObject } from "jszip";

/** The stream of JSZip that `internalStream` gives. It is documented, but not in the types of JSZip. */
interface ChunkStream {
  on(event: "data", callback: (chunk: Uint8Array) => void): this;
  on(event: "error", callback: (error: Error) => void): this;
  on(event: "end", callback: () => void): this;
  pause(): this;
  resume(): this;
}

interface Streamable {
  internalStream(type: "uint8array"): ChunkStream;
}

function isStreamable(file: object): file is Streamable {
  return "internalStream" in file && typeof file.internalStream === "function";
}

function join(chunks: readonly Uint8Array[], length: number): Uint8Array {
  const content = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    content.set(chunk, offset);
    offset += chunk.length;
  }
  return content;
}

/**
 * The content of a file in chunks. It is unpacked no further than it is asked
 * for, and than the limit, whatever size the archive states.
 */
export async function* chunksOf(
  file: JSZipObject,
  maxBytes: number,
): AsyncGenerator<Uint8Array, void, undefined> {
  if (!isStreamable(file)) {
    yield await file.async("uint8array");
    return;
  }
  const stream = file.internalStream("uint8array");
  let chunks: Uint8Array[] = [];
  let state: { readonly done: boolean; readonly error?: Error } = { done: false };
  let wake: (() => void) | undefined;
  stream
    .on("data", (chunk) => {
      chunks.push(chunk);
      stream.pause();
      wake?.();
    })
    .on("error", (error) => {
      state = { done: true, error };
      wake?.();
    })
    .on("end", () => {
      state = { done: true };
      wake?.();
    });

  let length = 0;
  try {
    while (!state.done || chunks.length > 0) {
      if (chunks.length === 0) {
        await new Promise<void>((resolve) => {
          wake = resolve;
          stream.resume();
        });
      }
      const ready = chunks;
      chunks = [];
      for (const chunk of ready) {
        length += chunk.length;
        if (length > maxBytes) {
          throw new RangeError(`${file.name} has more than ${maxBytes} bytes`);
        }
        yield chunk;
      }
    }
    if (state.error !== undefined) {
      throw state.error;
    }
  } finally {
    stream.pause();
  }
}

/** The content of a file with at most `maxBytes` bytes. */
export async function readWithin(file: JSZipObject, maxBytes: number): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of chunksOf(file, maxBytes)) {
    chunks.push(chunk);
    length += chunk.length;
  }
  return join(chunks, length);
}
