/** Reads and writes every file with each library, and tells what is not there any more. */
import { buildKml, parseKml } from "@kml-ts/parser";

import { acKit } from "./ac-kit.mjs";
import { adapters } from "./adapters.mjs";
import { kmlFiles, lost } from "./files.mjs";

/** How each library writes a file that it has read. It calls `warn` for what it reports. */
const libraries = {
  ...Object.fromEntries(
    Object.entries(adapters).flatMap(([name, adapter]) => [
      [name, (xml, warn) => buildKml(parseKml(xml, adapter, { onReport: warn }), adapter)],
      [
        `${name}, errors: "report"`,
        (xml, warn) =>
          buildKml(parseKml(xml, adapter, { errors: "report", onReport: warn }), adapter),
      ],
    ]),
  ),
  ...(acKit === undefined
    ? {}
    : {
        "ac-kit, lenient": (xml, warn) => {
          const { document, warnings } = acKit.parseKml(xml, { mode: "lenient" });
          warnings.forEach(warn);
          return acKit.printKml(document);
        },
      }),
};

const files = kmlFiles();
const summary = [];
const details = [];
for (const [library, rewrite] of Object.entries(libraries)) {
  const count = { library, files: files.length, read: 0, "nothing lost": 0, "lost silently": 0 };
  for (const { name, xml } of files) {
    let warnings = 0;
    let missing;
    try {
      missing = lost(
        xml,
        rewrite(xml, () => {
          warnings += 1;
        }),
      );
    } catch (error) {
      details.push(`${library}\tNOT READ\t${name}\t${String(error.message).slice(0, 120)}`);
      continue;
    }
    count.read += 1;
    if (missing.length === 0) {
      count["nothing lost"] += 1;
    } else {
      count["lost silently"] += warnings === 0 ? 1 : 0;
      details.push(
        `${library}\tlost ${missing.length}\t${name}\t${missing.slice(0, 2).join(" | ")}`,
      );
    }
  }
  summary.push(count);
}
console.table(summary);
console.log(details.join("\n"));
