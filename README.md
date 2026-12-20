# kml-ts

Typed KML for TypeScript: types generated from the KML schemas, and a parser
and builder that reads each document as the version it is.

## Packages

| Package                                 | What it is                                              |
| --------------------------------------- | ------------------------------------------------------- |
| [`@kml-ts/parser`](packages/parser)     | Parses KML into typed objects and builds KML from them. |
| [`@kml-ts/kml23`](packages/kml23)       | Types for OGC KML 2.3.                                  |
| [`@kml-ts/kml22-gx`](packages/kml22-gx) | Types for OGC KML 2.2 with the Google `gx` extension.   |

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

## How it is put together

- `schemas/` holds unmodified copies of the published XML Schemas, laid out
  by their URL.
- `npm run generate` writes the types of each version from its schema with
  [`@xmlez/xsd-codegen`](https://github.com/jjwtay/xmlez), into
  `packages/<version>/src/generated/`, and the parser of each version from
  those types with `@xmlez/xml-docs`, into `packages/parser/src/generated/`.
- `@kml-ts/parser` adds the detection of the version on top.

## Development

```sh
npm install
npm run generate    # types from schemas/, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run docs:build  # the documentation site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

The conventions are in [AGENTS.md](AGENTS.md).
