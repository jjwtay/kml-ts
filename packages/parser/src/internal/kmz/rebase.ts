/** Links of one KML file of an archive, written as they would be in another. */
import type { Style as Style22 } from "@kml-ts/kml22-gx";
import type { Style as Style23 } from "@kml-ts/kml23";

import { pathsOfLink, segmentsOf } from "./archive-path.js";

const folderOf = (path: string): readonly string[] => segmentsOf(path, [])?.slice(0, -1) ?? [];

/** Escapes what would end a path, start an escape or look like a scheme in a link. */
const escaped = (folder: string): string => folder.replaceAll(/[%?#:]/g, encodeURIComponent);

/**
 * Makes the function that turns a link in the file at `from` into one that
 * means the same in the file at `to`. A link that does not start from the
 * folder of its file, such as `http://...`, `/icon.png` or `#id`, is kept.
 */
export function linkRebaser(from: string, to: string): (link: string) => string {
  const source = folderOf(from);
  const target = folderOf(to);
  let shared = 0;
  while (shared < source.length && source[shared] === target[shared]) {
    shared += 1;
  }
  const up = "../".repeat(target.length - shared);
  const down = source.slice(shared).map((folder) => `${escaped(folder)}/`);
  const prefix = `${up}${down.join("")}`;
  return (link) => {
    const url = link.trim();
    const isRelative = !/^[/\\]/.test(url) && pathsOfLink(url, source).length > 0;
    return prefix !== "" && isRelative ? `${prefix}${url}` : link;
  };
}

/** `value` with its `href`, when it has one, changed by `rebase`. */
function withHref<T extends { readonly href?: string }>(
  value: T,
  rebase: (link: string) => string,
): T {
  return value.href === undefined ? value : { ...value, href: rebase(value.href) };
}

/** `style` with the links to its icons changed by `rebase`. */
export function withIconLinks<S extends Style22 | Style23>(
  style: S,
  rebase: (link: string) => string,
): S {
  const { IconStyle: icon, ListStyle: list } = style;
  return {
    ...style,
    ...(icon?.Icon && { IconStyle: { ...icon, Icon: withHref(icon.Icon, rebase) } }),
    ...(list?.ItemIcon && {
      ListStyle: { ...list, ItemIcon: list.ItemIcon.map((item) => withHref(item, rebase)) },
    }),
  };
}
