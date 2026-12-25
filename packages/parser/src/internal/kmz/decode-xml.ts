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

/**
 * The text that {@link decodeXml} gives, in chunks. The text as a whole can be
 * too long for a string.
 */
export function* decodeXmlInChunks(bytes: Uint8Array): Generator<string, void, undefined> {
  const decoder = decoderFor(encodingOf(bytes));
  for (let start = 0; start < bytes.length; start += CHUNK_LENGTH) {
    yield decoder.decode(bytes.subarray(start, start + CHUNK_LENGTH), { stream: true });
  }
  yield decoder.decode();
}
