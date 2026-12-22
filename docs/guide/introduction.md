# Introduction

kml-ts is a set of TypeScript packages for KML, the XML format of Google
Earth and other map software.

| Package                                                        | What it is                                                |
| -------------------------------------------------------------- | --------------------------------------------------------- |
| [`@kml-ts/parser`](/packages/parser)                           | Parses KML and KMZ into typed objects, and builds both.   |
| [`@kml-ts/geojson`](/packages/geojson)                         | Converts parsed KML to GeoJSON, with its styles.          |
| [`@kml-ts/kml23`](/packages/kml23)                             | Types for OGC KML 2.3.                                    |
| [`@kml-ts/kml22-gx`](/packages/kml22-gx)                       | Types for OGC KML 2.2 with the Google `gx` extension.     |
| [`@kml-ts/zip-adapter-fflate`](/packages/zip-adapter-fflate)   | Reads and writes KMZ archives for the parser with fflate. |
| [`@kml-ts/zip-adapter-jszip`](/packages/zip-adapter-jszip)     | Reads and writes KMZ archives for the parser with JSZip.  |
| [`@kml-ts/zip-adapter-unzipit`](/packages/zip-adapter-unzipit) | Reads KMZ archives for the parser with unzipit.           |
| [`@kml-ts/zip-adapter-zip-js`](/packages/zip-adapter-zip-js)   | Reads and writes KMZ archives for the parser with zip.js. |

The types are not written by hand. They are generated from the published
XML Schemas with [`@xmlez/xsd-codegen`](https://jjwtay.github.io/xmlez/packages/xsd-codegen),
and the parser is generated from the types with
[`@xmlez/xml-docs`](https://jjwtay.github.io/xmlez/packages/xml-docs). What
`@kml-ts/parser` adds is choosing between the two versions: see
[KML versions](/guide/versions). It also reads KMZ, the zipped form of KML,
with the zip library of your choice: see [KMZ archives](/guide/kmz).

Next: [Getting started](/guide/getting-started).
