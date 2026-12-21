/** An archive built to have what a zip adapter must cope with. */
import { strToU8, zipSync, type Zippable } from "fflate";

const STORED = { level: 0 } as const;
const COMPRESSED = { level: 9 } as const;

/** The files of the sample archive, as `[path, content]` in archive order. */
export const SAMPLE_FILES: readonly (readonly [string, Uint8Array])[] = [
  ["readme.txt", strToU8("A sample KMZ\n")],
  [
    "doc.kml",
    strToU8(
      `<kml xmlns="http://www.opengis.net/kml/2.2"><Document>${"<Folder/>".repeat(50)}</Document></kml>`,
    ),
  ],
  ["files/icon.png", new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 255])],
  ["files/données.txt", strToU8("été ".repeat(40))],
  ["empty.txt", new Uint8Array(0)],
  ["other.kml", strToU8('<kml xmlns="http://www.opengis.net/kml/2.2"/>')],
];

/** The paths stored without compression; the others are deflated. */
const STORED_PATHS: ReadonlySet<string> = new Set(["readme.txt", "files/icon.png", "empty.txt"]);

/** The sample archive: {@link SAMPLE_FILES}, and an entry for the folder `files/` before its files. */
export function sampleArchive(): Uint8Array {
  const entries: Zippable = {};
  for (const [path, content] of SAMPLE_FILES) {
    if (path === "files/icon.png") {
      entries["files/"] = [new Uint8Array(0), STORED];
    }
    entries[path] = [content, STORED_PATHS.has(path) ? STORED : COMPRESSED];
  }
  return zipSync(entries);
}
