/** What the text of a KML file has in it, read without the parser under test. */

const COMMENT_OR_CDATA = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g;
const LINK = /<(?:\w+:)?(?:href|targetHref|sourceHref)>\s*([^<]*?)\s*<\/|(?:src|href)="([^"]+)"/g;
const OUTSIDE = /^(?:[a-z][a-z\d+.-]*:|#)/i;

/** How often each element is in `xml`, by its name without a prefix. */
export function elementCounts(xml: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [, name = ""] of xml
    .replaceAll(COMMENT_OR_CDATA, "")
    .matchAll(/<(?:[\w-]+:)?([\w-]+)/g)) {
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return counts;
}

/** Every link in `xml`, also in descriptions, that has no scheme and is not to a style. */
export function localLinks(xml: string): string[] {
  const links = [...xml.matchAll(LINK)].map(([, element, attribute]) => element ?? attribute ?? "");
  return [...new Set(links)].filter((link) => link !== "" && !OUTSIDE.test(link)).toSorted();
}
