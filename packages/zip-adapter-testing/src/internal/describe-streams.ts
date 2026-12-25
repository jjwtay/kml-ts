import { featuresOf, parseKmlStream, type ZipAdapter, type ZipEntry } from "@kml-ts/parser";
import { fastXmlParserAdapter as xml } from "@xmlez/adapter-fast-xml-parser";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";

import { archiveStating, LARGE_SIZE, largeArchive } from "./large-archive.js";
import { SAMPLE_FILES, sampleArchive } from "./sample.js";
import { withDataDescriptors } from "./data-descriptors.js";

/** The chunks of a file. Fails when the adapter cannot give them. */
function chunksOf(entry: ZipEntry | undefined, maxBytes?: number): AsyncIterable<Uint8Array> {
  const chunks = entry?.stream?.(maxBytes === undefined ? undefined : { maxBytes });
  if (chunks === undefined) {
    throw new Error("the entry has no stream");
  }
  return chunks;
}

/** All bytes of a file, read in chunks. */
async function streamed(entry: ZipEntry | undefined, maxBytes?: number): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of chunksOf(entry, maxBytes)) {
    chunks.push(chunk.slice());
  }
  return new Uint8Array(Buffer.concat(chunks));
}

/** Bytes that zip cannot make much smaller, so that they come in many chunks. */
function mixedBytes(length: number): Uint8Array {
  let state = 1;
  return Uint8Array.from({ length }, () => {
    state = (state * 48_271) % 2_147_483_647;
    return state & 0x3f;
  });
}

/**
 * Declares the tests of `stream` of a file, for the zip adapters that have it,
 * as a Vitest suite. Call it beside {@link describeZipAdapter}.
 *
 * @param name - What the suite is called, usually the name of the adapter.
 * @param adapter - The adapter to test.
 */
export function describeZipStreams(name: string, adapter: ZipAdapter): void {
  describe(`${name} reading a file in chunks`, () => {
    it("gives the bytes of each file: stored, compressed and empty", async () => {
      const entries = await adapter.read(sampleArchive());
      for (const [index, [path, content]] of SAMPLE_FILES.entries()) {
        expect([...(await streamed(entries[index]))], path).toEqual([...content]);
        expect([...(await streamed(entries[index], content.length))], path).toEqual([...content]);
      }
    });

    it("gives a large file in many chunks, more than once and at the same time", async () => {
      const content = mixedBytes(2_000_000);
      const [, entry] = await adapter.read(zipSync({ "a.txt": strToU8("a"), "b.bin": content }));
      let chunks = 0;
      for await (const chunk of chunksOf(entry)) {
        chunks += 1;
        expect(chunk.length).toBeLessThan(content.length / 2);
      }
      expect(chunks).toBeGreaterThan(4);
      for (const read of await Promise.all([streamed(entry), streamed(entry)])) {
        expect(Buffer.compare(read, content)).toBe(0);
      }
    });

    it("can be stopped, and the file read again", async () => {
      const content = mixedBytes(2_000_000);
      const [entry] = await adapter.read(zipSync({ "b.bin": content }));
      for await (const chunk of chunksOf(entry)) {
        expect(chunk.length).toBeGreaterThan(0);
        break;
      }
      expect((await streamed(entry)).length).toBe(content.length);
    });

    it("rejects a larger file with a RangeError, and never gives more", async () => {
      for (const archive of [largeArchive(), archiveStating(1000)]) {
        const [entry] = await adapter.read(archive);
        let given = 0;
        try {
          for await (const chunk of chunksOf(entry, 5000)) {
            given += chunk.length;
          }
        } catch (error) {
          expect(error).toBeInstanceOf(Error);
        }
        expect(given).toBeLessThanOrEqual(5000);
      }
      const [large] = await adapter.read(largeArchive());
      await expect(streamed(large, LARGE_SIZE - 1)).rejects.toThrow(RangeError);
    });

    it("rejects a file that is damaged", async () => {
      const archive = zipSync({ "b.bin": mixedBytes(200_000) });
      archive.fill(0xff, 50_000, 51_000);
      const [entry] = await adapter.read(archive);
      await expect(streamed(entry)).rejects.toThrow();
    });

    it("reads an archive that has the sizes after the files", async () => {
      const files = { "a.bin": mixedBytes(100_000), "doc.kml": strToU8("<kml/>".repeat(9000)) };
      const entries = await adapter.read(withDataDescriptors(zipSync(files)));
      expect(entries).toHaveLength(2);
      for (const entry of entries) {
        const whole = await entry.bytes();
        expect(Buffer.compare(await streamed(entry), whole), entry.path).toBe(0);
      }
    });

    it("reads the main KML file for parseKmlStream", async () => {
      let count = 0;
      for await (const piece of parseKmlStream(sampleArchive(), xml, {
        zip: adapter,
        pieceLength: 1,
      })) {
        count += [...featuresOf(piece)].filter(({ feature }) => feature.kind === "Folder").length;
      }
      expect(count).toBe(50);
    });
  });
}
