# Introduction

kml-ts is a set of TypeScript packages for KML, the XML format of Google
Earth and other map software.

| Package                                  | What it is                                              |
| ---------------------------------------- | ------------------------------------------------------- |
| [`@kml-ts/parser`](/packages/parser)     | Parses KML into typed objects and builds KML from them. |
| [`@kml-ts/kml23`](/packages/kml23)       | Types for OGC KML 2.3.                                  |
| [`@kml-ts/kml22-gx`](/packages/kml22-gx) | Types for OGC KML 2.2 with the Google `gx` extension.   |

The types are not written by hand. They are generated from the published
XML Schemas with [`@xmlez/xsd-codegen`](https://jjwtay.github.io/xmlez/packages/xsd-codegen),
and the parser is generated from the types with
[`@xmlez/xml-docs`](https://jjwtay.github.io/xmlez/packages/xml-docs). What
`@kml-ts/parser` adds is choosing between the two versions: see
[KML versions](/guide/versions).

Next: [Getting started](/guide/getting-started).
