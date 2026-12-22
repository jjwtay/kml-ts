# Files that are not valid KML

Real KML files often differ from the schema in a few small ways. `parseKml`
reads them as programs that show KML do:

| The document has                                                                  | It is read as                               |
| --------------------------------------------------------------------------------- | ------------------------------------------- |
| The namespace `http://earth.google.com/kml/2.0`, `2.1` or `2.2`                   | KML 2.2                                     |
| No namespace: `<kml>` with no `xmlns`                                             | KML 2.2                                     |
| A boolean in another case: `<visibility>TRUE</visibility>`                        | `true`                                      |
| No value where a number, a boolean or one of a list of words goes: `<drawOrder/>` | The element is left out                     |
| Both `<altitudeMode>` and `<gx:altitudeMode>`, where KML allows one               | The `<altitudeMode>`; the other is left out |

The `earth.google.com` namespaces are the ones KML had before it became an
OGC standard, and Google Earth wrote them for years. A `version="2.3"` on
`<kml>` still makes the document KML 2.3, whatever its namespace.

These are the default _read options_, `defaultReadOptions`. To read valid KML
only, pass `strictReadOptions`; a document that differs then throws an
`XmlDataError` that says where:

```ts
import { defaultReadOptions, parseKml, strictReadOptions } from "@kml-ts/parser";

parseKml(xml, fastXmlParserAdapter); // forgiving
parseKml(xml, fastXmlParserAdapter, { read: strictReadOptions }); // valid KML only

// The defaults, with booleans as the schema has them:
parseKml(xml, fastXmlParserAdapter, {
  read: { ...defaultReadOptions, booleans: "exact" },
});
```

The options given as `read` are used in place of the defaults and are not
merged with them, so spread `defaultReadOptions` to change one. There are
four:

| Option             | Values                                                                 | Default                                                    |
| ------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| `namespaceAliases` | Namespaces, each with the one it is read as                            | The `earth.google.com` namespaces and no namespace, as KML |
| `booleans`         | `"exact"`, `"ignoreCase"`                                              | `"ignoreCase"`                                             |
| `emptyScalars`     | `"error"`, `"absent"`                                                  | `"absent"`                                                 |
| `preferElements`   | Elements to keep where KML allows one of several, as `{namespace}name` | `{http://www.opengis.net/kml/2.2}altitudeMode`             |

The read options are for reading only. `buildKml` writes the KML namespace
and the values of the schema, so what is built from such a document is valid
KML: an old namespace is not written again, and neither is an element that
had no value.

Some real files have both altitude modes, such as `relativeToGround` and
`relativeToSeaFloor`. The value of the `<gx:altitudeMode>` is then lost
without a warning. To keep that one instead, give its name:

```ts
parseKml(xml, fastXmlParserAdapter, {
  read: {
    ...defaultReadOptions,
    preferElements: ["{http://www.google.com/kml/ext/2.2}altitudeMode"],
  },
});
```

What the options do not cover:

- A value that is wrong in another way, such as `<visibility>yes</visibility>`
  or a second `<name>` or geometry in a placemark, throws an `XmlDataError` with any
  options.
- An element that KML does not have is left out without an error, with any
  options.
- An empty element still counts where only one is allowed, so
  `<visibility/><visibility>1</visibility>` throws, and so does an empty
  `<altitudeMode/>` beside a `<gx:altitudeMode>` that has a value.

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
the same defaults and takes `{ read }` as its third argument. Each entry point
exports `defaultReadOptions` and `strictReadOptions` too, so that the other
version's code is not needed for them.

```ts
import { parseKml, strictReadOptions } from "@kml-ts/parser/kml23";

const kml = parseKml(xml, fastXmlParserAdapter, { read: strictReadOptions });
```

## Telling a bad file from a bad option

A document that cannot be read throws an `XmlDataError` of `@xmlez/adapter`.
Its message starts with the place in the document, such as
`/kml/Placemark/visibility: expected a boolean, got "yes"`.

Read options that make no sense throw a `TypeError` before the document is
read: a namespace cannot be read as no namespace, so a `namespaceAliases`
entry whose value is `""` is one.
