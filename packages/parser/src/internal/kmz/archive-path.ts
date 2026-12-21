/** Paths in an archive, and the paths a link written in KML can mean. */

/** A link with a scheme (`http:`, `file:`, `data:`) or a host (`//host`): it is not in the archive. */
const LEAVES_ARCHIVE = /^(?:[a-z][a-z\d+.-]*:|[/\\]{2})/i;

const QUERY_OR_FRAGMENT = /[?#].*$/s;

/**
 * The folders and name of `path` under `base`, with `.`, `..` and empty
 * segments resolved and `\` taken as `/`. A path that starts with `/` is
 * taken from the top. `undefined` when `..` leaves the archive.
 */
export function segmentsOf(path: string, base: readonly string[]): string[] | undefined {
  const normal = path.replaceAll("\\", "/");
  const segments = normal.startsWith("/") ? [] : [...base];
  for (const segment of normal.split("/")) {
    if (segment === "..") {
      if (segments.length === 0) {
        return undefined;
      }
      segments.pop();
    } else if (segment !== "" && segment !== ".") {
      segments.push(segment);
    }
  }
  return segments;
}

/** `text` with its percent-escapes decoded, or as it is when they are not valid ones. */
function decoded(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/**
 * The archive paths `href` can mean, most likely first, for a KML file in
 * the folder `base`: the link with its percent-escapes decoded, and then as
 * written, for a file whose name has a percent sign in it. Empty for a link
 * that leaves the archive or names no file.
 */
export function pathsOfLink(href: string, base: readonly string[]): string[] {
  const link = href.replace(QUERY_OR_FRAGMENT, "");
  if (link === "" || LEAVES_ARCHIVE.test(link)) {
    return [];
  }
  const paths = new Set<string>();
  for (const spelling of [decoded(link), link]) {
    const segments = segmentsOf(spelling, base);
    if (segments !== undefined && segments.length > 0) {
      paths.add(segments.join("/"));
    }
  }
  return [...paths];
}
