/** A zip adapter over entries held in memory, for tests of what the parser does with an archive. */
import type { WritableZipAdapter, ZipEntry, ZipFile } from "../../src/index.js";

/** What the fake adapter's `write` resolves to, whatever it is given. */
export const WRITTEN = new Uint8Array([80, 75, 5, 6]);

/** A zip adapter that reports `entries` and records what it was asked for. */
export interface FakeZip extends WritableZipAdapter {
  /** The files of each `write` call. */
  readonly written: (readonly ZipFile[])[];
  /** The data of each `read` call. */
  readonly received: Uint8Array[];
  /** The path of each entry whose bytes were asked for. */
  readonly opened: string[];
}

/** The UTF-8 bytes of `text`. */
export function utf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** A zip adapter that finds `entries`, as `[path, content]` in archive order, in any data. */
export function fakeZip(
  entries: readonly (readonly [string, string | Uint8Array])[] = [],
): FakeZip {
  const received: Uint8Array[] = [];
  const opened: string[] = [];
  const written: (readonly ZipFile[])[] = [];
  const found: readonly ZipEntry[] = entries.map(([path, content]) => ({
    path,
    bytes: (): Promise<Uint8Array> => {
      opened.push(path);
      return Promise.resolve(typeof content === "string" ? utf8(content) : content);
    },
  }));
  return {
    received,
    opened,
    written,
    write: (files): Promise<Uint8Array> => {
      written.push(files);
      return Promise.resolve(WRITTEN);
    },
    read: (data): Promise<readonly ZipEntry[]> => {
      received.push(data);
      return Promise.resolve(found);
    },
  };
}
