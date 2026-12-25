/** The size of what a web page loads: bundled and minified by esbuild. */
import { gzipSync } from "node:zlib";

import { build } from "esbuild";

import { isInstalled } from "./installed.mjs";

const DOM = 'export { domParserAdapter } from "@xmlez/adapter-domparser";';
const FAST = 'export { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";';
const SAX = 'export { saxAdapter } from "@xmlez/adapter-sax";';

const ours = {
  "kml-ts: read one version, DOMParser": `export { parseKml } from "@kml-ts/parser/kml22-gx";${DOM}`,
  "kml-ts: read and write one version, DOMParser": `export { parseKml, buildKml } from "@kml-ts/parser/kml22-gx";${DOM}`,
  "kml-ts: read and write both versions, DOMParser": `export { parseKml, buildKml } from "@kml-ts/parser";${DOM}`,
  "kml-ts: read one version, fast-xml-parser": `export { parseKml } from "@kml-ts/parser/kml22-gx";${FAST}`,
  "kml-ts: read and write one version, fast-xml-parser": `export { parseKml, buildKml } from "@kml-ts/parser/kml22-gx";${FAST}`,
  "kml-ts: read and write both versions, fast-xml-parser": `export { parseKml, buildKml } from "@kml-ts/parser";${FAST}`,
  "kml-ts: read one version, sax": `export { parseKml } from "@kml-ts/parser/kml22-gx";${SAX}`,
  "kml-ts: read and write one version, sax": `export { parseKml, buildKml } from "@kml-ts/parser/kml22-gx";${SAX}`,
  "kml-ts: read and write both versions, sax": `export { parseKml, buildKml } from "@kml-ts/parser";${SAX}`,
  "kml-ts: read both versions to GeoJSON, DOMParser": `export { parseKml } from "@kml-ts/parser";export { toGeoJson } from "@kml-ts/geojson";${DOM}`,
};

/** They are not installed beside our published packages. */
const others = {
  "ac-kit: read": 'export { parseKml } from "@ac-kit/format-kml";',
  "ac-kit: read and write": 'export { parseKml, printKml } from "@ac-kit/format-kml";',
  "togeojson: to GeoJSON": 'export { kml } from "@tmcw/togeojson";',
  "togeojson and tokml: both ways":
    'export { kml } from "@tmcw/togeojson";export { toKML } from "@placemarkio/tokml";',
  "loaders.gl: to GeoJSON": 'export { KMLLoader } from "@loaders.gl/kml";',
  "OpenLayers: its KML format": 'export { default } from "ol/format/KML.js";',
};

const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
const sizes = await Promise.all(
  Object.entries({ ...ours, ...(isInstalled("@ac-kit/format-kml") ? others : {}) }).map(
    async ([bundle, contents]) => {
      try {
        const { outputFiles } = await build({
          stdin: { contents, resolveDir: process.cwd() },
          bundle: true,
          minify: true,
          format: "esm",
          write: false,
          logLevel: "silent",
        });
        const code = outputFiles[0].contents;
        return { bundle, minified: kB(code.length), gzip: kB(gzipSync(code, { level: 9 }).length) };
      } catch (error) {
        return { bundle, minified: `not bundled: ${error.errors?.[0]?.text ?? error.message}` };
      }
    },
  ),
);
console.table(sizes);
