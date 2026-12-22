/**
 * KMZ files that Google publishes without terms that allow a copy in this
 * repository. They are downloaded when a test first needs them, and kept in a
 * cache that is not committed. The SHA-256 of each is pinned.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

const CACHE = new URL("../../../../node_modules/.cache/kml-ts-fixtures/", import.meta.url);
const TIMEOUT_MS = 60_000;

/** A KMZ file by its URL, with the SHA-256 it has to have. */
export interface DownloadedFixture {
  readonly url: string;
  readonly sha256: string;
}

function hasHash(content: Uint8Array, sha256: string): boolean {
  return createHash("sha256").update(content).digest("hex") === sha256;
}

async function download(url: string): Promise<Uint8Array> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return new Uint8Array(await response.arrayBuffer());
  } catch (error) {
    throw new Error(`Could not download the test fixture ${url}`, { cause: error });
  }
}

/** The bytes of a downloaded fixture, from the cache when it is there. */
export async function downloadedFixture({ url, sha256 }: DownloadedFixture): Promise<Uint8Array> {
  const file = new URL(`${sha256}.kmz`, CACHE);
  const cached = await readFile(file).catch(() => undefined);
  if (cached !== undefined && hasHash(cached, sha256)) {
    return new Uint8Array(cached);
  }
  const content = await download(url);
  if (!hasHash(content, sha256)) {
    throw new Error(`The test fixture ${url} has changed: it does not have SHA-256 ${sha256}`);
  }
  await mkdir(CACHE, { recursive: true });
  // Written under another name first, so that no reader sees half a file.
  const partial = new URL(`${sha256}.${process.pid}.partial`, CACHE);
  await writeFile(partial, content);
  await rename(partial, file);
  return content;
}
