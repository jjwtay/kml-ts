# Files that are not valid KML

Real KML files often differ from the schema in a few small ways. `parseKml`
reads them as programs that show KML do:

| The document has                                                                  | It is read as                               |
| --------------------------------------------------------------------------------- | ------------------------------------------- |
| The namespace `http://earth.google.com/kml/2.0`, `2.1` or `2.2`                   | KML 2.2                                     |
| No namespace: `<kml>` with no `xmlns`                                             | KML 2.2                                     |
| Any other namespace on `<kml>`, such as `http://opengis.net`                      | KML 2.2                                     |
| A boolean in another case: `<visibility>TRUE</visibility>`                        | `true`                                      |
| No value where a number, a boolean or one of a list of words goes: `<drawOrder/>` | The element is left out                     |
| Both `<altitudeMode>` and `<gx:altitudeMode>`, where KML allows one               | The `<altitudeMode>`; the other is left out |
| A whole number that a `number` cannot hold: `9007199254740993`                    | The nearest one that it can                 |
| A `<gx:CascadingStyle>`, which Google Earth on the web writes                     | The `<Style>` in it                         |
| Several geometries in a placemark, some without coordinates                       | Those with coordinates                      |
| A `<Track>` or `<MultiTrack>` without `gx:`, in KML 2.2                           | The one of `gx`                             |
| Several features in `<kml>`, where KML allows one                                 | Those of one `<Document>`                   |
| Several rings in an `<innerBoundaryIs>`, where KML allows one                     | A hole for each                             |

The `earth.google.com` namespaces are the ones KML had before it became an
OGC standard, and Google Earth wrote them for years. A `version="2.3"` on
`<kml>` still makes the document KML 2.3, whatever its namespace.

