/** The public KML files, and what is in a document. */
import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { relative } from "node:path";

import { DOMParser } from "@xmldom/xmldom";

export function dom(xml) {
  const parser = new DOMParser({
    onError: (level, message) => {
      if (level === "fatalError") {
        throw new Error(message);
      }
    },
  });
  return parser.parseFromString(xml, "text/xml");
}

function isKml(xml) {
  try {
    return dom(xml).documentElement.localName === "kml";
  } catch {
    return false;
  }
}

/** Every different file with `<kml>` as its root, from the directories in the arguments. */
export function kmlFiles() {
  const seen = new Set();
  return process.argv.slice(2).flatMap((directory) =>
    globSync(`${directory}/**/*.kml`)
      .toSorted()
      .flatMap((path) => {
        const bytes = readFileSync(path);
        const hash = createHash("sha256").update(bytes).digest("hex");
        const xml = bytes.toString("utf8");
        if (seen.has(hash) || !isKml(xml)) {
          return [];
        }
        seen.add(hash);
        return [{ name: relative(directory, path), xml }];
      }),
  );
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** One form for values that mean the same: `1.0` and `1`, `true` and `1`, and times. */
function normal(value) {
  const text = value.trim().replaceAll(/\s+/g, " ");
  if (/^(?:true|false)$/i.test(text)) {
    return text.toLowerCase() === "true" ? "1" : "0";
  }
  if (/^\d{4}-\d\d-\d\dT/.test(text) && !Number.isNaN(Date.parse(text))) {
    return new Date(text).toISOString();
  }
  return text
    .split(/[\s,]+/)
    .map((part) => (NUMBER.test(part) ? String(Number(Number(part).toPrecision(12))) : part))
    .join(" ");
}

const COLOR = /^(?:color|bgColor|textColor|outerColor)$/;

/** The name that KML has now for an element with an older one. */
function currentName(name, parent) {
  if (name === "snippet") {
    return "Snippet";
  }
  return name === "Url" && parent.endsWith("/NetworkLink") ? "Link" : name;
}

const FEATURE = /^(?:Document|Folder|Placemark|NetworkLink|\w+Overlay|Tour)$/;

/**
 * Each value of a document with its path, and how often it is there. Several
 * features in `<kml>` count as those of one `<Document>`: kml-ts writes them so,
 * and nothing is lost by that. An element with an older name counts as the one
 * that replaced it, and `#FF0000FF` is `ff0000ff` in a color, whatever library
 * wrote it.
 */
function values(xml) {
  const found = new Map();
  const add = (path, value) => {
    const key = `${path}=${normal(value)}`;
    found.set(key, (found.get(key) ?? 0) + 1);
  };
  const visit = (element, parent) => {
    const path = `${parent}/${currentName(element.localName, parent)}`;
    if (parent !== "") {
      for (const attribute of Array.from(element.attributes)) {
        if (!attribute.nodeName.startsWith("xmlns") && attribute.localName !== "schemaLocation") {
          add(`${path}@${attribute.localName}`, attribute.value);
        }
      }
    }
    const children = Array.from(element.childNodes).filter((node) => node.nodeType === 1);
    const text = element.textContent ?? "";
    if (children.length === 0 && text.trim() !== "") {
      add(path, COLOR.test(element.localName) ? text.trim().toLowerCase().replace(/^#/, "") : text);
    }
    const features = children.filter((child) => FEATURE.test(child.localName));
    const inDocument = parent === "" && features.length > 1 ? features : [];
    for (const child of children) {
      visit(child, inDocument.includes(child) ? `${path}/Document` : path);
    }
  };
  visit(dom(xml).documentElement, "");
  return found;
}

/** The values of `before` that `after` does not have in the same place. */
export function lost(before, after) {
  const kept = values(after);
  return [...values(before)]
    .filter(([key, count]) => count > (kept.get(key) ?? 0))
    .map(([key]) => key.slice(0, 140));
}
