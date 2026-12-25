/** Uncompresses a file of an archive in chunks. */
import { Writer, type EntryGetDataOptions, type FileEntry } from "@zip.js/zip.js";

// The build has neither the DOM nor the Node types. This is in every browser and in Node.
declare const AbortController: new () => {
  readonly signal: NonNullable<EntryGetDataOptions["signal"]>;
  abort(): void;
};

/** Holds one chunk at a time: zip.js waits with the next until this one was taken. */
class ChunkWriter extends Writer<undefined> {
  #chunk: Uint8Array | undefined;
  #taken = (): void => undefined;
  #arrived = (): void => undefined;
  #end: { readonly error?: unknown } | undefined;

  override writeUint8Array(array: Uint8Array): Promise<void> {
    return new Promise((resolve) => {
      this.#chunk = array;
      this.#taken = resolve;
      this.#arrived();
    });
  }

  override getData(): undefined {
    return undefined;
  }

  /** No more chunks come, because of an error or not. */
  end(end: { readonly error?: unknown }): void {
    this.#end = end;
    this.#arrived();
  }

  /** The next chunk, or `undefined` after the last. */
  async take(): Promise<Uint8Array | undefined> {
    if (this.#chunk === undefined && this.#end === undefined) {
      await new Promise<void>((resolve) => {
        this.#arrived = resolve;
      });
    }
    const chunk = this.#chunk;
    this.#chunk = undefined;
    if (chunk === undefined && this.#end !== undefined && "error" in this.#end) {
      throw this.#end.error;
    }
    this.#taken();
    return chunk;
  }

  /** Lets zip.js go on, so that it sees that it was stopped. */
  release(): void {
    this.#taken();
  }
}

/** Gives the content of a file in chunks, and no more than `maxBytes` bytes. */
export async function* chunksOf(
  entry: FileEntry,
  maxBytes: number,
): AsyncGenerator<Uint8Array, void, undefined> {
  const writer = new ChunkWriter();
  const stop = new AbortController();
  const reading = entry.getData(writer, { signal: stop.signal }).then(
    () => writer.end({}),
    (error: unknown) => writer.end({ error }),
  );
  let length = 0;
  try {
    for (let chunk = await writer.take(); chunk !== undefined; chunk = await writer.take()) {
      length += chunk.length;
      if (length > maxBytes) {
        throw new RangeError(`${entry.filename} has more than ${maxBytes} bytes`);
      }
      yield chunk;
    }
  } finally {
    stop.abort();
    writer.release();
    await reading;
  }
}
