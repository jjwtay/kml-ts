/** Remembers which issues were reported and need nothing from us, until something new is in them. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DIRECTORY = fileURLToPath(new URL("../../../../node_modules/.cache/", import.meta.url));
const FILE = `${DIRECTORY}kml-ts-xmlez-board.json`;

/** By issue number, when the issue was last updated at the time of the report. */
function read() {
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
}

export function isReported({ number, updatedAt }) {
  return read()[number] === updatedAt;
}

export function markReported(issues) {
  const entries = issues.map(({ number, updatedAt }) => [number, updatedAt]);
  mkdirSync(DIRECTORY, { recursive: true });
  writeFileSync(FILE, `${JSON.stringify({ ...read(), ...Object.fromEntries(entries) })}\n`);
}
