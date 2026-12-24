/**
 * Answers to xmlez that wait for the approval of the user. Each is an open issue of
 * this repository, at most one for an issue of xmlez. Only the REST API is used,
 * which also works in the cloud.
 */
import { gh, OWNER, PROJECT, REPOSITORY } from "./github.mjs";

const ISSUES = `repos/${OWNER}/${PROJECT}/issues`;
const MARKER = /<!-- draft for xmlez #(\d+), version (\w+) -->/;

/** The drafts that wait. Issues of other people never count. */
export function openDrafts() {
  const issues = JSON.parse(gh("api", `${ISSUES}?state=open&creator=${OWNER}&per_page=100`));
  return issues.flatMap(({ number, html_url: url, body, pull_request: pullRequest }) => {
    const [, answers, version] = MARKER.exec(body ?? "") ?? [];
    return answers === undefined || pullRequest !== undefined
      ? []
      : [{ number, url, answers: Number(answers), version }];
  });
}

export function draftFor(number) {
  return openDrafts().find(({ answers }) => answers === number);
}

/** Opens the draft, or replaces the text of an older one. Returns its URL. */
export function saveDraft({ number, title, version, answer }) {
  const older = draftFor(number);
  const body = [
    `This answer to ${OWNER}/${REPOSITORY}#${number} is **not posted**. It may affect the users of ${PROJECT}, so it waits for approval.`,
    "To decide, ask Claude in this repository to check xmlez.",
    "---",
    answer,
    `<!-- draft for xmlez #${number}, version ${version} -->`,
  ].join("\n\n");
  const [method, path] =
    older === undefined ? ["POST", ISSUES] : ["PATCH", `${ISSUES}/${older.number}`];
  const heading = `Approve our answer to xmlez #${number}: ${title}`;
  const saved = gh("api", "-X", method, path, "-f", `title=${heading}`, "-f", `body=${body}`);
  return JSON.parse(saved).html_url;
}

/** After the answer was posted. */
export function closeDraft(number) {
  const draft = draftFor(number);
  if (draft !== undefined) {
    gh("api", "-X", "PATCH", `${ISSUES}/${draft.number}`, "-f", "state=closed");
  }
}
