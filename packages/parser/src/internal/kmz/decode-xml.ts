/** Turns the bytes of an XML file into text, in the encoding the file says it has. */

// The build has neither the DOM nor the Node types. `TextDecoder` is in every
// browser and in Node; this is the part of it used here.
interface Decoder {
  decode(input?: Uint8Array, options?: { readonly stream: boolean }): string;
}
declare const TextDecoder: new (label: string) => Decoder;

/** How many bytes {@link decodeXmlInChunks} decodes at a time. */
const CHUNK_LENGTH = 65_536;

/** How much of a file is searched for the XML declaration. */
const HEAD_LENGTH = 200;

const DECLARED_ENCODING = /^(?:\u00EF\u00BB\u00BF)?<\?xml[^>]*?\sencoding\s*=\s*["']([\w.:-]+)["']/;

/** The encoding a byte order mark or the XML declaration gives, and UTF-8 without either. */
function encodingOf(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return "utf-16le";
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return "utf-16be";
  }
  // The declaration is ASCII in every encoding that has no byte order mark.
  const head = String.fromCodePoint(...bytes.subarray(0, HEAD_LENGTH));
  return DECLARED_ENCODING.exec(head)?.[1] ?? "utf-8";
}

/** A decoder for `encoding`, or for UTF-8 when the platform does not know it. */
function decoderFor(encoding: string): Decoder {
  try {
    return new TextDecoder(encoding);
  } catch {
    return new TextDecoder("utf-8");
  }
}

/**
 * The text of an XML file. It is read as UTF-16 when it starts with that
 * byte order mark, else in the encoding its XML declaration names, else as
 * UTF-8. A byte order mark is not part of the text.
 */
export function decodeXml(bytes: Uint8Array): string {
  return decoderFor(encodingOf(bytes)).decode(bytes);
}

/** `chunks` in pieces of at most {@link CHUNK_LENGTH} bytes, but with the head of the file in one. */
async function* withWholeHead(
  chunks: AsyncIterable<Uint8Array>,
): AsyncGenerator<Uint8Array, void, undefined> {
  let head: Uint8Array | undefined = new Uint8Array(0);
  for await (const chunk of chunks) {
    let rest = chunk;
    if (head !== undefined) {
      rest = new Uint8Array(head.length + chunk.length);
      rest.set(head);
      rest.set(chunk, head.length);
      if (rest.length < HEAD_LENGTH) {
        head = rest;
        continue;
      }
      head = undefined;
    }
    for (let start = 0; start < rest.length; start += CHUNK_LENGTH) {
      yield rest.subarray(start, start + CHUNK_LENGTH);
    }
  }
  if (head !== undefined) {
    yield head;
  }
}

/**
 * The text that {@link decodeXml} gives, in chunks, from chunks of bytes of any
 * length. The text as a whole can be too long for a string.
 */
export async function* decodeXmlInChunks(
  chunks: AsyncIterable<Uint8Array>,
): AsyncGenerator<string, void, undefined> {
  let decoder: Decoder | undefined;
  for await (const bytes of withWholeHead(chunks)) {
    decoder ??= decoderFor(encodingOf(bytes));
    yield decoder.decode(bytes, { stream: true });
  }
  yield decoder?.decode() ?? "";
}
