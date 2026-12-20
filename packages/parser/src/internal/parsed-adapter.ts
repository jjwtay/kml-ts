/** Lets a generated parser read a document that is already parsed. */
import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

/**
 * An adapter whose `parse` returns `document` whatever XML it is given. The
 * generated parsers take XML and parse it themselves; with this adapter the
 * XML that was parsed to detect its version is not parsed a second time.
 */
export function parsedAdapter(adapter: XmlAdapter, document: XmlDocument): XmlAdapter {
  return {
    parse: () => document,
    serialize: (serialized) => adapter.serialize(serialized),
  };
}
