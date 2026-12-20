# Getting started

Install the parser and an XML adapter. The adapter is what reads and writes
the XML itself; any adapter of [xmlez](https://jjwtay.github.io/xmlez/guide/adapters)
works.

```sh
npm install @kml-ts/parser @xmlez/adapter-fast-xml-parser
```

## Parse a document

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

`parseKml` returns the `<kml>` element together with the version it was read
as. Comparing `version` narrows `kml` to the types of that version.

## Build a document

```ts
import { buildKml } from "@kml-ts/parser";

const xml = buildKml(
  {
    version: "2.3",
    kml: {
      kind: "kml",
      AbstractFeatureGroup: {
        kind: "Placemark",
        name: "Home",
        AbstractGeometryGroup: { kind: "Point", coordinates: ["-122.08,37.42,0"] },
      },
    },
  },
  fastXmlParserAdapter,
);
```

## When you know the version

`@kml-ts/parser/kml23` and `@kml-ts/parser/kml22-gx` each export `parseKml`
and `buildKml` for one version. They skip the detection and do not include
the code for the other version, which matters for the size of a bundle.

```ts
import { parseKml } from "@kml-ts/parser/kml23";

const kml = parseKml(xml, fastXmlParserAdapter); // Kml of @kml-ts/kml23
```
