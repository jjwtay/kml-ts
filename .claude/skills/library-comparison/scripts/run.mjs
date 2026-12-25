/**
 * Runs the measurements: `node run.mjs <directory of the run> [keep geojson broken size limits speed]`.
 * The results are printed, and kept in `<directory>/results/`.
 */
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";

const [, , given, ...names] = process.argv;
if (given === undefined) {
  throw new Error("give the directory that setup.mjs printed");
}
const directory = resolve(given);
const files = join(dirname(directory), "files");
const fixtures = resolve(directory, "../../../../packages/parser/tests/fixtures/third-party");
const results = join(directory, "results");
mkdirSync(results, { recursive: true });

async function measure(name, install) {
  const label = `${name} (${install})`;
  // The limit is for the archives in `limits`, which would take all memory without one.
  const args = ["--max-old-space-size=3000", `${name}.mjs`, files, fixtures];
  let output;
  try {
    const { stdout } = await promisify(execFile)(process.execPath, args, {
      cwd: join(directory, install),
      maxBuffer: 1e8,
      timeout: 300_000,
    });
    output = stdout;
  } catch (error) {
    process.exitCode = 1;
    output = `${error.stdout ?? ""}\nFAILED: ${String(error.stderr || error.message).slice(-1500)}`;
  }
  writeFileSync(join(results, `${name}-${install}.txt`), output);
  console.log(`\n######## ${label}\n${output.trimEnd()}`);
}

const wanted = (name) => names.length === 0 || names.includes(name);
// These do not measure time, so they can run side by side.
await Promise.all(
  [
    ["keep", "checkout"],
    ["keep", "published"],
    ["geojson", "checkout"],
    ["broken", "checkout"],
    ["size", "checkout"],
    ["size", "published"],
  ]
    .filter(([name]) => wanted(name))
    .map(([name, install]) => measure(name, install)),
);
// Memory and time are measured alone.
for (const [name, install] of [
  ["limits", "checkout"],
  // This one measures the published packages too, in turns with the checkout.
  ["speed", "checkout"],
]) {
  if (wanted(name)) {
    await measure(name, install);
  }
}
