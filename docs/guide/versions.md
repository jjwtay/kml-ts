# KML versions

kml-ts reads two versions of KML:

- **KML 2.2 with the `gx` extension.** OGC KML 2.2, and the elements Google
  added in the `http://www.google.com/kml/ext/2.2` namespace, such as
  `gx:Tour` and `gx:Track`. Typed by [`@kml-ts/kml22-gx`](/packages/kml22-gx).
- **KML 2.3.** OGC KML 2.3, which made tours and tracks part of KML itself.
  Typed by [`@kml-ts/kml23`](/packages/kml23).

The two sets of types name those elements differently: a tour is
`kind: "gx:Tour"` in the 2.2 types and `kind: "Tour"` in the 2.3 types,
because they are different elements.

## How the version is detected

Both versions use the XML namespace `http://www.opengis.net/kml/2.2`, so the
namespace does not tell them apart. KML 2.3 added a `version` attribute to
the `<kml>` element, and requires it to say `2.3` for a document to use what
2.3 added. `parseKml` and `detectKmlVersion` of
[`@kml-ts/parser`](/packages/parser) follow that:

| `<kml>` element                    | Read as |
| ---------------------------------- | ------- |
| `version="2.3"`, `version="2.3.0"` | KML 2.3 |
| any other `version`                | KML 2.2 |
| no `version`                       | KML 2.2 |

A document in one of the namespaces KML had before 2.2, or in none, is read
as KML 2.2 unless it says `version="2.3"`; see
[Files that are not valid KML](/guide/read-options).

## gx elements in a 2.3 document

The `gx` extension schema extends KML 2.2 only. A document that says
`version="2.3"` is read with the 2.3 types, which have no `gx` elements, so
`gx:` elements in it are left out of the result.

## What a round trip keeps

Parsing a document and building it again gives equivalent KML: the same
elements, attributes and values in the same structure, though not always the
same text. The [`@kml-ts/parser`](/packages/parser#round-trips) page lists
what may be written differently, and the one case that is not kept yet.

## Where the types come from

The schemas are committed under `schemas/`, as published, except those
of Google and OASIS, which are downloaded when the types are generated:

| Schema              | Source                                                  |
| ------------------- | ------------------------------------------------------- |
| OGC KML 2.2         | `http://schemas.opengis.net/kml/2.2.0/ogckml22.xsd`     |
| OGC KML 2.3         | `http://schemas.opengis.net/kml/2.3/ogckml23.xsd`       |
| Google `gx`         | `https://developers.google.com/kml/schema/kml22gx.xsd`  |
| Atom author, link   | `atom-author-link.xsd`, beside each OGC schema          |
| xAL 2.0 (addresses) | `https://docs.oasis-open.org/election/external/xAL.xsd` |

`npm run generate` rebuilds the types and the parsers from them. Two things
are added to KML 2.2 with `gx`: `gx:altitudeMode` also takes the values of
`altitudeMode`, as Google's documentation says and its schema does not, and
`<LookAt>` and `<Camera>` can have the `gx:fovy` that Google Earth on the web writes.
