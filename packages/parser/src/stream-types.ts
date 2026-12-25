/** The options of reading a KML document in pieces. */
import type { ReadKmzOptions, ZipAdapter } from "./kmz-types.js";
import type { ParseKmlTextOptions } from "./types.js";

/** Options of {@link parseKmlStream}. */
export interface ParseKmlStreamOptions extends ParseKmlTextOptions, ReadKmzOptions {
  /**
   * Opens the archive when a KMZ is read. Not used for KML.
   *
   * @defaultValue None: reading a KMZ without one is rejected with a {@link KmzError}.
   */
  readonly zip?: ZipAdapter;
  /**
   * How many characters of the file a piece has before the next one begins. A
   * feature is never cut, so a piece can be longer. Shorter pieces come sooner
   * and take less memory.
   *
   * @defaultValue `65_536`
   */
  readonly pieceLength?: number;
  /**
   * The most characters that a piece can have. A single feature can be as long
   * as the file, and would then fill the memory. A longer one is rejected
   * with an `XmlParseError`. Set it lower where strangers send files, and to
   * `Infinity` for no limit.
   *
   * @defaultValue `50_000_000`
   */
  readonly maxPieceLength?: number;
}

/** The options {@link parseKmlStream} needs for a KMZ archive: the zip adapter is not optional. */
export interface ParseKmzStreamOptions extends ParseKmlStreamOptions {
  /** Opens the archive. */
  readonly zip: ZipAdapter;
}
