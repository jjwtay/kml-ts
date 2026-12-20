# @kml-ts/parser

Parse and build KML 2.2 (with the Google `gx` extension) and KML 2.3
documents as typed objects.

```sh
npm install @kml-ts/parser @xmlez/adapter-fast-xml-parser
```

The second package is the XML adapter that reads and writes the XML itself;
any `XmlAdapter` of [xmlez](https://github.com/jjwtay/xmlez) works.

## Parsing

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml } from "@kml-ts/parser";

const document = parseKml(xml, fastXmlParserAdapter);

if (document.version === "2.3") {
  document.kml; // Kml of @kml-ts/kml23
} else {
  document.kml; // Kml of @kml-ts/kml22-gx
}
```

`parseKml` returns `{ version, kml }`. Comparing `version` narrows `kml` to
the types of [`@kml-ts/kml23`](../kml23) or [`@kml-ts/kml22-gx`](../kml22-gx).
The XML is parsed once.

## Which version a document is

KML 2.2 and 2.3 share one XML namespace. They are told apart by the
`version` attribute of `<kml>`, which KML 2.3 added:

| `<kml>` element                    | Read as |
| ---------------------------------- | ------- |
| `version="2.3"`, `version="2.3.0"` | KML 2.3 |
| any other `version`                | KML 2.2 |
| no `version`                       | KML 2.2 |

`detectKmlVersion(xml, adapter)` returns `"2.2"` or `"2.3"` by that rule
without reading the rest of the document.

A document read as 2.3 has no `gx` elements in its types; `gx:` elements in
it are left out of the result.

## Building

```ts
import { buildKml } from "@kml-ts/parser";

const xml = buildKml(
  {
    version: "2.3",
    kml: { kind: "kml", AbstractFeatureGroup: { kind: "Placemark", name: "Home" } },
  },
  fastXmlParserAdapter,
);
```

A 2.3 document whose `kml` has no `version` is written with `version="2.3"`,
so that it is read as 2.3 again.

## One version only

`@kml-ts/parser/kml23` and `@kml-ts/parser/kml22-gx` each export `parseKml`
and `buildKml` for a single version. They take and return the `Kml` type of
that version directly, skip the detection, and do not include the code for
the other version.

```ts
import { buildKml, parseKml } from "@kml-ts/parser/kml23";

const kml = parseKml(xml, fastXmlParserAdapter); // Kml of @kml-ts/kml23
```
