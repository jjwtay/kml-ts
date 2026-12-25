/** Archives as programs write them that do not know the size of a file when they begin it. */

const LOCAL_HEADER = 0x04_03_4b_50;
const DIRECTORY_HEADER = 0x02_01_4b_50;
const DIRECTORY_END = 0x06_05_4b_50;
const DESCRIPTOR = 0x08_07_4b_50;
const HAS_DESCRIPTOR = 8;

const viewOf = (bytes: Uint8Array): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/**
 * `archive`, as `zipSync` of fflate makes it, with the checksum and sizes of each
 * file after its content and zeros in front of it.
 */
export function withDataDescriptors(archive: Uint8Array): Uint8Array {
  const source = viewOf(archive);
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (part: Uint8Array): void => {
    parts.push(part);
    length += part.length;
  };

  let at = 0;
  while (source.getUint32(at, true) === LOCAL_HEADER) {
    const size = source.getUint32(at + 18, true);
    const start = at + 30 + source.getUint16(at + 26, true) + source.getUint16(at + 28, true);
    const header = archive.slice(at, start);
    const descriptor = new Uint8Array(16);
    viewOf(descriptor).setUint32(0, DESCRIPTOR, true);
    descriptor.set(archive.subarray(at + 14, at + 26), 4);
    header.fill(0, 14, 26);
    viewOf(header).setUint16(6, source.getUint16(at + 6, true) | HAS_DESCRIPTOR, true);
    offsets.push(length);
    add(header);
    add(archive.subarray(start, start + size));
    add(descriptor);
    at = start + size;
  }

  const directory = archive.slice(at);
  const view = viewOf(directory);
  const directoryStart = length;
  let entry = 0;
  for (const offset of offsets) {
    if (view.getUint32(entry, true) !== DIRECTORY_HEADER) {
      throw new Error("expected an entry of the table of contents");
    }
    view.setUint16(entry + 8, view.getUint16(entry + 8, true) | HAS_DESCRIPTOR, true);
    view.setUint32(entry + 42, offset, true);
    entry +=
      46 +
      view.getUint16(entry + 28, true) +
      view.getUint16(entry + 30, true) +
      view.getUint16(entry + 32, true);
  }
  if (view.getUint32(entry, true) !== DIRECTORY_END) {
    throw new Error("expected the end of the table of contents");
  }
  view.setUint32(entry + 16, directoryStart, true);
  add(directory);
  return new Uint8Array(Buffer.concat(parts));
}
