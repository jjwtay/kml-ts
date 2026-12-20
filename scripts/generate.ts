/**
 * Generates the types of each KML version from its schema, and the parser of
 * each version from those types.
 *
 * Run `npm run generate` after changing a schema or updating `@xmlez/*`. With
 * `--check` (`npm run generate:check`) nothing is written, and the exit code is
 * 1 when a generated module is out of date.
 */
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { emit } from "./generate/output.ts";
import { generateParserModule } from "./generate/parser-module.ts";
import { TARGETS, targetFiles } from "./generate/targets.ts";
import { generateTypesModule } from "./generate/types-module.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const check = process.argv.includes("--check");
const stale: string[] = [];

async function update(file: string, code: string): Promise<boolean> {
  const current = await emit(path.join(root, file), code, check);
  if (!current) {
    stale.push(file);
  }
  console.log(`${current ? "Up to date" : check ? "Out of date" : "Wrote"}: ${file}`);
  return current;
}

for (const target of TARGETS) {
  const files = targetFiles(target);
  const typesCurrent = await update(files.types, await generateTypesModule(target, root));
  // The parser is generated from the types on disk, which `--check` leaves out of date.
  if (typesCurrent || !check) {
    await update(files.parser, generateParserModule(target, root));
  }
}

if (check && stale.length > 0) {
  console.error("Run `npm run generate` to update the generated modules.");
  process.exitCode = 1;
}
