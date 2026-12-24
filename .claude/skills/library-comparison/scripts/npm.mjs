/** Prints what npm knows: `node npm.mjs`. Reads only. */
import { OURS, RIVALS, SEARCHES } from "./libraries.mjs";

async function json(url) {
  const response = await fetch(url);
  return response.ok ? response.json() : undefined;
}

async function details(name) {
  const [info, downloads] = await Promise.all([
    json(`https://registry.npmjs.org/${name}`),
    json(`https://api.npmjs.org/downloads/point/last-month/${name}`),
  ]);
  const version = info?.["dist-tags"]?.latest;
  return {
    name,
    version,
    published: info?.time?.[version]?.slice(0, 10),
    first: info?.time?.created?.slice(0, 10),
    downloads: downloads?.downloads,
    license: info?.versions?.[version]?.license,
  };
}

const known = [...OURS, ...RIVALS];
console.log("Compared (downloads are of the last month):");
console.table(await Promise.all(known.map(details)));

const found = await Promise.all(
  SEARCHES.map((text) =>
    json(`https://registry.npmjs.org/-/v1/search?size=25&text=${encodeURIComponent(text)}`),
  ),
);
const others = new Map(
  found
    .flatMap((result) => result?.objects ?? [])
    .filter(({ package: { name, description } }) => {
      // npm also finds packages that only have to do with TypeScript, or with parsing.
      const isAboutKml = /km[lz]/i.test(`${name} ${description ?? ""}`);
      return isAboutKml && !known.includes(name);
    })
    .map(({ package: { name, version, date, description }, downloads }) => [
      name,
      { name, version, date: date?.slice(0, 10), downloads: downloads?.monthly, description },
    ]),
);
console.log("\nOthers that npm finds, the most downloaded first:");
for (const { name, version, date, downloads, description } of [...others.values()].toSorted(
  (a, b) => (b.downloads ?? 0) - (a.downloads ?? 0),
)) {
  console.log([name, version, date, downloads, description?.slice(0, 90)].join("\t"));
}
