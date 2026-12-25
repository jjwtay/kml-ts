/** Which numbers belong together where commas have spaces beside them. */

/** KML has two or three numbers in a position, and some programs write a fourth. */
const FEWEST = 2;
const MOST = 4;

/** The pieces from `start` up to `end`, which is not included, are one position. */
export interface Group {
  readonly start: number;
  readonly end: number;
}

/**
 * Joins the pieces of a text into positions, when there is only one way to do so.
 *
 * A comma with a space beside it can be in a position, as in `1, 2`, or after
 * one, as in `1,2,3, 4,5,6`. `counts` has how many numbers are in each piece
 * between such commas. In `1,2, 3,4` they can be one position with a fourth
 * number, or two positions, so that gives `undefined`.
 */
export function groupsOf(counts: readonly number[]): Group[] | undefined {
  // From the end: in how many ways the pieces from an index on can be joined, where 2 is "several",
  // and the end of the first position in the last way that was found.
  const ways: number[] = Array.from({ length: counts.length + 1 }, () => 0);
  const ends: number[] = [...ways];
  ways[counts.length] = 1;
  for (let start = counts.length - 1; start >= 0; start--) {
    let numbers = 0;
    let found = 0;
    for (let end = start + 1; end <= counts.length; end++) {
      numbers += counts[end - 1] ?? 0;
      if (numbers > MOST) {
        break;
      }
      const rest = ways[end] ?? 0;
      if (numbers >= FEWEST && rest > 0) {
        found += rest;
        ends[start] = end;
      }
    }
    ways[start] = Math.min(found, 2);
  }
  if (ways[0] !== 1) {
    return undefined;
  }
  const groups: Group[] = [];
  for (let start = 0; start < counts.length;) {
    const end = ends[start] ?? counts.length;
    groups.push({ start, end });
    start = end;
  }
  return groups;
}
