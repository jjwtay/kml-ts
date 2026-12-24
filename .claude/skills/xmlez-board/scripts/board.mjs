/**
 * Shows what on the issue board of xmlez waits for kml-ts. Changes nothing on GitHub.
 *
 *     node board.mjs              every open issue, the release and the last commits
 *     node board.mjs show 37 39   what is new in these since our last answer
 *     node board.mjs reported 15:<seen>   remember that these need nothing from us, until they change
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";

import { openDrafts } from "./drafts.mjs";
import { authorOf, issueOf, latestWork, numberFrom, openIssues } from "./github.mjs";
import { isReported, markReported } from "./reported.mjs";

/** The verdict that a comment starts with, if any. */
function verdictOf({ body }) {
  return /\*\*(sign off with changes|sign off|reject)/i.exec(body)?.[1]?.toLowerCase();
}

/** The last verdict of each project, and whether the text changed after it. */
function verdictsOf({ comments, lastEditedAt }) {
  const verdicts = new Map();
  for (const comment of comments) {
    const verdict = authorOf(comment) === "xmlez" ? undefined : verdictOf(comment);
    if (verdict !== undefined) {
      const isOld = (lastEditedAt ?? "") > comment.createdAt;
      verdicts.set(authorOf(comment), isOld ? `${verdict}, before the text changed` : verdict);
    }
  }
  return [...verdicts].map(([project, verdict]) => `${project}: ${verdict}`).join("; ");
}

function statusOf({ isAsked, isWaiting, answered, later }) {
  if (!isAsked) {
    return "does not ask kml-ts";
  }
  if (answered === undefined) {
    return "WAITS FOR US (no answer yet)";
  }
  if (isWaiting) {
    return "WAITS FOR US (new since our answer)";
  }
  const others = [...new Set(later.map(authorOf))].join(", ");
  return others === "" ? "answered" : `answered, with newer comments of ${others}`;
}

/** The changes from `before` to `after`, as `git diff` writes them. */
function difference(before, after) {
  const directory = mkdtempSync(path.join(tmpdir(), "xmlez-board-"));
  try {
    writeFileSync(path.join(directory, "answered"), `${before}\n`);
    writeFileSync(path.join(directory, "now"), `${after}\n`);
    execFileSync("git", ["diff", "--no-index", "--unified=2", "answered", "now"], {
      cwd: directory,
      encoding: "utf8",
    });
    return "";
  } catch (error) {
    // git exits with 1 when the files differ.
    if (error.status !== 1) {
      throw error;
    }
    return error.stdout;
  } finally {
    rmSync(directory, { recursive: true });
  }
}

/** The text of the issue when we answered it. GitHub keeps the whole text of each version. */
function answeredText({ answered, userContentEdits }) {
  return userContentEdits.nodes
    .filter(({ editedAt, diff }) => editedAt <= answered && diff !== null)
    .toSorted((a, b) => a.editedAt.localeCompare(b.editedAt))
    .at(-1)?.diff;
}

function list() {
  for (const issue of openIssues()) {
    const status = isReported(issue) ? "nothing new since the last report" : statusOf(issue);
    console.log(`#${issue.number} ${issue.title}\n  ${status}\n  seen: ${issue.updatedAt}`);
    const verdicts = verdictsOf(issue);
    if (verdicts !== "") {
      console.log(`  ${verdicts}`);
    }
  }
}

/** Answers of automatic reviews that the user has to approve. */
function listDrafts() {
  for (const { answers, url } of openDrafts()) {
    console.log(`\nDRAFT WAITS FOR THE USER: our answer to #${answers}, ${url}`);
  }
}

/** The released version of xmlez and the one installed here, and the last commits of `main`. */
function listReleases() {
  const name = "@xmlez/adapter";
  const released = execFileSync("npm", ["view", name, "version"], { encoding: "utf8" }).trim();
  const manifest = new URL(`../../../../node_modules/${name}/package.json`, import.meta.url);
  const installed = JSON.parse(readFileSync(manifest, "utf8")).version;
  const note = released === installed ? "" : "  <- NEW RELEASE";
  console.log(`\n${name}: released ${released}, installed here ${installed}${note}`);
  console.log(`Last commits of main:\n  ${latestWork().join("\n  ")}`);
}

function show(number) {
  const issue = issueOf(number);
  console.log(`######## #${issue.number} ${issue.title}\n${issue.url} (${issue.state})`);
  console.log(`status: ${statusOf(issue)}\nseen: ${issue.updatedAt}`);
  const before = issue.isEdited ? answeredText(issue) : undefined;
  if (issue.answered !== undefined && !issue.isEdited) {
    console.log("\n---- The text has not changed since our answer.");
  } else if (before === undefined) {
    console.log(`\n---- Text\n${issue.body}`);
  } else {
    console.log(`\n---- Changes of the text since our answer\n${difference(before, issue.body)}`);
  }
  for (const comment of issue.later) {
    console.log(`\n---- ${authorOf(comment)}, ${comment.createdAt}\n${comment.body}`);
  }
}

const [command, ...numbers] = process.argv.slice(2);
if (command === undefined) {
  list();
  listDrafts();
  listReleases();
} else if (command === "show" && numbers.length > 0) {
  numbers.map(numberFrom).forEach(show);
} else if (command === "reported" && numbers.length > 0) {
  // With the time that was seen, so that what came after it is still new.
  markReported(
    numbers.map((entry) => {
      const [, number, updatedAt] = /^(\d+):(\d{4}-\d\d-\d\dT[\d:]+Z)$/.exec(entry) ?? [];
      if (updatedAt === undefined) {
        throw new Error(`expected <issue number>:<seen>, got "${entry}"`);
      }
      return { number: numberFrom(number), updatedAt };
    }),
  );
} else {
  throw new Error("Usage: board.mjs [show <issue number>... | reported <issue number>:<seen>...]");
}