What is not in the table and not valid KML, such as `<visibility>yes</visibility>`, is
left out, and the rest is read. Pass `onReport` to know what: see
[Files with errors](#files-with-errors).

These are the default _read options_, `defaultReadOptions`. To read valid KML
only, pass `strictReadOptions`; a document that differs then throws an
`XmlDataError` that says where:

```ts
import { defaultReadOptions, parseKml, strictReadOptions } from "@kml-ts/parser";

parseKml(xml, fastXmlParserAdapter); // reads what it can
parseKml(xml, fastXmlParserAdapter, { read: strictReadOptions }); // valid KML only

// The defaults, with booleans as the schema has them:
parseKml(xml, fastXmlParserAdapter, {
  read: { ...defaultReadOptions, booleans: "exact" },
});
```

The options given as `read` are used in place of the defaults and are not
merged with them, so spread `defaultReadOptions` to change one. There are
twelve:

| Option                 | Values                                                                 | Default                                                    |
| ---------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| `namespaceAliases`     | Namespaces, each with the one it is read as                            | The `earth.google.com` namespaces and no namespace, as KML |
| `unknownRootNamespace` | `"error"`, `"kml"`                                                     | `"kml"`                                                    |
| `booleans`             | `"exact"`, `"ignoreCase"`                                              | `"ignoreCase"`                                             |
| `emptyScalars`         | `"error"`, `"absent"`                                                  | `"absent"`                                                 |
| `inexactIntegers`      | `"error"`, `"round"`                                                   | `"round"`                                                  |
| `preferElements`       | Elements to keep where KML allows one of several, as `{namespace}name` | `{http://www.opengis.net/kml/2.2}altitudeMode`             |
| `cascadingStyles`      | `"leaveOut"`, `"style"`                                                | `"style"`                                                  |
| `emptyGeometries`      | `"keep"`, `"leaveOut"`                                                 | `"leaveOut"`                                               |
| `tracks`               | `"gxOnly"`, `"anyNamespace"`                                           | `"anyNamespace"`                                           |
| `severalFeatures`      | `"error"`, `"document"`                                                | `"document"`                                               |
| `severalHoles`         | `"error"`, `"split"`                                                   | `"split"`                                                  |
| `errors`               | `"throw"`, `"ignore"`                                                  | `"ignore"`                                                 |

`"error"` means that it counts as an error, and `errors` says what happens with those:
with `{ ...defaultReadOptions, booleans: "exact" }` a `TRUE` is left out, and with
`errors: "throw"` beside it such a file throws. Options without `errors` throw.

The read options are for reading only. `buildKml` writes the KML namespace
and the values of the schema, so what is built from such a document is valid
KML: an old namespace is not written again, and neither is an element that
had no value.

Some files have a namespace on `<kml>` that is not quite the one of KML, such as
`http://opengis.net` or `https://www.opengis.net/kml/2.2`. Whatever it is, it is read
as the one of KML, in the whole document. With `unknownRootNamespace: "error"`, as in
`strictReadOptions`, such a file throws. A root element that is not `<kml>` always does,
and so does a `<kml>` in the namespace of `gx`. This is only about the namespace of
`<kml>`: a wrong one for the prefix `gx` still means that the `gx:` elements are left out.

Some real files have both altitude modes, such as `relativeToGround` and
`relativeToSeaFloor`. The value of the `<gx:altitudeMode>` is then lost,
and only `onReport` tells you. To keep that one instead, give its name:

```ts
parseKml(xml, fastXmlParserAdapter, {
  read: {
    ...defaultReadOptions,
    preferElements: ["{http://www.google.com/kml/ext/2.2}altitudeMode"],
  },
});
```

Google Earth on the web writes its shared styles as `<gx:CascadingStyle>`, an
element that is in no KML schema. It is read as the normal `<Style>` in it, with
its id, so `styleResolver` and `toGeoJson` find it, and `buildKml` writes it as a
`<Style>`. Some files have a `<styleUrl>` beside that `<Style>`, which is left
out. With `cascadingStyles: "leaveOut"` the element is left out, and the
features that use it have no style. That is also what `strictReadOptions` do,
and what happens in KML 2.3, which has no `gx`.

The location history of Google has an empty `<Point>` before each `<gx:Track>`,
and KML allows one geometry in a placemark. Where there are several, those
without coordinates are left out, or all but the first when none has any, so the
track is read. Two geometries with coordinates are still an error. With
`emptyGeometries: "keep"`, as in `strictReadOptions`, the empty ones count too.
`onReport` tells which were left out, as `unknownElement`.

Some programs write a track of KML 2.2 as `<MultiTrack>` or `<Track>`, without the
`gx:` that it needs. It is read as `<gx:MultiTrack>` or `<gx:Track>`, and
`buildKml` writes it so. With `tracks: "gxOnly"`, as in `strictReadOptions`, it is
left out.

Where `<kml>` has several features, such as two `<Placemark>`, they are read as
those of one new `<Document>`, and `buildKml` writes that `<Document>`. Errors and
reports have it in their paths: `/kml/Document/Placemark[1]`. With
`severalFeatures: "error"`, as in `strictReadOptions`, such a file throws.

City portals write all holes of a polygon in one `<innerBoundaryIs>`. Each ring in it
is read as a hole, and `buildKml` writes an `<innerBoundaryIs>` for each. With
`severalHoles: "error"`, as in `strictReadOptions`, such a file throws. An
`<outerBoundaryIs>` with several rings is always an error, since that can mean several
things.

`onReport` is not called for these three or for a namespace, since nothing is lost.

What the options do not cover is an error, such as
`<visibility>yes</visibility>`, a second `<name>` or a second geometry with coordinates:
see the next section. An empty element still counts where only one is allowed, so
`<visibility/><visibility>1</visibility>` is one too, and so is an empty
`<altitudeMode/>` beside a `<gx:altitudeMode>` that has a value.

## Files with errors

One bad value does not make a file unreadable: `parseKml` leaves out what it cannot
read, and reads on. Pass `onReport` to be told about it:

```ts
const document = parseKml(xml, fastXmlParserAdapter, {
  onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
});
// /kml/Placemark/visibility: expected a boolean, got "yes"
```

The option `errors` says what happens:

| `errors`   | What happens with an error                                        | When it is the default                      |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------- |
| `"ignore"` | It is left out without a sign, and the rest is read               | Without `onReport`                          |
| `"report"` | It is left out, `onReport` is called for it, and the rest is read | With `onReport`                             |
| `"throw"`  | `parseKml` throws an `XmlDataError`, and nothing is read          | With `strictReadOptions`, `onReport` or not |

**When you change a file and write it back, pass `onReport` or `errors: "throw"`.** What
was left out is not in the file that `buildKml` writes, and with `"ignore"` nobody
knows.

- Where KML allows one element and there are more, the first that can be read is
  kept.
- Something without a part that it needs is left out as a whole, such as a
  `<Data>` without a `<value>`.
- A file that is not XML, such as one that was cut off, or that does not have `<kml>` as
  its root, such as a web page, throws all the same. So files of users still need a
  `try` and `catch`.
- `errors: "report"` without `onReport` is a `TypeError`, and so is `errors: "ignore"`
  with it, since it would not be called.
- `errors` beside `read` is used in place of the one in `read`, so
  `{ read: strictReadOptions, errors: "report", onReport }` reads on.
- Coordinates are text for the parser, so it does not check them. `toGeoJson` of
  `@kml-ts/geojson` has [the same two options](/packages/geojson#coordinates-that-cannot-be-read) for those.

## What is left out

An element that KML does not have, or not in that place, is left out without an
error, also with `errors: "throw"`. `onReport` tells you about it:

```ts
parseKml(xml, fastXmlParserAdapter, {
  onReport: ({ reason, path }) => console.info(reason, path),
});
// unknownElement /kml/Placemark/LookAt/roll
```

The `reason` says why: `unknownElement`, `unknownAttribute` or `unknownText`;
`emptyValue` or `notPreferred` for what the read options left out; and for errors
`invalid`, `tooMany` or `defaultUsed`. Later versions can
add others. The reports are not in the order of the document.

## In a KMZ

The main KML file of a KMZ archive is read with the same options:

```ts
const kmz = await parseKml(bytes, fastXmlParserAdapter, {
  zip: fflateAdapter,
  read: strictReadOptions,
});
```

## When you know the version

`parseKml` of `@kml-ts/parser/kml23` and `@kml-ts/parser/kml22-gx` reads with
the same defaults and takes `{ read, errors, onReport }` as its third argument. Each entry point
exports `defaultReadOptions` and `strictReadOptions` too, so that the other
version's code is not needed for them.

```ts
import { parseKml, strictReadOptions } from "@kml-ts/parser/kml23";

const kml = parseKml(xml, fastXmlParserAdapter, { read: strictReadOptions });
```

## Telling a bad file from a bad option

With `errors: "throw"`, content that is not valid KML throws an `XmlDataError` of
`@xmlez/adapter`, and a root element that is not `<kml>` always does. Its message starts with the place in the document, such as
`/kml/Placemark/visibility: expected a boolean, got "yes"`.

Read options that make no sense throw a `TypeError` before the document is
read: a namespace cannot be read as no namespace, so a `namespaceAliases`
entry whose value is `""` is one. So do `errors: "report"` without `onReport`, and `errors: "ignore"` with it.
