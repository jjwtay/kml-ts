/** Uncompresses a file of an archive in chunks. */
import { Unzip, UnzipInflate, type UnzipFile } from "fflate";

/** How many bytes of the archive are read at a time. Uncompressed they can be 1,000 times more. */
const STEP = 16_384;

/** How far the reading of a file is. It is unknown when the archive has the sizes after the files. */
type State = "before" | "inside" | "done" | "unknown";

/** Goes through an archive from its start, and uncompresses one file of it. */
class FileReader {
  state: State = "before";
  /** The size that the archive states. */
  size = 0;
  #chunks: Uint8Array[] = [];
  readonly #unzip: Unzip;

  constructor(path: string) {
    this.#unzip = new Unzip((file) => this.#onFile(file, path));
    this.#unzip.register(UnzipInflate);
  }

  /** Reads the next part of the archive, and gives what it has of the file. */
  read(part: Uint8Array, isLast: boolean): readonly Uint8Array[] {
    this.#chunks = [];
    this.#unzip.push(part, isLast);
    return this.#chunks;
  }

  #onFile(file: UnzipFile, path: string): void {
    if (this.state !== "before") {
      return;
    }
    if (file.size === undefined || file.originalSize === undefined) {
      this.state = "unknown";
    } else if (file.name === path) {
      this.state = "inside";
      this.size = file.originalSize;
      file.ondata = (error, chunk, isLast) => {
        if (error !== null) {
          throw error;
        }
        this.#chunks.push(chunk);
        this.state = isLast ? "done" : this.state;
      };
      file.start();
    }
  }
}

/**
 * Gives the content of the file at `path` in chunks.
 *
 * `Unzip` of fflate does not use the table of contents of an archive. When the
 * size of a file is written after it, it has to guess where the file ends, so
 * such an archive is not read this way.
 *
 * @returns Whether the file was read. When it was not, nothing was given.
 */
export function* chunksOf(
  data: Uint8Array,
  path: string,
  maxBytes: number,
): Generator<Uint8Array, boolean, undefined> {
  const reader = new FileReader(path);
  let length = 0;
  for (let start = 0; start < data.length; start += STEP) {
    const end = start + STEP;
    for (const chunk of reader.read(data.subarray(start, end), end >= data.length)) {
      length += chunk.length;
      if (length > maxBytes) {
        throw new RangeError(`${path} has more than ${maxBytes} bytes`);
      }
      if (length > reader.size) {
        throw new Error(`${path} is damaged: it has more bytes than the archive states`);
      }
      yield chunk;
    }
    if (reader.state === "unknown") {
      return false;
    }
    if (reader.state === "done") {
      break;
    }
  }
  if (reader.state === "inside" || length < reader.size) {
    throw new Error(`${path} is damaged: it has fewer bytes than the archive states`);
  }
  return reader.state === "done";
}
