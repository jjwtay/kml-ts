/**
 * Schemas whose terms do not allow a copy in this repository. They are
 * downloaded from their publisher when the types are generated, and kept in a
 * cache that is not committed. The SHA-256 of each is pinned, so that the
 * generated code cannot change because the publisher changed the file.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { vendoredSchemaPath } from "./vendored-schemas.ts";

/** The SHA-256 of each downloaded schema, by its URL as a target or an import spells it. */
export const DOWNLOADED_SCHEMAS: Readonly<Record<string, string>> = {
  // "Copyright 2010. Google, Inc. All rights reserved."
  "https://developers.google.com/kml/schema/kml22gx.xsd":
    "d929409bfc6846c8430317c1c31435e65027882dd87610fc99489b71a1ac013e",
  // "Copyright(c) 2000, OASIS. All Rights Reserved"
  "http://docs.oasis-open.org/election/external/xAL.xsd":
    "cc8353e803f2ccb594cea247b00935477d672f2c5b5affc95a04cb3721a50f0e",
};

const TIMEOUT_MS = 30_000;

function hashOf(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

async function readIfPresent(file: string): Promise<Buffer | undefined> {
  try {
    return await readFile(file);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

async function get(location: string, download: typeof fetch): Promise<Buffer> {
  try {
    const response = await download(location, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not download ${location}: ${reason}`, { cause: error });
  }
}

/**
 * The schema at the URL `location`, from `cacheDir` when it is there and
 * otherwise downloaded into it. Throws when the file does not have the hash
 * `sha256`.
 */
export async function downloadedSchema(
  location: string,
  sha256: string,
  cacheDir: string,
  download: typeof fetch = fetch,
): Promise<string> {
  const file = vendoredSchemaPath(location, cacheDir);
  const cached = await readIfPresent(file);
  if (cached !== undefined && hashOf(cached) === sha256) {
    return cached.toString("utf8");
  }
  const content = await get(location, download);
  const actual = hashOf(content);
  if (actual !== sha256) {
    throw new Error(`${location} has changed: expected SHA-256 ${sha256}, got ${actual}`);
  }
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
  return content.toString("utf8");
}
