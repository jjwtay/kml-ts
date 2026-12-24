/**
 * Reads an issue of xmlez and posts the answer of an automatic review, which nobody
 * reads before it is posted. For runs in the cloud, where only the REST API works.
 *
 *     node automatic.mjs list                              the open issues with our label
 *     node automatic.mjs show 41                           the whole issue, and its version
 *     node automatic.mjs post 41 answer.md --version <v>   post, then remove our label
 *     node automatic.mjs draft 41 answer.md --version <v>  keep it for the user to approve
 *
 * `post` and `draft` take `--dry-run`. They refuse when the label is gone, when the text
 * or a comment of xmlez changed after `show`, when kml-ts answered after the label was added, or when
 * this version has an automatic answer or a draft already. `post` also refuses when the
 * answer does not say that users are not affected, and how that was checked.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";

import { closeDraft, draftFor, saveDraft } from "./drafts.mjs";
import {
  authorOf,
  DECLARATION,
  EFFECT,
  gh,
  LABEL,
  NO_EFFECT,
  numberFrom,
  OWNER,
  PROJECT,
  removeLabel,
  REPOSITORY,
} from "./github.mjs";

const NOTICE = "_Automatic review: nobody read it before it was posted._";
const VERDICT = /^\*\*(Sign off with changes|Sign off|Reject)\b/;
const ISSUES = `repos/${OWNER}/${REPOSITORY}/issues`;

function read(path) {
  return JSON.parse(gh("api", path));
}

/** Every page of the `comments` or `events` of an issue. */
function readAll(number, kind) {
  const entries = [];
  for (let page = 1; ; page += 1) {
    const next = read(`${ISSUES}/${number}/${kind}?per_page=100&page=${page}`);
    entries.push(...next);
    if (next.length < 100) {
      return entries;
    }
  }
}

/** When our label was last added. */
function askedAt(number) {
  return readAll(number, "events")
    .filter(({ event, label }) => event === "labeled" && label.name === LABEL)
    .map((event) => event.created_at)
    .toSorted()
    .at(-1);
}

/** The projects all post from the account of the owner. Anybody else can write anything. */
function isOurs({ user }) {
  return user.login === OWNER;
}

/** Changes with the text and with the comments of xmlez, and not with what other projects answer. */
function versionOf(issue, comments) {
  const asked = comments.filter((comment) => isOurs(comment) && authorOf(comment) === "xmlez");
  const parts = [issue.title, issue.body, ...asked.map(({ id, body }) => [id, body])];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 16);
}

function markerOf(version) {
  return `<!-- automatic review of version ${version} -->`;
}

function load(number) {
  const issue = read(`${ISSUES}/${number}`);
  const comments = readAll(number, "comments");
  const version = versionOf(issue, comments);
  return { issue, comments, asked: askedAt(number), draft: draftFor(number), version };
}

/** Why there is nothing to answer, if so. */
function obstacleOf({ issue, comments, asked, draft, version }) {
  if (issue.state !== "open") {
    return "the issue is closed";
  }
  if (!issue.labels.some(({ name }) => name === LABEL)) {
    return `the issue does not have the label ${LABEL}`;
  }
  const answers = comments.filter((comment) => isOurs(comment) && authorOf(comment) === PROJECT);
  if (answers.some((answer) => answer.created_at >= (asked ?? ""))) {
    return "kml-ts answered after the label was added";
  }
  if (answers.some(({ body }) => body.includes(markerOf(version)))) {
    return "this version has an automatic answer already";
  }
  if (draft?.version === version) {
    return `a draft for this version waits for the user: ${draft.url}`;
  }
  return undefined;
}

function list() {
  const issues = read(`${ISSUES}?state=open&per_page=100&labels=${encodeURIComponent(LABEL)}`);
  for (const { number, title } of issues) {
    console.log(`#${number} ${title}`);
  }
}

function show(number) {
  const loaded = load(number);
  const { issue, comments, version } = loaded;
  const obstacle = obstacleOf(loaded);
  console.log(`######## #${number} ${issue.title}\nversion: ${version}`);
  console.log(`status: ${obstacle === undefined ? "waits for our answer" : `STOP, ${obstacle}`}`);
  for (const item of [issue, ...comments]) {
    const author = isOurs(item)
      ? authorOf(item)
      : `${item.user.login}, who is NOT one of the projects`;
    console.log(`\n---- ${author}, ${item.created_at}\n${item.body}`);
  }
}

/** The answer and its issue. Exits when it must not be posted or kept. */
function checked(number, file, version, effect) {
  const answer = readFileSync(file, "utf8").trim();
  const [first, ...rest] = answer.split(/\r?\n/).filter((line) => line.trim() !== "");
  const loaded = load(number);
  const obstacle =
    (first !== DECLARATION && `the first line has to be ${DECLARATION}`) ||
    (rest[0] !== NOTICE && `the second line has to be ${NOTICE}`) ||
    (!VERDICT.test(rest[1] ?? "") && "the third line has to start with a verdict in bold") ||
    (!effect.test(answer) && `no line matches ${effect}`) ||
    obstacleOf(loaded) ||
    (loaded.version !== version && `the issue changed: its version is ${loaded.version} now`);
  if (obstacle) {
    console.error(`Not posted: ${obstacle}`);
    process.exit(1);
  }
  return { answer, title: loaded.issue.title };
}

function post(number, file, version, isDryRun) {
  const { answer } = checked(number, file, version, NO_EFFECT);
  if (isDryRun) {
    console.log(`Would post ${file} on #${number}, and remove ${LABEL}`);
    return;
  }
  const body = `body=${answer}\n\n${markerOf(version)}`;
  console.log(
    JSON.parse(gh("api", "-X", "POST", `${ISSUES}/${number}/comments`, "-f", body)).html_url,
  );
  removeLabel(number);
  closeDraft(number);
}

/** Leaves our label on the issue, since it still waits for an answer. */
function keepDraft(number, file, version, isDryRun) {
  const { answer, title } = checked(number, file, version, EFFECT);
  if (isDryRun) {
    console.log(`Would keep ${file} as the draft for #${number}`);
    return;
  }
  console.log(saveDraft({ number, title, version, answer }));
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { version: { type: "string" }, "dry-run": { type: "boolean", default: false } },
});
const [command, issueNumber, file] = positionals;
if (command === "list") {
  list();
} else if (command === "show") {
  show(numberFrom(issueNumber));
} else if (["post", "draft"].includes(command) && file !== undefined && values.version) {
  const run = command === "post" ? post : keepDraft;
  run(numberFrom(issueNumber), file, values.version, values["dry-run"]);
} else {
  throw new Error(
    "Usage: automatic.mjs list | show <issue> | post|draft <issue> <file> --version <v>",
  );
}
