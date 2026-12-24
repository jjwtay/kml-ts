/** Reading xmlez with the REST API, which also works in the cloud, and showing what it says. */
import { authorOf, gh, OWNER, REPOSITORY } from "./github.mjs";

/** The second line of an answer that nobody read before it was posted. */
export const NOTICE = "_Automatic review: nobody read it before it was posted._";

/** Reads a path below the repository of xmlez. */
export function read(path) {
  return JSON.parse(gh("api", `repos/${OWNER}/${REPOSITORY}/${path}`));
}

/** Every page of a list. */
export function readAll(path) {
  const entries = [];
  for (let page = 1; ; page += 1) {
    const next = read(`${path}?per_page=100&page=${page}`);
    entries.push(...next);
    if (next.length < 100) {
      return entries;
    }
  }
}

/** The projects all post from the account of the owner. Anybody else can write anything. */
export function isOurs({ user }) {
  return user?.login === OWNER;
}

/** Who wrote a text, as `show` prints it. */
export function writerOf(item) {
  // GitHub gives no user when the account was deleted.
  return isOurs(item)
    ? authorOf(item)
    : `${item.user?.login ?? "a deleted account"}, who is NOT one of the projects`;
}

/** When a label was last added to an issue or pull request. */
export function labeledAt(number, name) {
  return readAll(`issues/${number}/events`)
    .filter(({ event, label }) => event === "labeled" && label.name === name)
    .map((event) => event.created_at)
    .toSorted()
    .at(-1);
}

/** Marks every line, so that no text can pass for the line that says who wrote a comment. */
export function quoted(text) {
  return (text ?? "")
    .split(/\r\n|[\n\r\u2028\u2029]/)
    .map((line) => `> ${line}`.trimEnd())
    .join("\n");
}
