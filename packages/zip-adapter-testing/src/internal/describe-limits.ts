import type { ZipAdapter } from "@kml-ts/parser";
import { describe, expect, it } from "vitest";

import { archiveStating, LARGE_SIZE, largeArchive } from "./large-archive.js";
import { SAMPLE_FILES, sampleArchive } from "./sample.js";

/** Declares the tests of `bytes({ maxBytes })`, which every zip adapter must pass. */
export function describeLimits(name: string, adapter: ZipAdapter): void {
  describe(`${name} reading a file with a limit`, () => {
    it("reads a file of at most the limit: stored, compressed and empty", async () => {
      const entries = await adapter.read(sampleArchive());
      for (const [index, [path, content]] of SAMPLE_FILES.entries()) {
        for (const maxBytes of [content.length, content.length + 1, Infinity]) {
          const bytes = await entries[index]?.bytes({ maxBytes });
          expect([...(bytes ?? [])], path).toEqual([...content]);
        }
      }
    });

    it("rejects a larger file with a RangeError, and can still read it", async () => {
      const entries = await adapter.read(sampleArchive());
      for (const [index, [path, content]] of SAMPLE_FILES.entries()) {
        if (content.length > 0) {
          const entry = entries[index];
          await expect(entry?.bytes({ maxBytes: content.length - 1 }), path).rejects.toThrow(
            RangeError,
          );
          expect((await entry?.bytes())?.length, path).toBe(content.length);
        }
      }
    });

    it("rejects a file that zip made very small", async () => {
      const [entry] = await adapter.read(largeArchive());
      await expect(entry?.bytes({ maxBytes: LARGE_SIZE - 1 })).rejects.toThrow(RangeError);
      expect((await entry?.bytes({ maxBytes: LARGE_SIZE }))?.length).toBe(LARGE_SIZE);
    });

    it("never gives more than the limit when the archive states a smaller size", async () => {
      const [entry] = await adapter.read(archiveStating(1000));
      const length = await entry?.bytes({ maxBytes: 5000 }).then(
        (bytes) => bytes.length,
        () => 0,
      );
      expect(length).toBeLessThanOrEqual(5000);
    });
  });
}
