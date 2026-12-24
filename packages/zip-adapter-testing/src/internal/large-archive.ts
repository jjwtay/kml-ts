/** Archives of one large file that zip makes very small, and what they say about its size. */
import { zipSync } from "fflate";

const LOCAL_HEADER = 0x04_03_4b_50;
const DIRECTORY_HEADER = 0x02_01_4b_50;
/** Where the uncompressed size is in each kind of header. */
const SIZE_IN: ReadonlyMap<number, number> = new Map([
  [LOCAL_HEADER, 22],
  [DIRECTORY_HEADER, 24],
]);

/** The size of the file `doc.kml` in {@link largeArchive}. */
export const LARGE_SIZE = 20_000_000;

/** An archive with one file of {@link LARGE_SIZE} zero bytes, about 1,000 times smaller. */
export function largeArchive(): Uint8Array {
  return zipSync({ "doc.kml": new Uint8Array(LARGE_SIZE) });
}

/** The same archive, saying that its file has `size` bytes. */
export function archiveStating(size: number): Uint8Array {
  const archive = largeArchive();
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  for (let index = 0; index + 4 <= archive.length; index += 1) {
    const offset = SIZE_IN.get(view.getUint32(index, true));
    if (offset !== undefined) {
      view.setUint32(index + offset, size, true);
    }
  }
  return archive;
}
