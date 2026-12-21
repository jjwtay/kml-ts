# Files that are not valid KML

Real KML files often differ from the schema in a few small ways. `parseKml`
reads them as programs that show KML do:

| The document has                                                                  | It is read as           |
| --------------------------------------------------------------------------------- | ----------------------- |
| The namespace `http://earth.google.com/kml/2.0`, `2.1` or `2.2`                   | KML 2.2                 |
| No namespace: `<kml>` with no `xmlns`                                             | KML 2.2                 |
| A boolean in another case: `<visibility>TRUE</visibility>`                        | `true`                  |
| No value where a number, a boolean or one of a list of words goes: `<drawOrder/>` | The element is left out |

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
three:

| Option             | Values                                      | Default                                                    |
| ------------------ | ------------------------------------------- | ---------------------------------------------------------- |
| `namespaceAliases` | Namespaces, each with the one it is read as | The `earth.google.com` namespaces and no namespace, as KML |
| `booleans`         | `"exact"`, `"ignoreCase"`                   | `"ignoreCase"`                                             |
| `emptyScalars`     | `"error"`, `"absent"`                       | `"absent"`                                                 |

The read options are for reading only. `buildKml` writes the KML namespace
and the values of the schema, so what is built from such a document is valid
KML: an old namespace is not written again, and neither is an element that
had no value.

What the options do not cover:

- A value that is wrong in another way, such as `<visibility>yes</visibility>`
  or a second `<name>` in a placemark, throws an `XmlDataError` with any
  options.
- An element that KML does not have is left out without an error, with any
  options.
- In KML 2.2, an empty `<altitudeMode/>` still throws where `<gx:altitudeMode>`
  is allowed in its place, and so does an empty `gx:` element that holds one
  value, such as `<gx:drawOrder/>`. In KML 2.3 an empty `<altitudeMode/>` is
  left out.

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
