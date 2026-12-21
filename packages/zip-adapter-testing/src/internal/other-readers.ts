/**
 * Each zip library reading an archive on its own, without the adapters under
 * test: what an archive holds as another program would see it.
 */
import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader } from "@zip.js/zip.js";
import { unzipSync } from "fflate";
import JSZip from "jszip";
import { unzipRaw } from "unzipit";

/** `[path, content]` of every entry of an archive, folders too. */
export type Listing = [string, number[]][];

/** Reads every entry of an archive, in the order the library gives them. */
export type ArchiveReader = (archive: Uint8Array) => Promise<Listing>;

const fflate: ArchiveReader = (archive) => {
  const paths: string[] = [];
  const found = unzipSync(archive, {
    filter: (entry) => {
      paths.push(entry.name);
      return true;
    },
  });
  return Promise.resolve(paths.map((path) => [path, [...(found[path] ?? [])]]));
};

const jszip: ArchiveReader = async (archive) => {
  const files = Object.values((await JSZip.loadAsync(archive)).files);
  const contents = await Promise.all(files.map((file) => file.async("uint8array")));
  return files.map((file, index) => [file.name, [...(contents[index] ?? [])]]);
};

const unzipit: ArchiveReader = async (archive) => {
  const { entries } = await unzipRaw(archive);
  const contents = await Promise.all(entries.map((entry) => entry.arrayBuffer()));
  return entries.map((entry, index) => [
    entry.name,
    [...new Uint8Array(contents[index] ?? new ArrayBuffer(0))],
  ]);
};

const zipJs: ArchiveReader = async (archive) => {
  const entries = await new ZipReader(new Uint8ArrayReader(archive)).getEntries();
  const contents = await Promise.all(
    entries.map((entry) =>
      entry.directory ? new Uint8Array(0) : entry.getData(new Uint8ArrayWriter()),
    ),
  );
  return entries.map((entry, index) => [entry.filename, [...(contents[index] ?? [])]]);
};

/** The readers, by the name of their library. */
export const OTHER_READERS: readonly (readonly [string, ArchiveReader])[] = [
  ["fflate", fflate],
  ["JSZip", jszip],
  ["unzipit", unzipit],
  ["zip.js", zipJs],
];
