/** Bytes as a `data:` URL, and back. */

// The build has neither the DOM nor the Node types. These are in every
// browser and in Node; declared here is the part of them that is used.
declare const btoa: (binary: string) => string;
declare const atob: (base64: string) => string;
declare const TextEncoder: new () => { encode(text: string): Uint8Array };

/** How many bytes become characters in one call, which takes them as arguments. */
const CHUNK = 0x8000;

const DATA_URL = /^data:([^,]*),(.*)$/s;
const BASE64_FLAG = /;base64$/i;

/** A string with one character for each of `bytes`, as `btoa` takes it. */
function binaryOf(bytes: Uint8Array): string {
  let binary = "";
  for (let start = 0; start < bytes.length; start += CHUNK) {
    binary += String.fromCodePoint(...bytes.subarray(start, start + CHUNK));
  }
  return binary;
}

/** The bytes of a string with one character for each, as `atob` gives it. */
function bytesOf(binary: string): Uint8Array {
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.codePointAt(index) ?? 0;
  }
  return bytes;
}

/** `bytes` as a `data:` URL of `mediaType`, in base64. */
export function toDataUrl(bytes: Uint8Array, mediaType: string): string {
  return `data:${mediaType};base64,${btoa(binaryOf(bytes))}`;
}

/**
 * The bytes a `data:` URL holds, in base64 or percent-encoded. `undefined`
 * when `url` is not a `data:` URL or its data cannot be decoded.
 */
export function fromDataUrl(url: string): Uint8Array | undefined {
  const match = DATA_URL.exec(url);
  const [head, data] = [match?.[1], match?.[2]];
  if (head === undefined || data === undefined) {
    return undefined;
  }
  try {
    return BASE64_FLAG.test(head)
      ? bytesOf(atob(data))
      : new TextEncoder().encode(decodeURIComponent(data));
  } catch {
    return undefined;
  }
}
