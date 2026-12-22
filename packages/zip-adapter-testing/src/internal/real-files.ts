/** The real KMZ files that `describeRealKmzFiles` reads, and what is in them. */
import { downloadedFixture } from "./downloaded-fixtures.js";
import { fixture } from "./fixtures.js";

/** A KMZ file made by someone else, with what reading it has to give. */
export interface RealKmzFile {
  readonly name: string;
  readonly bytes: () => Promise<Uint8Array>;
  /** The path of the main KML file. */
  readonly main: string;
  /** How many other files there are. */
  readonly files: number;
  /** Links as the KML has them, with the path of the file each one means. */
  readonly links: Readonly<Record<string, string>>;
  /** Links of the KML that are to no file in the archive. */
  readonly deadLinks?: readonly string[];
  /** Names that features in the KML have. */
  readonly names: readonly string[];
}

const committed = (path: string) => (): Promise<Uint8Array> => Promise.resolve(fixture(path));

const downloaded = (url: string, sha256: string) => (): Promise<Uint8Array> =>
  downloadedFixture({ url, sha256 });

export const REAL_KMZ_FILES: readonly RealKmzFile[] = [
  {
    name: "Google's Jimmy Buffett Hawaii tour",
    bytes: downloaded(
      "https://dl.google.com/developers/maps/buffetthawaiitour.kmz",
      "b16d211fdaabdcf07469eb9a08f4235d41220a3d271848e5d13a5494d5aefdd5",
    ),
    main: "doc.kml",
    files: 5,
    links: {
      "files/Margaritaville.mp3": "files/Margaritaville.mp3",
      "files/icon_surfing.png": "files/icon_surfing.png",
      "files/jb_plane.png": "files/jb_plane.png",
      "files/splash_honolulu.png": "files/splash_honolulu.png",
      "files/splash_maui.png": "files/splash_maui.png",
    },
    names: ["Jimmy Buffett Hawaii Tour"],
  },
  {
    name: "Google's London Eye",
    bytes: downloaded(
      "https://dl.google.com/developers/maps/london_eye.kmz",
      "229166be5d4df0874bcf72bddb0661b3cfe8c375fc6ba7d28dce57288692626c",
    ),
    main: "doc.kml",
    files: 30,
    links: { "files/Wheel.dae": "files/Wheel.dae", "files/a0.gif": "files/a0.gif" },
    // The textures of a 3D model, relative to the model and not to the KML.
    deadLinks: [
      "../images/Blue_Tile.JPG",
      "../images/Olive.JPG",
      "../images/Wooden_Fence.jpg",
      "Blue_Tile.JPG",
      "Olive.JPG",
      "Wooden_Fence.jpg",
    ],
    names: ["London Eye", "Model Animation"],
  },
  {
    name: "Google's Macky Auditorium",
    bytes: downloaded(
      "https://developers.google.com/static/kml/documentation/MackyBldg.kmz",
      "7c937a58ee10fa13c21a14b3f71dd2d20fff8b1c29bacfa3f04b354af5aedc03",
    ),
    main: "doc.kml",
    files: 22,
    links: { "files/CU Macky.dae": "files/CU Macky.dae" },
    names: ["SketchUp Model of Macky Auditorium"],
  },
  {
    name: "Google's KML samples",
    bytes: committed("libkml/google-samples.kmz"),
    main: "doc.kml",
    files: 0,
    links: {},
    names: ["Google Campus", "The Pentagon"],
  },
  {
    name: "libkml's radar-animation.kmz",
    bytes: committed("libkml/radar-animation.kmz"),
    main: "doc.kml",
    files: 8,
    links: { "level00/0.kml": "level00/0.kml" },
    names: [],
  },
  {
    name: "OpenLayers' iceland.kmz",
    bytes: committed("openlayers/iceland.kmz"),
    main: "doc.kml",
    files: 16,
    links: {
      "6e6ed05c-d25d-493a-9afc-4ef498da9489.png": "6e6ed05c-d25d-493a-9afc-4ef498da9489.png",
    },
    names: ["Iceland", "Galtafell I Hrunamannahr"],
  },
  {
    name: "Cesium's backslash.kmz",
    bytes: committed("cesium/backslash.kmz"),
    main: "backslash.kml",
    files: 1,
    links: { "img\\image.png": "img/image.png" },
    names: [],
  },
  {
    name: "GISCore's rel-styles.kmz",
    bytes: committed("giscore/rel-styles.kmz"),
    main: "doc.kml",
    files: 3,
    links: { "1.kml": "1.kml", "2.kml": "2.kml" },
    names: ["Open Document", "Link1", "Link2"],
  },
  {
    name: "GISCore's spaceInLink1.kmz",
    bytes: committed("giscore/spaceInLink1.kmz"),
    main: "doc.kml",
    files: 1,
    links: { "my office.kml": "my office.kml", "my%20office.kml": "my office.kml" },
    names: ["Open NetworkLink"],
  },
];
