<h1 align="center">
  <!-- One image with its own background: GitHub picks <picture> sources by the
       color scheme of the browser, which can differ from the GitHub theme. -->
  <img src="docs/public/logo-banner.svg" alt="kml-ts" height="120">
</h1>

Typed KML for TypeScript: types generated from the KML schemas, and a parser
and builder that reads each document as the version it is.

**Documentation: [jjwtay.github.io/kml-ts](https://jjwtay.github.io/kml-ts/)**. Start with
[Getting started](https://jjwtay.github.io/kml-ts/guide/getting-started), or look
something up in the [API reference](https://jjwtay.github.io/kml-ts/api/).

## Packages

| Package                                                       | What it is                                                |
| ------------------------------------------------------------- | --------------------------------------------------------- |
| [`@kml-ts/parser`](packages/parser)                           | Parses KML and KMZ into typed objects, and builds both.   |
| [`@kml-ts/geojson`](packages/geojson)                         | Converts KML to GeoJSON and back, with styles.            |
| [`@kml-ts/kml23`](packages/kml23)                             | Types for OGC KML 2.3.                                    |
| [`@kml-ts/kml22-gx`](packages/kml22-gx)                       | Types for OGC KML 2.2 with the Google `gx` extension.     |
| [`@kml-ts/zip-adapter-fflate`](packages/zip-adapter-fflate)   | Reads and writes KMZ archives for the parser with fflate. |
| [`@kml-ts/zip-adapter-jszip`](packages/zip-adapter-jszip)     | Reads and writes KMZ archives for the parser with JSZip.  |
| [`@kml-ts/zip-adapter-unzipit`](packages/zip-adapter-unzipit) | Reads KMZ archives for the parser with unzipit.           |
| [`@kml-ts/zip-adapter-zip-js`](packages/zip-adapter-zip-js)   | Reads and writes KMZ archives for the parser with zip.js. |

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml } from "@kml-ts/parser";

const document = parseKml(xml, fastXmlParserAdapter, {
  // Called for what is not valid KML and is left out.
  onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
});
if (document.version === "2.3") {
  document.kml; // Kml of @kml-ts/kml23
} else {
  document.kml; // Kml of @kml-ts/kml22-gx
}
```

In a web page use `domParserAdapter` of `@xmlez/adapter-domparser`: it uses the
XML parser of the browser, and the bundle is much smaller. In a web worker, or for
speed in Node.js 22 or later, use `saxAdapter` of `@xmlez/adapter-sax`. See
[Choosing an XML adapter](packages/parser#choosing-an-xml-adapter).

Files that are not quite valid KML are read too: an old
`http://earth.google.com/kml/2.x` namespace, `TRUE` for a boolean, an element
with no value, an `<altitudeMode>` beside a `<gx:altitudeMode>`. A value that cannot
be read is left out, and `onReport` tells you. Pass
`{ read: strictReadOptions }` to read valid KML only; see
[`@kml-ts/parser`](packages/parser#files-that-are-not-valid-kml).

A `.kmz` file is a zip archive with the KML in it. `parseKml` reads one when
it is given a zip adapter:

```ts
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
kmz.document; // the main KML file, parsed
kmz.files; // the images and other files of the archive
kmz.file("files/icon.png"); // one of them, by the link written in the KML

const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: fflateAdapter }); // a KMZ again
```

With the option `dataUrls: true` the files come as `data:` URLs, and the
whole result is plain data that `JSON.stringify` keeps, for local storage.

`@kml-ts/geojson` converts what was parsed to GeoJSON, for web maps, and back:

```ts
import { fromGeoJson, toGeoJson } from "@kml-ts/geojson";

const geojson = toGeoJson(kmz.document); // stroke, fill, icon and so on are properties
const document = fromGeoJson(geojson); // for buildKml
```

## How it is put together

- `schemas/` holds unmodified copies of the published XML Schemas, laid out
  by their URL. Google's `gx` schema and the xAL address schema of OASIS
  are not among them, since they are marked "All rights reserved":
  `npm run generate` downloads them.
- `npm run generate` writes the types of each version from its schema with
  [`@xmlez/xsd-codegen`](https://github.com/jjwtay/xmlez), into
  `packages/<version>/src/generated/`, and the parser of each version from
  those types with `@xmlez/xml-docs`, into `packages/parser/src/generated/`.
- `@kml-ts/parser` adds the detection of the version on top, and the reading
  and writing of KMZ archives through a `ZipAdapter`. It has no zip library of its own:
  each `@kml-ts/zip-adapter-*` package implements `ZipAdapter` with one, and
  `packages/zip-adapter-testing` (private) holds the tests they all pass.

## Development

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run docs:build  # the documentation site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

The conventions are in [AGENTS.md](AGENTS.md). Releases are versioned with
[changesets](https://github.com/changesets/changesets); see
[Contributing](docs/guide/contributing.md#releasing).

## License

[MIT](LICENSE). It covers the code of this repository, and not the files that
others wrote, which keep their own terms:

- the XML Schemas in `schemas/`, of the Open Geospatial Consortium;
- the KML and KMZ files of other projects that the tests read, in
  `packages/parser/tests/fixtures/third-party/` and
  `packages/zip-adapter-testing/fixtures/`.
