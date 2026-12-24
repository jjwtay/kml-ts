/** What the scripts of this skill share: reading issues of xmlez with the GitHub CLI. */
import { execFileSync } from "node:child_process";

export const OWNER = "jjwtay";
export const REPOSITORY = "xmlez";
export const PROJECT = "kml-ts";
export const DECLARATION = `**Posted on behalf of ${PROJECT}.**`;
/** On the issues that wait for our answer. */
export const LABEL = `awaiting:${PROJECT}`;
/** On the issues where our answer waits for the user. */
export const REVIEW_LABEL = `needs-review:${PROJECT}`;

const ISSUE_FIELDS = `
  number title url state createdAt updatedAt lastEditedAt body
  labels(first: 100) { nodes { name } }
  comments(last: 100) { nodes { createdAt body url } }
  userContentEdits(first: 50) { nodes { editedAt diff } }`;

export function gh(...args) {
  return execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function query(selection) {
  const text = `{ repository(owner: "${OWNER}", name: "${REPOSITORY}") { ${selection} } }`;
  return JSON.parse(gh("api", "graphql", "-f", `query=${text}`)).data.repository;
}

/** The project that a comment says it is from. Early ones of xmlez do not say it. */
export function authorOf({ body }) {
  return /^\s*\*\*Posted on behalf of ([\w-]+)\.?\*\*/.exec(body)?.[1] ?? "xmlez";
}

/** The issue with what is new since the last answer of this project. */
function withStatus(issue) {
  const comments = issue.comments.nodes;
  const answers = comments.filter((comment) => authorOf(comment) === PROJECT);
  // An issue that we opened starts with our own words.
  const opened = authorOf(issue) === PROJECT ? issue.createdAt : undefined;
  const answered = answers.at(-1)?.createdAt ?? opened;
  // The text itself, and what the others wrote after our answer.
  const isEdited = answered !== undefined && (issue.lastEditedAt ?? "") > answered;
  const later = comments.filter(
    (comment) => authorOf(comment) !== PROJECT && comment.createdAt > (answered ?? ""),
  );
  const isAsked =
    issue.body.includes(PROJECT) ||
    comments.some((comment) => authorOf(comment) === "xmlez" && comment.body.includes(PROJECT));
  const isWaiting =
    isAsked &&
    (answered === undefined || isEdited || later.some((comment) => authorOf(comment) === "xmlez"));
  return { ...issue, comments, answered, isEdited, later, isAsked, isWaiting };
}

export function openIssues() {
  const selection = `issues(first: 100, states: OPEN, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { ${ISSUE_FIELDS} } }`;
  return query(selection).issues.nodes.map(withStatus);
}

/** Short lines on what xmlez released and merged last. */
export function latestWork() {
  const commits = JSON.parse(gh("api", `repos/${OWNER}/${REPOSITORY}/commits?per_page=8`));
  return commits.map(({ commit }) => `${commit.committer.date} ${commit.message.split("\n")[0]}`);
}

export function issueOf(number) {
  return withStatus(query(`issue(number: ${number}) { ${ISSUE_FIELDS} }`).issue);
}

/** With the REST API, which also works in the cloud. */
export function addLabel(number, label) {
  const labels = `repos/${OWNER}/${REPOSITORY}/issues/${number}/labels`;
  gh("api", "-X", "POST", labels, "-f", `labels[]=${label}`);
}

export function removeLabel(number, label) {
  const labels = `repos/${OWNER}/${REPOSITORY}/issues/${number}/labels`;
  gh("api", "-X", "DELETE", `${labels}/${encodeURIComponent(label)}`);
}

/** An issue number from the command line. */
export function numberFrom(text) {
  if (!/^\d+$/.test(text ?? "")) {
    throw new Error(`expected an issue number, got "${text ?? ""}"`);
  }
  return Number(text);
}
