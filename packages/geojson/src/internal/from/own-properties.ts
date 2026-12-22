/** The properties of a GeoJSON feature that KML has elements for. */
import { defined } from "../properties.js";
import { boolean, isRecord, text, type Properties, type Reader } from "./taker.js";

/** What a feature of both versions of KML has. */
export interface OwnProperties {
  readonly name?: string;
  readonly description?: string;
  readonly address?: string;
  readonly phoneNumber?: string;
  readonly visibility?: boolean;
  readonly open?: boolean;
  readonly AbstractTimePrimitiveGroup?:
    | { readonly kind: "TimeStamp"; readonly when: string }
    | { readonly kind: "TimeSpan"; readonly begin?: string; readonly end?: string };
}

/** A year, a month, a day or a time, as KML writes them. */
const DATE_TIME =
  /^-?\d{4,}(?:-\d\d(?:-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?)?)?)?(?:Z|[+-]\d\d:\d\d)?$/;

export const dateTime: Reader<string> = (value) =>
  typeof value === "string" && DATE_TIME.test(value) ? value : undefined;

/** The description, which @tmcw/togeojson puts in an object when it is HTML. */
const description: Reader<string> = (value) =>
  isRecord(value) && value["@type"] === "html" ? text(value["value"]) : text(value);

const timeSpan: Reader<{ readonly begin?: string; readonly end?: string }> = (value) => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { begin, end, ...more } = value;
  const span = defined({ begin: dateTime(begin), end: dateTime(end) });
  const isWhole =
    Object.keys(more).length === 0 &&
    (begin === undefined || "begin" in span) &&
    (end === undefined || "end" in span);
  return isWhole ? span : undefined;
};

function timeOf(properties: Properties): OwnProperties["AbstractTimePrimitiveGroup"] {
  const when = properties.take("timestamp", dateTime);
  if (when !== undefined) {
    return { kind: "TimeStamp", when };
  }
  const span = properties.take("timespan", timeSpan);
  return span === undefined ? undefined : { kind: "TimeSpan", ...span };
}

/** Uses the properties that KML has elements for. */
export function takeOwnProperties(properties: Properties): OwnProperties {
  const name = properties.take("name", text);
  // The name in simplestyle. Beside another name it is kept as data.
  const title = properties.take("title", (value) =>
    name === undefined || value === name ? text(value) : undefined,
  );
  return defined({
    name: name ?? title,
    description: properties.take("description", description),
    address: properties.take("address", text),
    phoneNumber: properties.take("phoneNumber", text),
    visibility: properties.take("visibility", boolean),
    open: properties.take("open", boolean),
    AbstractTimePrimitiveGroup: timeOf(properties),
  });
}
