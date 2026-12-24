/**
 * Posts an answer of kml-ts on an issue of xmlez, then removes our label if it is there.
 *
 *     node post.mjs 37 answer.md --seen 2026-12-23T15:26:48Z [--approved] [--dry-run]
 *
 * Refuses when the answer does not say who it is from, when the issue changed
 * after `--seen`, which `board.mjs show` prints, or when the answer does not say
 * that users are not affected and how that was checked. `--approved` is for an
 * answer that the user approved, and leaves the last check out.
 */
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";

import { closeDraft } from "./drafts.mjs";
import {
  DECLARATION,
  gh,
  issueOf,
  LABEL,
  NO_EFFECT,
  numberFrom,
  OWNER,
  removeLabel,
  REPOSITORY,
} from "./github.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    seen: { type: "string" },
    approved: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
  },
});
const [issueNumber, file] = positionals;
if (file === undefined || values.seen === undefined) {
  throw new Error("Usage: post.mjs <issue number> <file> --seen <time> [--approved] [--dry-run]");
}
const number = numberFrom(issueNumber);

function refuse(reason) {
  console.error(`Not posted: ${reason}`);
  process.exit(1);
}

const answer = readFileSync(file, "utf8");
const [firstLine] = answer.split(/\r?\n/);
if (firstLine !== DECLARATION) {
  refuse(`the first line has to be ${DECLARATION}`);
}
if (!values.approved && !NO_EFFECT.test(answer)) {
  refuse("users may be affected, or it does not say how that was checked. Ask the user first");
}
const { state, updatedAt, labels } = issueOf(number);
if (state !== "OPEN") {
  refuse(`#${number} is closed`);
}
if (updatedAt !== values.seen) {
  refuse(`#${number} changed at ${updatedAt}. Run "board.mjs show ${number}" and read what is new`);
}
if (values["dry-run"]) {
  console.log(`Would post ${file} on #${number}`);
} else {
  console.log(
    gh(
      "issue",
      "comment",
      String(number),
      "-R",
      `${OWNER}/${REPOSITORY}`,
      "--body-file",
      file,
    ).trim(),
  );
  if (labels.nodes.some(({ name }) => name === LABEL)) {
    removeLabel(number);
  }
  closeDraft(number);
}
