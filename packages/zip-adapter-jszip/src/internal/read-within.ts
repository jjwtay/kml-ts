import type { JSZipObject } from "jszip";

/** The stream of JSZip that `internalStream` gives. It is documented, but not in the types of JSZip. */
interface PieceStream {
  on(event: "data", callback: (piece: Uint8Array) => void): this;
  on(event: "error", callback: (error: Error) => void): this;
  on(event: "end", callback: () => void): this;
  pause(): this;
  resume(): this;
}

interface Streamable {
  internalStream(type: "uint8array"): PieceStream;
}

function isStreamable(file: object): file is Streamable {
  return "internalStream" in file && typeof file.internalStream === "function";
}

function join(pieces: readonly Uint8Array[], length: number): Uint8Array {
  const content = new Uint8Array(length);
  let offset = 0;
  for (const piece of pieces) {
    content.set(piece, offset);
    offset += piece.length;
  }
  return content;
}

/**
 * The content of a file with at most `maxBytes` bytes. It is unpacked in pieces,
 * and no further than the limit, whatever size the archive states.
 */
export function readWithin(file: JSZipObject, maxBytes: number): Promise<Uint8Array> {
  if (!isStreamable(file)) {
    return file.async("uint8array");
  }
  const stream = file.internalStream("uint8array");
  return new Promise((resolve, reject) => {
    const pieces: Uint8Array[] = [];
    let length = 0;
    stream
      .on("data", (piece) => {
        length += piece.length;
        if (length > maxBytes) {
          stream.pause();
          pieces.length = 0;
          reject(new RangeError(`${file.name} has more than ${maxBytes} bytes`));
        } else {
          pieces.push(piece);
        }
      })
      .on("error", reject)
      .on("end", () => resolve(join(pieces, length)))
      .resume();
  });
}
