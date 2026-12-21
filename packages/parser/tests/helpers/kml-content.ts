/**
 * What a KML document contains, apart from how it is written: which elements
 * and attributes it has, and their values with booleans and numbers written
 * one way. For files that are not written the way the builder writes them.
 */
import type { KmlTreeElement } from "./kml-tree.js";

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

/** `text` with a boolean or a number written one way: `true` as `1`, `1.50` as `1.5`. */
export function canonicalValue(text: string): string {
  const value = text === "true" ? "1" : text === "false" ? "0" : text;
  return NUMBER.test(value) ? String(Number(value)) : value;
}

function visit(
  element: KmlTreeElement,
  parent: string,
  each: (element: KmlTreeElement, path: string) => void,
): void {
  const path = `${parent}/${element.name}`;
  each(element, path);
  for (const child of element.children) {
    if (typeof child !== "string") {
      visit(child, path, each);
    }
  }
}

/**
 * The path of every element, with the names of its attributes, sorted: the
 * same for two documents that have the same elements in the same places,
 * whatever the order of siblings.
 */
export function elementPaths(tree: KmlTreeElement): string[] {
  const paths: string[] = [];
  visit(tree, "", (element, path) => {
    const attributes = Object.keys(element.attributes).toSorted();
    paths.push(attributes.length === 0 ? path : `${path}[${attributes.join(",")}]`);
  });
  return paths.toSorted();
}

/** Every text and attribute value with the path of its element, canonical and sorted. */
export function values(tree: KmlTreeElement): string[] {
  const found: string[] = [];
  visit(tree, "", (element, path) => {
    for (const child of element.children) {
      if (typeof child === "string") {
        found.push(`${path} = ${canonicalValue(child)}`);
      }
    }
    for (const [name, value] of Object.entries(element.attributes)) {
      found.push(`${path}/@${name} = ${canonicalValue(value)}`);
    }
  });
  return found.toSorted();
}
