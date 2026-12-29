/** Files that are made to take a lot of memory. */
import { readKmz } from "@ac-kit/kmz-format";
import { toGeoJson } from "@kml-ts/geojson";
import { parseKml } from "@kml-ts/parser";
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";
import { zipSync } from "fflate";

import { acKit } from "./ac-kit.mjs";
import { adapters } from "./adapters.mjs";

const file = (content) => `<kml xmlns="http://www.opengis.net/kml/2.2">${content}</kml>`;
const nested = (depth) => file("<Folder>".repeat(depth) + "</Folder>".repeat(depth));

/** Seven entities, each ten times the one before: 20 MB of text when they are expanded. */
const names = [..."abcdefg"];
const entities = names.map((name, index) => {
  const value = index === 0 ? "a".repeat(20) : `&${names[index - 1]};`.repeat(10);
  return `<!ENTITY ${name} "${value}">`;
});
const entityBomb = `<!DOCTYPE kml [${entities.join("")}]>${file("<Placemark><name>&g;</name></Placemark>")}`;

const megabytes = 150;
const kmz = zipSync({
  "doc.kml": new TextEncoder().encode(
    file(`<Placemark><name>${" ".repeat(megabytes * 1e6)}</name></Placemark>`),
  ),
});
const data = file(
  '<Placemark><ExtendedData><Data name="__proto__"><value>x</value></Data></ExtendedData></Placemark>',
);

/** Those of ac-kit's README: it has no default for them. */
const kmzLimits = {
  maxEntries: 1000,
  maxEntrySize: 64 * 1024 * 1024,
  maxCompressionRatio: 200,
  maxDirectorySize: 1024 * 1024,
};

/** What our packages do, with each adapter. */
const ours = (read) =>
  Object.fromEntries(
    Object.entries(adapters).map(([name, adapter]) => [name, () => read(adapter)]),
  );

const cases = {
  "5,000 folders in each other": {
    ...ours((adapter) => parseKml(nested(5000), adapter)),
    "ac-kit": () => acKit.parseKml(nested(5000)),
  },
  "entities that grow to 20 MB": {
    ...ours((adapter) => parseKml(entityBomb, adapter)),
    "ac-kit": () => acKit.parseKml(entityBomb),
  },
  [`a KMZ of ${Math.round(kmz.length / 1000)} kB with ${megabytes} MB in it`]: {
    ...ours((adapter) => parseKml(kmz, adapter, { zip: fflateAdapter })),
    "ac-kit": () => readKmz(kmz, kmzLimits),
  },
  "data named __proto__": {
    ...ours((adapter) => toGeoJson(parseKml(data, adapter))),
  },
};

for (const [name, libraries] of Object.entries(cases)) {
  console.log(`## ${name}`);
  for (const [library, read] of Object.entries(libraries)) {
    const [start, before] = [performance.now(), process.memoryUsage().rss];
    let result = "read";
    try {
      await read();
    } catch (error) {
      result = `refused: ${error.constructor.name}: ${String(error.message).slice(0, 120)}`;
    }
    const time = Math.round(performance.now() - start);
    const memory = Math.round((process.memoryUsage().rss - before) / 1e6);
    console.log(`  ${library.padEnd(23)} ${time} ms, ${memory} MB more, ${result}`);
  }
}
console.log(`Object.prototype is ${"x" in {} ? "CHANGED" : "not changed"}`);
