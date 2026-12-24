/**
 * Thrown when a KMZ archive cannot be read as one: it has no `.kml` file, or
 * no zip adapter was given to open it. Data that is not a zip archive at all
 * fails with whatever the zip adapter throws.
 *
 * Also thrown when more would be unpacked than `maxKmlBytes` or
 * `maxFilesBytes` allow; see {@link ReadKmzOptions} and {@link KmzFilesOptions}.
 *
 * Also thrown when a KMZ archive cannot be written: the zip adapter cannot
 * write archives, the main KML file has a path that does not end in `.kml`,
 * or two files have one path.
 */
export class KmzError extends Error {
  override readonly name: string = "KmzError";
}
