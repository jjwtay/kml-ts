/**
 * Posts an answer of kml-ts on an issue of xmlez, then removes our labels if they are there.
 *
 *     node post.mjs 37 answer.md --seen 2026-12-23T15:26:48Z [--dry-run]
 *
 * Refuses when the answer does not say who it is from, or when the issue
 * changed after `--seen`, which `board.mjs show` prints.
 * A sign-off that needs the user is refused without `--approved`: the user agreed to it.
 */
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";

import { objectionOf, SIGN_OFF } from "./effects.mjs";
import {
  DECLARATION,
  gh,
  issueOf,
  LABEL,
  numberFrom,
  OWNER,
  removeLabel,
  REPOSITORY,
  REVIEW_LABEL,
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
const objection = SIGN_OFF.test(answer) ? objectionOf(answer) : undefined;
if (objection !== undefined && (objection.isIncomplete || !values.approved)) {
  refuse(objection.reason);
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
  for (const { name } of labels.nodes) {
    if (name === LABEL || name === REVIEW_LABEL) {
      removeLabel(number, name);
    }
  }
}
