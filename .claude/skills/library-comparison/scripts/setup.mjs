/**
 * Prepares a comparison: `node setup.mjs`. Prints the directory of the run.
 *
 * Everything goes into `node_modules/.cache/library-comparison/`. Each run has
 * a directory of its own, and nothing is deleted.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { OURS, REPOSITORIES, RIVALS, TOOLS } from "./libraries.mjs";

const scripts = dirname(fileURLToPath(import.meta.url));
const root = resolve(scripts, "../../../..");
const cache = join(root, "node_modules/.cache/library-comparison");

const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

function clone({ name, url, commit }) {
  const directory = join(cache, "files", `${name}-${commit.slice(0, 12)}`);
  if (!existsSync(join(directory, ".git/FETCH_HEAD"))) {
    mkdirSync(directory, { recursive: true });
    run("git", ["init", "-q"], directory);
    run("git", ["fetch", "-q", "--depth", "1", url, commit], directory);
  }
  run("git", ["checkout", "-q", commit], directory);
}

/** Installs `dependencies` in a new directory, without running their install scripts. */
function install(directory, dependencies) {
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    join(directory, "package.json"),
    JSON.stringify({ private: true, type: "module", dependencies }, null, 2),
  );
  run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"], directory);
  cpSync(join(scripts, "measure"), directory, { recursive: true });
}

const latest = (names) => Object.fromEntries(names.map((name) => [name, "latest"]));
const { devDependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const adapters = Object.fromEntries(
  Object.entries(devDependencies).filter(([name]) => name.startsWith("@xmlez/adapter-")),
);

const directory = join(cache, new Date().toISOString().slice(0, 19).replaceAll(":", "-"));
const packed = join(directory, "packed");
mkdirSync(packed, { recursive: true });

console.error("Getting the KML files, and building and packing our packages");
REPOSITORIES.forEach(clone);
run("npm", ["run", "build"], root);
run(
  "npm",
  ["pack", "--silent", ...OURS.flatMap((name) => ["-w", name]), "--pack-destination", packed],
  root,
);
const tarballs = Object.fromEntries(
  OURS.map((name) => {
    const start = `${name.slice(1).replace("/", "-")}-`;
    const file = readdirSync(packed).find((other) => other.startsWith(start));
    return [name, `file:${join(packed, file)}`];
  }),
);

console.error("Installing our checkout with the other libraries, and our published packages");
install(join(directory, "checkout"), {
  ...tarballs,
  ...adapters,
  ...latest(RIVALS),
  ...latest(TOOLS),
});
// Published packages may need other adapters than the checkout does.
const published = Object.keys(adapters);
install(join(directory, "published"), {
  ...latest(OURS),
  ...latest(published),
  ...latest(TOOLS),
});

const commit = run("git", ["rev-parse", "--short", "HEAD"], root).trim();
const changed = run("git", ["status", "--porcelain"], root).trim() !== "";
const lock = JSON.parse(readFileSync(join(directory, "checkout/package-lock.json"), "utf8"));
const about = {
  date: new Date().toISOString().slice(0, 10),
  commit: changed ? `${commit} with uncommitted changes` : commit,
  node: process.version,
  versions: Object.fromEntries(
    [...RIVALS, ...Object.keys(adapters)].map((name) => [
      name,
      lock.packages[`node_modules/${name}`].version,
    ]),
  ),
};
writeFileSync(join(directory, "about.json"), JSON.stringify(about, null, 2));
console.error(JSON.stringify(about, null, 2));
console.log(directory);
