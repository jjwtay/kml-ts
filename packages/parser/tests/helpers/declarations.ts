/**
 * A parsed KML 2.3 document keeps the namespace declarations of its elements
 * in their `otherAttributes`, and a built document declares more of them.
 * They do not change what the KML says, so documents are compared without them.
 */

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDeclaration(attribute: string): boolean {
  return attribute === "xmlns" || attribute.startsWith("xmlns:");
}

function withoutDeclarations(attributes: unknown): unknown {
  if (!isRecord(attributes)) {
    return attributes;
  }
  const kept = Object.entries(attributes).filter(([name]) => !isDeclaration(name));
  return kept.length === 0 ? undefined : Object.fromEntries(kept);
}

/**
 * A copy of a parsed value without the namespace declarations in any
 * `otherAttributes` inside it, and without the `otherAttributes` that held
 * nothing else.
 */
export function withoutNamespaceDeclarations(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(withoutNamespaceDeclarations);
  }
  if (!isRecord(value)) {
    return value;
  }
  const entries = Object.entries(value).flatMap(([key, item]): [string, unknown][] => {
    const copy =
      key === "otherAttributes" ? withoutDeclarations(item) : withoutNamespaceDeclarations(item);
    return copy === undefined && key === "otherAttributes" ? [] : [[key, copy]];
  });
  return Object.fromEntries(entries);
}
