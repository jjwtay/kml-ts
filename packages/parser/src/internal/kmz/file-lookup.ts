import type { ZipEntry } from "../../kmz-types.js";
import { pathsOfLink, segmentsOf } from "./archive-path.js";

/** The files of an archive by path: as written, and with the case of letters ignored. */
interface Index {
  readonly exact: ReadonlyMap<string, ZipEntry>;
  readonly anyCase: ReadonlyMap<string, ZipEntry>;
}

/** Indexes `files` by their paths. Of two files with one path, the first is kept. */
function indexOf(files: readonly ZipEntry[]): Index {
  const exact = new Map<string, ZipEntry>();
  const anyCase = new Map<string, ZipEntry>();
  for (const file of files) {
    const path = segmentsOf(file.path, [])?.join("/");
    if (path !== undefined) {
      if (!exact.has(path)) {
        exact.set(path, file);
      }
      if (!anyCase.has(path.toLowerCase())) {
        anyCase.set(path.toLowerCase(), file);
      }
    }
  }
  return { exact, anyCase };
}

/** The first of `keys` that `files` has. */
function firstOf(
  files: ReadonlyMap<string, ZipEntry>,
  keys: readonly string[],
): ZipEntry | undefined {
  for (const key of keys) {
    const file = files.get(key);
    if (file !== undefined) {
      return file;
    }
  }
  return undefined;
}

/**
 * Makes the lookup of an archive: from a link as written in the KML file at
 * `mainPath` to the file it means among `files`. The index is built at the
 * first lookup; each lookup after that costs a few map reads.
 */
export function fileLookup(
  mainPath: string,
  files: readonly ZipEntry[],
): (href: string) => ZipEntry | undefined {
  const base = segmentsOf(mainPath, [])?.slice(0, -1) ?? [];
  let index: Index | undefined;
  return (href) => {
    const paths = pathsOfLink(href, base);
    if (paths.length === 0) {
      return undefined;
    }
    index ??= indexOf(files);
    return (
      firstOf(index.exact, paths) ??
      firstOf(
        index.anyCase,
        paths.map((path) => path.toLowerCase()),
      )
    );
  };
}
